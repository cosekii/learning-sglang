// Voxt 11 Step 6 geometry audit for Voxt-94.
// Start the dev server, then run `node .bot/out/voxt11-step6-focus-audit.mjs`.
// Optional: BASE=http://localhost:4790/learning-sglang OUT=.bot/out/voxt11-step6-focus-audit
//
// For every phase it reads the focus frame and the delete-failure dashed box in
// viewBox units (getBBox) and fails when the two borders touch or cross. It also
// fails when the focus border comes within 4 stroke-aware units of any horizontal
// row separator the frame encloses. The phone whole-panel phase wraps the dashed
// box on purpose; that counts as a pass only when the frame fully contains it.
// Captures one PNG per phase.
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
const MIN_SEP = 4; // stroke-aware units between the focus border and any row separator it encloses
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
        const fs = parseFloat(getComputedStyle(focusEl).strokeWidth) || 0;
        const ds = parseFloat(getComputedStyle(dashedEl).strokeWidth) || 0;
        const contains = focus.x <= dashed.x && focus.y <= dashed.y &&
          focus.x + focus.w >= dashed.x + dashed.w && focus.y + focus.h >= dashed.y + dashed.h;
        const gapAbove = dashed.y - (focus.y + focus.h);
        const gapBelow = focus.y - (dashed.y + dashed.h);
        const gapAboveStroke = (dashed.y - ds / 2) - (focus.y + focus.h + fs / 2);
        const gapBelowStroke = (focus.y - fs / 2) - (dashed.y + dashed.h + ds / 2);
        const xOverlap = Math.min(focus.x + focus.w, dashed.x + dashed.w) - Math.max(focus.x, dashed.x);
        let relation;
        if (xOverlap <= 0) relation = 'disjoint-x';
        else if (contains) relation = 'contains';
        else if (gapAboveStroke >= ${MIN_GAP}) relation = 'above';
        else if (gapBelowStroke >= ${MIN_GAP}) relation = 'below';
        else relation = 'collision';
        const sepGaps = [];
        for (const line of svg.querySelectorAll('line')) {
          const y1 = parseFloat(line.getAttribute('y1'));
          const y2 = parseFloat(line.getAttribute('y2'));
          if (!Number.isFinite(y1) || Math.abs(y1 - y2) > 0.01) continue;
          const style = getComputedStyle(line);
          if (style.stroke === 'none' || style.visibility === 'hidden') continue;
          const ls = parseFloat(style.strokeWidth) || 0;
          const x1 = parseFloat(line.getAttribute('x1'));
          const x2 = parseFloat(line.getAttribute('x2'));
          const sx1 = Math.min(x1, x2), sx2 = Math.max(x1, x2);
          if (Math.min(focus.x + focus.w, sx2) - Math.max(focus.x, sx1) <= 0) continue;
          if (!(y1 > focus.y + fs / 2 && y1 < focus.y + focus.h - fs / 2)) continue;
          const distTop = (y1 - ls / 2) - (focus.y + fs / 2);
          const distBottom = (focus.y + focus.h - fs / 2) - (y1 + ls / 2);
          sepGaps.push({ y: y1, gap: Number(Math.min(distTop, distBottom).toFixed(2)) });
        }
        const sepMin = sepGaps.length ? Math.min(...sepGaps.map((s) => s.gap)) : null;
        const shown = (el) => {
          for (let n = el; n && n.nodeType === 1; n = n.parentNode) {
            const st = getComputedStyle(n);
            if (st.display === 'none' || st.visibility === 'hidden' || parseFloat(st.opacity) < 0.05) return false;
          }
          return true;
        };
        const focusCross = [];
        for (const t of svg.querySelectorAll('text')) {
          if (!shown(t)) continue;
          const text = (t.textContent || '').replace(/\s+/g, ' ').trim();
          if (!text) continue;
          const b = t.getBBox();
          if (b.width <= 0 || b.height <= 0) continue;
          const left = b.x, right = b.x + b.width, top = b.y, bottom = b.y + b.height;
          const borders = [
            { name: 'left', axis: 'x', at: focus.x },
            { name: 'right', axis: 'x', at: focus.x + focus.w },
            { name: 'top', axis: 'y', at: focus.y },
            { name: 'bottom', axis: 'y', at: focus.y + focus.h },
          ];
          for (const border of borders) {
            if (border.axis === 'x') {
              if (right > border.at - fs / 2 - 0.01 && left < border.at + fs / 2 + 0.01 && bottom > focus.y && top < focus.y + focus.h)
                focusCross.push({ text: text.slice(0, 70), border: border.name, at: Number(border.at.toFixed(2)) });
            } else if (bottom > border.at - fs / 2 - 0.01 && top < border.at + fs / 2 + 0.01 && right > focus.x && left < focus.x + focus.w) {
              focusCross.push({ text: text.slice(0, 70), border: border.name, at: Number(border.at.toFixed(2)) });
            }
          }
        }
        let dashedTextOverflow = null;
        const dTextEl = dashedEl.nextElementSibling;
        if (dTextEl && dTextEl.tagName === 'text') {
          const b = dTextEl.getBBox();
          dashedTextOverflow = {
            right: Number((b.x + b.width - (d.x + d.width - ds / 2)).toFixed(3)),
            left: Number(((d.x + ds / 2) - b.x).toFixed(3)),
            bottom: Number((b.y + b.height - (d.y + d.height - ds / 2)).toFixed(3)),
            top: Number(((d.y + ds / 2) - b.y).toFixed(3)),
          };
        }
        return {
          phase: Number(root.getAttribute('data-animation-phase')),
          focus, dashed, relation, sepMin, sepGaps,
          focusStroke: fs, dashedStroke: ds,
          gapAbove: Number(gapAbove.toFixed(2)),
          gapBelow: Number(gapBelow.toFixed(2)),
          gapAboveStroke: Number(gapAboveStroke.toFixed(2)),
          gapBelowStroke: Number(gapBelowStroke.toFixed(2)),
          focusCross, dashedTextOverflow,
          dashedText: dashedEl.nextElementSibling?.textContent?.trim().slice(0, 90) || '',
        };
      })()`);
      if (state.missing) { failures.push(`${view.name} p${target}: focus or dashed rect missing`); continue; }
      if (!/BusyError|仓库锁/.test(state.dashedText)) failures.push(`${view.name} p${target}: dashed box text ${state.dashedText}`);
      if (state.relation === 'collision') failures.push(`${view.name} p${target}: focus border collides with delete-failure box (stroke gaps ${state.gapAboveStroke}/${state.gapBelowStroke})`);
      if (state.sepMin !== null && state.sepMin < MIN_SEP - 1e-6) failures.push(`${view.name} p${target}: focus border touches a row separator (min stroke gap ${state.sepMin}, ${JSON.stringify(state.sepGaps)})`);
      for (const c of state.focusCross || []) failures.push(`${view.name} p${target}: focus ${c.border} border at ${c.at} crosses text ${JSON.stringify(c.text)}`);
      const o = state.dashedTextOverflow;
      if (o && (o.right > 0 || o.left > 0 || o.bottom > 0 || o.top > 0)) failures.push(`${view.name} p${target}: delete-failure text sticks out of the dashed box (right ${o.right} left ${o.left} bottom ${o.bottom} top ${o.top})`);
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
