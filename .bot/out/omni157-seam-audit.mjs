// Verify the target-qualified object identity across Omni Ch.5 Steps 3→4→5.
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { launch, sleep } from '../../scripts/lib/browser.mjs';

const base = (process.env.BASE || 'http://localhost:4969/learning-sglang').replace(/\/$/, '');
const out = process.env.OUT || '.bot/out/omni157-seam';
mkdirSync(out, { recursive: true });
const combos = [
  { lang: 'en', width: 1440, height: 900 },
  { lang: 'zh', width: 1440, height: 900 },
  { lang: 'en', width: 390, height: 844 },
  { lang: 'zh', width: 390, height: 844 },
];
const states = [];
const failures = [];
const steps = (process.env.STEPS || '1,4,5,6,7').split(',').map(Number);
const browser = await launch({ width: 1440, height: 900 });
try {
  for (const step of steps) for (const combo of combos) {
    const phone = combo.width <= 900;
    const page = await browser.tab({ width: combo.width, height: combo.height, mobile: phone });
    const url = `${base}/omni/ch/05-data-lifetime/?step=${step}`;
    await page.goto(url);
    await page.evaluate(`localStorage.setItem('lang', '${combo.lang}'); localStorage.setItem('deep', '0')`);
    await page.goto(url);
    await page.evaluate(`new Promise((resolve, reject) => {
      const root = document.querySelector('.viz');
      const deadline = Date.now() + 30000;
      const check = () => {
        if (root?.getAttribute('data-animation-step') === '${step - 1}' && root?.getAttribute('data-animation-phase') === root?.getAttribute('data-animation-final-phase')) {
          resolve(true);
          return;
        }
        if (Date.now() > deadline) { reject(new Error('final phase wait timed out')); return; }
        setTimeout(check, 50);
      };
      check();
    })`);
    await sleep(400);
    const state = await page.evaluate(`(() => {
      const root = document.querySelector('.viz');
      const svg = root.querySelector('svg');
      const shown = (el) => {
        for (let node = el, opacity = 1; node && node !== svg; node = node.parentElement) {
          const style = getComputedStyle(node);
          if (style.display === 'none' || style.visibility === 'hidden') return false;
          opacity *= Number(style.opacity);
          if (opacity < 0.05) return false;
        }
        return true;
      };
      const texts = [...svg.querySelectorAll('text')].filter((el) => el.textContent.trim() && shown(el));
      const lines = texts.map((el) => el.textContent.trim().replace(/\\s+/g, ' '));
      const sizes = texts.map((el) => {
        const ctm = el.getScreenCTM();
        return ctm ? parseFloat(getComputedStyle(el).fontSize) * Math.hypot(ctm.b, ctm.d) : 0;
      });
      const svgRect = svg.getBoundingClientRect();
      return {
        counter: document.querySelector('.counter')?.textContent.trim().replace(/\\s+/g, ' '),
        lines,
        minFont: Math.min(...sizes),
        overflow: texts.filter((el) => {
          const rect = el.getBoundingClientRect();
          return rect.left < svgRect.left - 1 || rect.right > svgRect.right + 1;
        }).map((el) => el.textContent.trim()),
        pageOverflow: document.documentElement.scrollWidth > window.innerWidth + 1,
        controlsBottom: document.querySelector('.controls')?.getBoundingClientRect().bottom,
      };
    })()`);
    const required = step === 1
      ? [combo.lang === 'zh' ? '单读者' : 'one', 'talker_ar']
      : step === 4
        ? ['DataRef(A→talker_ar)', 'object_id = A→talker_ar']
        : step === 5
          ? ['DataAck(A→talker_ar)', 'pending[A→talker_ar] found', 'pending: no key', 'pending.pop(A→talker_ar)']
          : step === 6
            ? ['DataAck(F→talker_ar)', 'pending.pop(F→talker_ar)', 'retained list: [K→kv_reader]']
            : ['pending.pop(F→talker_ar)', combo.width <= 900 ? 'retained: [K→kv_reader]' : 'retained list: [K→kv_reader]'];
    const missing = required.filter((needle) => !state.lines.some((line) => line.includes(needle)));
    const bareObjectId = state.lines.filter((line) => ['object_id = A', 'DataRef(A)', 'DataAck(A)', 'pending[A]', 'pending.pop(A) ✓', 'pending map: no A'].includes(line) || line.startsWith('retained list: [A]'));
    if (step === 1 && state.lines.some((line) => line.includes('code2wav'))) missing.push('code2wav must not appear in the one-reader example');
    const counter = state.counter?.match(/\d+/g)?.map(Number);
    const problems = [];
    if (counter?.[0] !== step || counter?.[1] !== 7) problems.push(`counter ${state.counter}`);
    if (missing.length) problems.push(`missing ${missing.join(', ')}`);
    if (bareObjectId.length) problems.push(`bare IDs ${bareObjectId.join(', ')}`);
    if (state.overflow.length) problems.push(`SVG overflow ${state.overflow.join(', ')}`);
    if (state.pageOverflow) problems.push('page overflow');
    if (state.minFont < 10) problems.push(`font ${state.minFont}`);
    const record = { step, ...combo, ...state, missing, bareObjectId, problems };
    states.push(record);
    if (problems.length) failures.push(record);
    writeFileSync(join(out, `s${step}-${combo.lang}-${combo.width}.png`), await page.screenshot());
    await page.close();
  }
} finally {
  browser.close();
}
const report = { base, states, failures };
writeFileSync(join(out, 'report.json'), JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify({ states: states.length, failures: failures.length, report: join(out, 'report.json') }, null, 2));
if (failures.length) throw new Error(`${failures.length} seam states failed`);
