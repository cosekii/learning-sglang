import { mkdirSync, writeFileSync } from 'node:fs';
import { launch, sleep } from '../../scripts/lib/browser.mjs';

const BASE = (process.env.BASE ?? 'http://localhost:4769/learning-sglang').replace(/\/$/, '');
const PAGE = `${BASE}/omni/ch/07-shared-gpu-budgets/?step=1`;
const OUT = process.env.OUT ?? new URL('./omni110-followup-audit/', import.meta.url).pathname;
mkdirSync(OUT, { recursive: true });
const browser = await launch({ port: 9452 });
const report = { states: [], failures: [], assertions: 0, minFont: Infinity };

async function waitFor(page, expression, label, timeout = 25000) {
  const start = Date.now();
  while (Date.now() - start < timeout) {
    if (await page.evaluate(expression)) return;
    await sleep(50);
  }
  throw new Error(`timeout: ${label}`);
}

const views = [
  { lang: 'en', name: 'desktop', width: 1440, height: 900, mobile: false },
  { lang: 'zh', name: 'desktop', width: 1440, height: 900, mobile: false },
  { lang: 'en', name: 'phone390', width: 390, height: 844, mobile: true },
  { lang: 'zh', name: 'phone390', width: 390, height: 844, mobile: true },
];

try {
  for (const view of views) {
    const page = await browser.tab({ width: view.width, height: view.height, mobile: view.mobile });
    await page.goto(PAGE);
    await page.evaluate(`localStorage.setItem('lang', '${view.lang}'); localStorage.setItem('deep', '0')`);
    await page.goto(PAGE);
    for (const phase of [1, 5, 8]) {
      await waitFor(page, `document.querySelector('.viz')?.getAttribute('data-animation-phase') === '${phase}'`, `${view.lang} ${view.name} phase ${phase}`);
      await sleep(400);
      const id = `${view.lang}-${view.name}-p${phase}`;
      const state = await page.evaluate(`(() => {
        const failures = [];
        let checks = 0;
        const check = (condition, message) => { checks++; if (!condition) failures.push(message); };
        const root = document.querySelector('.viz');
        const svg = root.querySelector('svg');
        const visible = (el) => {
          const r = el.getBoundingClientRect();
          if (!r.width && !r.height) return false;
          for (let node = el; node instanceof SVGElement; node = node.parentElement) {
            const style = getComputedStyle(node);
            if (style.display === 'none' || style.visibility === 'hidden' || Number(style.opacity) === 0) return false;
          }
          return true;
        };
        check(document.querySelector('.counter')?.textContent.trim() === '01 / 07', 'counter');
        check(root.getAttribute('data-animation-phase') === '${phase}', 'phase identity');
        const frame = document.querySelector('[data-budget="frame"]');
        if (${phase === 5}) {
          check(visible(frame), 'phase 5 card frame is visible');
          check(getComputedStyle(frame).stroke === 'rgb(28, 27, 25)', 'phase 5 frame stroke is --fg, not none');
          check(getComputedStyle(frame).strokeWidth === '2px', 'phase 5 frame is highlighted at 2px');
        }
        const introColors = [
          ['limit', svg.querySelector('[data-intro="limit"]'), 'stroke'],
          ['total', svg.querySelector('[data-intro="total"]'), 'stroke'],
          ['endpoint', svg.querySelector('[data-intro="endpoint"]'), 'fill'],
        ];
        if (${phase === 1 || !view.mobile}) for (const [name, el, property] of introColors) {
          check(el && visible(el), name + ' is visible');
          if (!el) continue;
          const color = getComputedStyle(el)[property];
          check(color === 'rgb(28, 27, 25)', name + ' computed ' + property + ' is --fg');
          check(color !== 'rgb(0, 0, 0)', name + ' does not fall back to black');
        }
        const stageText = [...svg.querySelectorAll('text')].filter(visible).map((el) => el.textContent).join(' | ');
        check(!/head/i.test(stageText), 'stage has no unexplained head term');
        if (${phase >= 5}) check(stageText.includes(${JSON.stringify(view.lang === 'zh' ? '一组 k、v 列' : 'K/V COLUMN GROUP')}), 'stage explains the narrowed example as a k/v column group');
        if (${phase === 8}) for (const needle of ['TOKEN 101', '+ k101,v101', '151b', '75% + 25%']) check(stageText.includes(needle), 'final retains ' + needle);
        const bounds = svg.getBoundingClientRect();
        const boxes = [];
        let minFont = Infinity;
        for (const el of [...svg.querySelectorAll('text')].filter(visible)) {
          const r = el.getBoundingClientRect();
          const ctm = el.getScreenCTM();
          const size = parseFloat(getComputedStyle(el).fontSize) * Math.hypot(ctm.b, ctm.d);
          minFont = Math.min(minFont, size);
          check(size + 0.05 >= 10, 'small text: ' + el.textContent.trim().slice(0, 50) + ' = ' + size);
          check(r.left >= bounds.left - 1 && r.right <= bounds.right + 1, 'overflow: ' + el.textContent.trim().slice(0, 50));
          boxes.push({ el, r });
        }
        for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) {
          const a = boxes[i].r, b = boxes[j].r;
          if (Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1) failures.push('overlap: ' + boxes[i].el.textContent.trim().slice(0, 40) + ' × ' + boxes[j].el.textContent.trim().slice(0, 40));
        }
        return { checks, failures: [...new Set(failures)], minFont, frameStroke: getComputedStyle(frame).stroke, frameStrokeWidth: getComputedStyle(frame).strokeWidth };
      })()`);
      writeFileSync(`${OUT}/${id}.png`, await page.screenshot());
      report.states.push({ id, kind: 'stage', ...state });
      report.assertions += state.checks;
      report.minFont = Math.min(report.minFont, state.minFont);
      report.failures.push(...state.failures.map((failure) => `${id}: ${failure}`));
    }
    await page.evaluate(`document.querySelector('button.deep').click()`);
    await sleep(400);
    const id = `${view.lang}-${view.name}-deep`;
    const drawer = await page.evaluate(`(() => {
      const failures = [];
      let checks = 0;
      const check = (condition, message) => { checks++; if (!condition) failures.push(message); };
      const body = document.querySelector('.deep-body');
      const text = body.textContent;
      check(document.querySelector('button.deep').getAttribute('aria-expanded') === 'true', 'drawer expanded');
      check(document.querySelector('#deep-panel').open, 'drawer open');
      check(document.querySelector('#deep-panel').contains(document.activeElement), 'focus enters drawer');
      check(text.includes(${JSON.stringify(view.lang === 'zh' ? '一个 head，也就是一组 k、v 列' : 'one head: one group of k and v columns')}), 'deep defines head on first use');
      check(text.includes(${JSON.stringify(view.lang === 'zh' ? '真实模型每层有许多这样的组' : 'A real model has many such groups in each layer')}), 'deep says real models have many groups');
      const bodyOverflow = body.scrollWidth - body.clientWidth;
      const pageOverflow = document.documentElement.scrollWidth - document.documentElement.clientWidth;
      check(bodyOverflow <= 1, 'deep-body overflow = ' + bodyOverflow);
      check(pageOverflow <= 1, 'page overflow = ' + pageOverflow);
      return { checks, failures, bodyOverflow, pageOverflow };
    })()`);
    writeFileSync(`${OUT}/${id}.png`, await page.screenshot());
    report.states.push({ id, kind: 'deep', ...drawer });
    report.assertions += drawer.checks;
    report.failures.push(...drawer.failures.map((failure) => `${id}: ${failure}`));
    await page.close();
  }
} finally {
  await browser.close();
}

report.stateCount = report.states.length;
writeFileSync(`${OUT}/report.json`, JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 2));
if (report.failures.length) process.exitCode = 1;
