// Check one ML 03 deep-dive step at every language and viewport.
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { launch, sleep } from '../../scripts/lib/browser.mjs';

const base = (process.env.BASE || 'http://localhost:4362/learning-sglang').replace(/\/$/, '');
const step = Number(process.env.STEP || 6);
const out = process.env.OUT || `.bot/out/ml03-step${step}-deep-audit`;
const expected = {
  3: {
    en: 'plain fill and a dashed stroke, not a hatch pattern',
    zh: '普通填充加虚线描边，不是斜线填充',
  },
  6: {
    en: 'Chapter 4 Step 1 starts a new line with a constructed tensor job',
    zh: '第 4 章第 1 步另起一条线，用一份构造的张量工作做对照',
  },
}[step];
if (!expected) throw new Error(`No expected text configured for Step ${step}`);
mkdirSync(out, { recursive: true });
const states = [];
const failures = [];
const check = (condition, message) => { if (!condition) failures.push(message); };
let browser;
try {
  browser = await launch({ width: 1440, height: 900 });
  for (const lang of ['en', 'zh']) for (const width of [1440, 360, 390, 430]) {
    const page = await browser.tab({ width, height: width === 1440 ? 900 : 1400, mobile: width !== 1440 });
    const url = `${base}/ml-sys/ch/03-hybrid-state-cache/?step=${step}`;
    await page.goto(url);
    await page.evaluate(`localStorage.setItem('lang', '${lang}'); localStorage.setItem('deep', '0')`);
    await page.goto(url);
    await sleep(400);
    await page.evaluate(`(() => { const b = document.querySelector('button.deep'); if (b?.getAttribute('aria-expanded') !== 'true') b.click(); })()`);
    await sleep(450);
    const name = `s${step}-${lang}-${width}-deep`;
    const state = await page.evaluate(`(() => {
      const body = document.querySelector('.deep-body');
      const dialog = document.querySelector('dialog.deep-panel');
      return {
        expanded: document.querySelector('button.deep')?.getAttribute('aria-expanded'),
        counter: document.querySelector('.counter')?.textContent.trim().replace(/\\s+/g, ''),
        text: body?.textContent.replace(/\\s+/g, ' ').trim() || '',
        overflow: body ? body.scrollWidth - body.clientWidth : null,
        wide: body ? [...body.querySelectorAll('*')].filter((el) => {
          const style = getComputedStyle(el);
          return style.display !== 'none' && style.visibility !== 'hidden' && !el.closest('.katex-mathml');
        }).map((el) => ({
          tag: el.tagName, className: String(el.className), text: el.textContent?.replace(/\\s+/g, ' ').trim().slice(0, 140),
          scroll: el.scrollWidth - el.clientWidth,
          right: el.getBoundingClientRect().right - body.getBoundingClientRect().right,
        })).filter((item) => item.scroll > 1 || item.right > 1).slice(0, 20) : [],
        pageOverflow: document.documentElement.scrollWidth > document.documentElement.clientWidth + 1,
        katexErrors: document.querySelectorAll('.deep-body .katex-error').length,
        rawMath: body?.textContent.includes('$$') || false,
        focusInside: Boolean(dialog?.contains(document.activeElement)),
      };
    })()`);
    check(state.expanded === 'true' && state.counter === `0${step}/06`, `${name}: wrong identity ${JSON.stringify(state)}`);
    check(state.focusInside, `${name}: focus did not enter the drawer`);
    check(state.text.includes(expected[lang]), `${name}: missing required text ${expected[lang]}`);
    check(state.overflow <= 1 && !state.pageOverflow && !state.katexErrors && !state.rawMath, `${name}: rendering failed ${JSON.stringify({ ...state, text: undefined })}`);
    const tabStops = [];
    for (let i = 0; i < 6; i++) {
      await page.press('Tab');
      tabStops.push(await page.evaluate(`document.querySelector('dialog.deep-panel')?.contains(document.activeElement)`));
    }
    await page.press('Escape');
    await sleep(150);
    const closed = await page.evaluate(`({ expanded: document.querySelector('button.deep')?.getAttribute('aria-expanded'), focusReturned: document.activeElement === document.querySelector('button.deep') })`);
    check(tabStops.every(Boolean), `${name}: Tab escaped the drawer ${JSON.stringify(tabStops)}`);
    check(closed.expanded === 'false' && closed.focusReturned, `${name}: Escape or focus return failed ${JSON.stringify(closed)}`);
    const png = await page.screenshot();
    writeFileSync(join(out, `${name}.png`), png);
    states.push({ name, ...state, text: undefined, tabStops, closed });
    await page.close();
  }
} finally {
  browser?.close();
}
const report = { step, failures, stateCount: states.length, states };
writeFileSync(join(out, 'report.json'), JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify({ step, failures, stateCount: states.length, report: join(out, 'report.json') }, null, 2));
if (failures.length || states.length !== 8) process.exit(1);
