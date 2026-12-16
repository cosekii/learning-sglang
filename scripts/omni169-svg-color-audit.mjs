// Omni-169: computed SVG foreground colors in Ch.13 Steps 3 and 5.
// usage: BASE=http://localhost:4321/learning-sglang LABEL=after node scripts/omni169-svg-color-audit.mjs
import { mkdirSync, writeFileSync } from 'node:fs';
import { launch, sleep } from './lib/browser.mjs';

const base = (process.env.BASE ?? 'http://localhost:4321/learning-sglang').replace(/\/$/, '');
const label = process.env.LABEL ?? 'after';
const OUT = new URL('../.bot/out/omni169-svg-color/', import.meta.url);
mkdirSync(OUT, { recursive: true });
const browser = await launch({ port: 0 });
const report = { label, checks: 0, failures: [], states: [] };
const check = (ok, scope, message) => {
  report.checks += 1;
  if (!ok) report.failures.push({ scope, message });
};

async function waitFor(page, expression, timeout = 12000) {
  const start = Date.now();
  while (Date.now() - start < timeout) {
    if (await page.evaluate(expression)) return;
    await sleep(40);
  }
  throw new Error(`Timed out: ${expression}`);
}

const capture = (step) => `(() => {
  const svg = document.querySelector('figure.viz svg');
  const phase = Number(document.querySelector('figure.viz')?.dataset.animationPhase);
  const reference = document.createElementNS(svg.namespaceURI, 'text');
  reference.setAttribute('fill', 'var(--fg)');
  svg.appendChild(reference);
  const foreground = getComputedStyle(reference).fill;
  reference.remove();
  const targets =${step === 3
    ? `[...svg.querySelectorAll('circle')].filter((el) => ['var(--text)', 'var(--fg)'].includes(el.getAttribute('fill'))).concat([...svg.querySelectorAll('[data-c1-shared]')])`
    : `[...svg.querySelectorAll('line')].filter((el) => ['var(--text)', 'var(--fg)'].includes(el.getAttribute('stroke')))`};
  const records = targets.map((el) => {
    const parent = el.closest('g[opacity]');
    return {
      tag: el.tagName.toLowerCase(),
      fill: el.getAttribute('fill'),
      stroke: el.getAttribute('stroke'),
      computedFill: getComputedStyle(el).fill,
      computedStroke: getComputedStyle(el).stroke,
      parentOpacity: parent ? Number(parent.getAttribute('opacity')) : 1,
    };
  });
  const undefinedVars = [];
  let textVars = 0;
  for (const el of svg.querySelectorAll('[fill], [stroke]')) {
    for (const attr of ['fill', 'stroke']) {
      const value = el.getAttribute(attr) ?? '';
      if (value.includes('var(--text)')) textVars += 1;
      for (const match of value.matchAll(/var\\((--[\\w-]+)(?:\\s*,\\s*([^)]*))?\\)/g)) {
        const fallback = match[2]?.trim();
        if (!getComputedStyle(document.documentElement).getPropertyValue(match[1]).trim() && !fallback) {
          undefinedVars.push({ tag: el.tagName.toLowerCase(), attr, value });
        }
      }
    }
  }
  return {
    phase,
    counter: document.querySelector('.counter')?.textContent.replace(/\\s+/g, ' ').trim(),
    foreground,
    records,
    undefinedVars,
    textVars,
  };
})()`;

function verify(state, initial, scope, step) {
  const expectedCounter = `${String(step).padStart(2, '0')} / 10`;
  check(state.counter === expectedCounter, scope, `counter ${state.counter}, expected ${expectedCounter}`);
  check(state.foreground === 'rgb(28, 27, 25)', scope, `unexpected project foreground ${state.foreground}`);
  check(state.undefinedVars.length === 0, scope, `undefined SVG variables ${JSON.stringify(state.undefinedVars)}`);
  check(state.textVars === 0, scope, `${state.textVars} uses of undefined var(--text)`);
  const expectedTargets = step === 3 ? 6 : scope.includes('desktop') ? 4 : 1;
  check(state.records.length === expectedTargets, scope, `${state.records.length} target primitives, expected ${expectedTargets}`);
  for (const record of state.records) {
    if (record.fill) check(record.computedFill === state.foreground, scope, `${record.tag} ${record.fill} computes ${record.computedFill}, expected ${state.foreground}`);
    if (record.stroke) check(record.computedStroke === state.foreground, scope, `${record.tag} ${record.stroke} computes ${record.computedStroke}, expected ${state.foreground}`);
    if (initial) check(record.parentOpacity < 1, scope, `${record.tag} is not idle/removed at phase ${state.phase}`);
    else check(record.parentOpacity === 1, scope, `${record.tag} is not visible at final phase ${state.phase}`);
  }
  if (initial && step === 3) check(state.records.some((record) => record.parentOpacity === 0), scope, 'no removed c=8/c=1 primitive in the initial state');
  if (initial && step === 5) check(state.records.some((record) => record.parentOpacity > 0 && record.parentOpacity < 1), scope, 'no idle memory-limit primitive in the initial state');
}

try {
  for (const step of [3, 5]) {
    for (const lang of ['en', 'zh']) {
      for (const [view, width, height, mobile] of [['desktop', 1440, 900, false], ['360', 360, 844, true], ['390', 390, 844, true], ['430', 430, 844, true]]) {
        for (const entry of ['direct', 'previous']) {
          const scope = `s${step}-${lang}-${view}-${entry}`;
          const page = await browser.tab({ width, height, mobile });
          try {
            const first = entry === 'previous' ? step - 1 : step;
            const url = `${base}/omni/ch/13-qwen3-omni-deployment/?step=${first}`;
            await page.goto(url);
            await page.evaluate(`localStorage.setItem('lang', '${lang}'); localStorage.setItem('deep', '0')`);
            await page.goto(url);
            if (entry === 'previous') {
              await waitFor(page, `document.querySelector('.counter')?.textContent.includes('${String(first).padStart(2, '0')} / 10')`);
              await page.press('ArrowRight');
            }
            await waitFor(page, `document.querySelector('figure.viz')?.dataset.animationStep === '${step - 1}'`);
            const initial = await page.evaluate(capture(step));
            const initialScope = `${scope}-initial`;
            check(initial.phase === 0, initialScope, `initial phase ${initial.phase}, expected 0`);
            verify(initial, true, initialScope, step);

            await waitFor(page, `(() => { const f = document.querySelector('figure.viz'); return f && f.dataset.animationPhase === f.dataset.animationFinalPhase; })()`);
            const final = await page.evaluate(capture(step));
            verify(final, false, `${scope}-final`, step);
            if ((step === 3 && lang === 'en' && view === 'desktop' && entry === 'direct') || (step === 5 && lang === 'zh' && view === '390' && entry === 'direct')) {
              writeFileSync(new URL(`${label}-${scope}-final.png`, OUT), await page.screenshot());
            }
            report.states.push({ scope, initial, final });
          } catch (error) {
            check(false, scope, error.stack || error.message);
          } finally {
            await page.close();
          }
        }
      }
    }
  }
} finally {
  await browser.close();
}

writeFileSync(new URL(`report-${label}.json`, OUT), JSON.stringify(report, null, 2));
console.log(JSON.stringify({ label, checks: report.checks, states: report.states.length, failureCount: report.failures.length, failures: report.failures.slice(0, 16) }, null, 2));
process.exit(report.failures.length ? 1 : 0);
