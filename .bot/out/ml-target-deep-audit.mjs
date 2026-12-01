// Scoped ML Systems deep-drawer matrix.
// BASE=... SLUG=04-gpu-communication STEP=7 TOTAL=7 OUT=... node .bot/out/ml-target-deep-audit.mjs
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { launch, sleep } from '../../scripts/lib/browser.mjs';

const base = (process.env.BASE || 'http://localhost:4542/learning-sglang').replace(/\/$/, '');
const slug = process.env.SLUG;
const step = Number(process.env.STEP);
const total = Number(process.env.TOTAL);
const out = process.env.OUT || `.bot/out/${slug}-s${step}-deep`;
if (!slug || !step || !total) throw new Error('SLUG, STEP and TOTAL are required');
const required = { en: process.env.REQUIRED_EN || '', zh: process.env.REQUIRED_ZH || '' };
const forbidden = (process.env.FORBID || '').split('|').filter(Boolean);
const states = [];
const failures = [];
mkdirSync(out, { recursive: true });
const browser = await launch({ width: 1440, height: 900 });
const keepAlive = setInterval(() => {}, 1000);
try {
  for (const view of [
    { name: '1440', width: 1440, height: 900, mobile: false },
    { name: '360', width: 360, height: 844, mobile: true },
    { name: '390', width: 390, height: 844, mobile: true },
    { name: '430', width: 430, height: 844, mobile: true },
  ]) {
    for (const lang of ['en', 'zh']) {
      const page = await browser.tab({ width: view.width, height: view.height, mobile: view.mobile });
      const url = `${base}/ml-sys/ch/${slug}/?step=${step}`;
      await page.goto(url);
      await page.evaluate(`localStorage.setItem('lang', '${lang}'); localStorage.setItem('deep', '1')`);
      await page.goto(url);
      await sleep(1400);
      const state = await page.evaluate(`(() => {
        const body = document.querySelector('.deep-body');
        const panel = document.querySelector('#deep-panel');
        const button = document.querySelector('button.deep');
        return {
          counter: document.querySelector('.counter')?.textContent.trim().replace(/\\s+/g, ' '),
          expanded: button?.getAttribute('aria-expanded'),
          open: panel?.open,
          focusInside: panel?.contains(document.activeElement),
          text: body?.innerText || '',
          bodyOverflow: body ? body.scrollWidth - body.clientWidth : null,
          pageOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
          rawMath: body?.textContent.includes('$$'),
          katexErrors: body?.querySelectorAll('.katex-error').length,
          katexOverflow: body ? [...body.querySelectorAll('.katex-display')].map((el) => Math.max(0, el.scrollWidth - el.clientWidth)) : [],
          tableOverflow: body ? [...body.querySelectorAll('table')].map((el) => {
            const r = el.getBoundingClientRect(), b = body.getBoundingClientRect();
            return Math.max(0, r.right - b.right, b.left - r.left);
          }) : [],
        };
      })()`);
      const name = `${lang}-${view.name}-s${step}`;
      const local = [];
      const expectedCounter = `${String(step).padStart(2, '0')} / ${String(total).padStart(2, '0')}`;
      if (state.counter !== expectedCounter) local.push(`counter ${state.counter} != ${expectedCounter}`);
      if (state.expanded !== 'true' || !state.open || !state.focusInside) local.push('drawer or focus did not open');
      if (state.bodyOverflow > 1 || state.pageOverflow > 1) local.push(`overflow body=${state.bodyOverflow} page=${state.pageOverflow}`);
      if (state.rawMath || state.katexErrors) local.push('raw math or KaTeX error');
      if (state.katexOverflow.some((value) => value > 1) || state.tableOverflow.some((value) => value > 1)) local.push('KaTeX or table overflow');
      if (required[lang] && !state.text.includes(required[lang])) local.push(`missing ${required[lang]}`);
      for (const needle of forbidden) if (state.text.includes(needle)) local.push(`forbidden ${needle}`);
      writeFileSync(join(out, `${name}.png`), await page.screenshot());
      await page.press('Escape');
      await sleep(150);
      const closed = await page.evaluate(`({ open: document.querySelector('#deep-panel')?.open, focus: document.activeElement === document.querySelector('button.deep') })`);
      if (closed.open || !closed.focus) local.push('Escape or focus return failed');
      states.push({ name, ...state, closed, failures: local });
      failures.push(...local.map((failure) => `${name}: ${failure}`));
      console.log(`${name}: ${local.length ? local.join(', ') : 'PASS'}`);
      await page.close();
    }
  }
} finally {
  clearInterval(keepAlive);
  browser.close();
}
writeFileSync(join(out, 'report.json'), JSON.stringify({ slug, step, stateCount: states.length, states, failures }, null, 2) + '\n');
console.log(JSON.stringify({ stateCount: states.length, failures }, null, 2));
process.exitCode = failures.length ? 1 : 0;
