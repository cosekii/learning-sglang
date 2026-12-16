// Omni source-notes disclosure and Deep dive interaction audit.
// usage: BASE=http://localhost:4321/learning-sglang LABEL=after node scripts/omni-source-notes-audit.mjs
import { mkdirSync, writeFileSync } from 'node:fs';
import { launch, sleep } from './lib/browser.mjs';

const base = (process.env.BASE ?? 'http://localhost:4321/learning-sglang').replace(/\/$/, '');
const label = process.env.LABEL ?? 'after';
const url = `${base}/omni/ch/01-config-to-runtime/?step=1`;
const OUT = new URL('../.bot/out/omni168-source-notes/', import.meta.url);
mkdirSync(OUT, { recursive: true });
const browser = await launch({ port: 0 });
const report = { label, checks: 0, failures: [], states: [] };

function check(ok, scope, message) {
  report.checks += 1;
  if (!ok) report.failures.push({ scope, message });
}

const measure = (lang) => `(() => {
  const details = document.querySelector('.stage > details.i18n-${lang}');
  const summary = details?.querySelector('summary');
  const canvas = document.querySelector('.viz .canvas');
  const viz = document.querySelector('figure.viz');
  const panel = details?.getBoundingClientRect();
  const sr = summary?.getBoundingClientRect();
  return {
    open: details?.open === true,
    documentHeight: document.documentElement.scrollHeight,
    documentOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    canvasHeight: canvas?.getBoundingClientRect().height ?? 0,
    vizHeight: viz?.getBoundingClientRect().height ?? 0,
    panelTop: panel?.top ?? -1,
    panelBottom: panel?.bottom ?? -1,
    panelHeight: panel?.height ?? 0,
    panelOverflow: details ? details.scrollWidth - details.clientWidth : -1,
    panelClientHeight: details?.clientHeight ?? 0,
    panelScrollHeight: details?.scrollHeight ?? 0,
    scrollTop: details?.scrollTop ?? 0,
    summaryVisible: !!(panel && sr && sr.top >= panel.top - 1 && sr.bottom <= panel.bottom + 1 && sr.bottom > 0 && sr.top < innerHeight),
    summaryFocused: document.activeElement === summary,
    viewportHeight: innerHeight,
  };
})()`;

async function setSource(page, lang, open) {
  const current = await page.evaluate(`document.querySelector('.stage > details.i18n-${lang}')?.open === true`);
  if (current !== open) await page.evaluate(`document.querySelector('.stage > details.i18n-${lang}').open = ${open}`);
  await sleep(80);
}

try {
  for (const lang of ['en', 'zh']) {
    for (const [view, width, height, mobile] of [['desktop', 1440, 900, false], ['360', 360, 844, true], ['390', 390, 844, true], ['430', 430, 844, true]]) {
      const scope = `${lang}-${view}`;
      const page = await browser.tab({ width, height, mobile, reducedMotion: true });
      try {
        await page.goto(url);
        await page.evaluate(`localStorage.setItem('lang', '${lang}'); localStorage.setItem('deep', '0')`);
        await page.goto(url);
        await sleep(700);
        const closed = await page.evaluate(measure(lang));
        check(!closed.open, scope, 'source notes start closed');

        await page.evaluate(`document.querySelector('.stage > details.i18n-${lang} summary').click()`);
        await sleep(100);
        const opened = await page.evaluate(measure(lang));
        check(opened.open, scope, 'click opens source notes');
        check(opened.documentHeight <= closed.documentHeight + 2, scope, `opening grows document ${closed.documentHeight}→${opened.documentHeight}`);
        check(opened.canvasHeight >= closed.canvasHeight - 2, scope, `opening shrinks canvas ${closed.canvasHeight}→${opened.canvasHeight}`);
        check(opened.panelTop >= -1 && opened.panelBottom <= height + 1, scope, `panel outside viewport ${opened.panelTop}…${opened.panelBottom} of ${height}`);
        check(opened.panelOverflow <= 1 && opened.documentOverflow <= 1, scope, `horizontal overflow panel=${opened.panelOverflow} document=${opened.documentOverflow}`);
        check(opened.panelScrollHeight > opened.panelClientHeight, scope, `long notes have no internal scroll ${opened.panelClientHeight}/${opened.panelScrollHeight}`);
        if ((lang === 'en' && view === 'desktop') || (lang === 'zh' && view === '390')) {
          writeFileSync(new URL(`${label}-${scope}-source.png`, OUT), await page.screenshot());
        }

        await page.evaluate(`(() => { const d = document.querySelector('.stage > details.i18n-${lang}'); d.scrollTop = d.scrollHeight; })()`);
        await sleep(100);
        const scrolled = await page.evaluate(measure(lang));
        check(scrolled.scrollTop > 0, scope, 'source notes do not scroll');
        check(scrolled.summaryVisible, scope, 'summary is not visible after scrolling');
        report.states.push({ scope, closed, opened, scrolled });

        await setSource(page, lang, false);
        await page.evaluate(`document.querySelector('.stage > details.i18n-${lang} summary').focus()`);
        await page.press('Enter');
        await sleep(100);
        check((await page.evaluate(measure(lang))).open, scope, 'Enter does not open source notes');
        await page.evaluate(`document.querySelector('.stage > details.i18n-${lang} summary').focus()`);
        await page.press('Space');
        await sleep(100);
        check(!(await page.evaluate(measure(lang))).open, scope, 'Space does not close source notes');
        await page.press('Space');
        await sleep(100);
        check((await page.evaluate(measure(lang))).open, scope, 'Space does not reopen source notes');
        await page.press('Escape');
        await sleep(100);
        const escaped = await page.evaluate(measure(lang));
        check(!escaped.open, scope, 'Escape does not close source notes');
        check(escaped.summaryFocused, scope, 'Escape does not return focus to source summary');

        await setSource(page, lang, true);
        await page.evaluate(`document.querySelector('.stage > details.i18n-${lang} summary').focus()`);
        await page.press('D');
        await sleep(150);
        const both = await page.evaluate(`(() => { const d = document.querySelector('#deep-panel'); return { source: document.querySelector('.stage > details.i18n-${lang}')?.open === true, deep: d?.open === true, modal: d?.matches(':modal') === true, focus: d?.contains(document.activeElement) === true }; })()`);
        check(both.source && both.deep && both.modal && both.focus, scope, `Deep dive does not open separately ${JSON.stringify(both)}`);
        for (let i = 0; i < 6; i++) {
          await page.press('Tab');
          check(await page.evaluate(`document.querySelector('#deep-panel')?.contains(document.activeElement) === true`), scope, `Tab ${i + 1} leaves Deep dive`);
        }
        await page.press('Escape');
        await sleep(120);
        const afterDeep = await page.evaluate(`(() => ({ source: document.querySelector('.stage > details.i18n-${lang}')?.open === true, deep: document.querySelector('#deep-panel')?.open === true, returned: document.activeElement === document.querySelector('button.deep') }))()`);
        check(!afterDeep.deep && afterDeep.returned, scope, `Deep dive Escape/focus failed ${JSON.stringify(afterDeep)}`);
        check(afterDeep.source, scope, 'closing Deep dive also closes source notes');

        for (let race = 0; race < 3; race++) {
          await setSource(page, lang, true);
          await page.evaluate(`document.querySelector('button.deep').focus()`);
          await page.press('Enter');
          await sleep(120);
          await page.press('Escape');
          await page.evaluate(`document.querySelector('.stage > details.i18n-${lang} summary').focus()`);
          await page.press('Escape');
          await sleep(500);
          const chained = await page.evaluate(measure(lang));
          check(!chained.open && chained.summaryFocused, scope, `chained Escape ${race + 1} loses source focus ${JSON.stringify(chained)}`);
        }

        await setSource(page, lang, false);
        for (const key of ['Enter', 'Space']) {
          await page.evaluate(`document.querySelector('button.deep').focus()`);
          await page.press(key);
          await sleep(120);
          check(await page.evaluate(`document.querySelector('#deep-panel')?.matches(':modal') === true`), scope, `${key} does not open Deep dive`);
          await page.press('Escape');
          await sleep(120);
          check(await page.evaluate(`!document.querySelector('#deep-panel')?.open && document.activeElement === document.querySelector('button.deep')`), scope, `${key} Deep dive Escape/focus failed`);
        }
      } catch (error) {
        check(false, scope, error.stack || error.message);
      } finally {
        await page.close();
      }
    }
  }
  for (const [book, path] of [['sglang', 'ch/02-attention'], ['ml-sys', 'ml-sys/ch/01-measure-inference'], ['voxt', 'voxt/ch/notes']]) {
    const page = await browser.tab({ width: 1440, height: 900, reducedMotion: true });
    try {
      await page.goto(`${base}/${path}/?step=1`);
      await page.evaluate(`localStorage.setItem('lang', 'en')`);
      await page.goto(`${base}/${path}/?step=1`);
      await page.evaluate(`document.querySelector('.stage > details.i18n-en summary')?.click()`);
      const scoped = await page.evaluate(`(() => ({ book: document.querySelector('main.stage')?.dataset.book, position: getComputedStyle(document.querySelector('.stage > details.i18n-en')).position }))()`);
      check(scoped.book === book, `scope-${book}`, `wrong book hook ${scoped.book}`);
      check(scoped.position === 'static', `scope-${book}`, `Omni panel styling leaked: ${scoped.position}`);
    } catch (error) {
      check(false, `scope-${book}`, error.stack || error.message);
    } finally {
      await page.close();
    }
  }
} finally {
  await browser.close();
}

writeFileSync(new URL(`report-${label}.json`, OUT), JSON.stringify(report, null, 2));
console.log(JSON.stringify({ label, checks: report.checks, states: report.states.length, failureCount: report.failures.length, failures: report.failures.slice(0, 20) }, null, 2));
process.exit(report.failures.length ? 1 : 0);
