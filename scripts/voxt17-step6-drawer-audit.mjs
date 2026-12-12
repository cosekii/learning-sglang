// Voxt Ch.17 Step 6 deep drawer: open/close, aria-expanded, focus entry and
// return, page/body overflow at 360/390/430 px; desktop open-drawer stage text
// >= 10 CSS px and caption <= 3 lines. Also asserts the new "Not expanded"
// paragraph is in the drawer in both languages.
// Run with a dev server: node scripts/voxt17-step6-drawer-audit.mjs
import { mkdirSync, writeFileSync } from 'node:fs';
import { launch, sleep } from './lib/browser.mjs';

const BASE = (process.env.BASE || 'http://localhost:4321/learning-sglang').replace(/\/$/, '');
const OUT = '.bot/out/voxt17-step6-drawer';
mkdirSync(OUT, { recursive: true });

const state = `(() => {
  const d = document.querySelector('#deep-panel');
  const btn = document.querySelector('button.deep');
  const body = document.querySelector('.deep-body');
  const cap = document.querySelector('.caption');
  const range = document.createRange();
  if (cap) range.selectNodeContents(cap);
  const capLines = cap ? new Set([...range.getClientRects()].filter((r) => r.width > 0).map((r) => Math.round(r.top))).size : 0;
  const fonts = [...document.querySelectorAll('figure.viz svg text')]
    .filter((t) => { const r = t.getBoundingClientRect(); return r.width > 0 && r.height > 0; })
    .map((t) => parseFloat(getComputedStyle(t).fontSize)).filter((n) => n > 0);
  return {
    open: !!d?.open,
    expanded: btn?.getAttribute('aria-expanded'),
    activeInDialog: !!(d && d.open && d.contains(document.activeElement)),
    focusOnLauncher: document.activeElement === btn,
    pageOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    bodyOverflow: body ? body.scrollWidth - body.clientWidth : -1,
    bodyText: body?.textContent ?? '',
    captionLines: capLines,
    minFont: fonts.length ? Math.min(...fonts) : null,
  };
})()`;

const failures = [];
const rows = [];
const browser = await launch({ port: 9338 });
try {
  for (const lang of ['en', 'zh']) {
    for (const width of [360, 390, 430]) {
      const page = await browser.tab({ width, height: width === 360 ? 780 : width === 390 ? 844 : 900, mobile: true });
      const url = `${BASE}/voxt/ch/rewrite-and-translate/?step=6`;
      await page.goto(url);
      await page.evaluate(`localStorage.setItem('lang', '${lang}')`);
      await page.goto(url);
      await sleep(700);
      for (let i = 0; i < 3; i++) {
        await page.evaluate(`document.querySelector('button.deep')?.click()`);
        await sleep(400);
        if (await page.evaluate(`!!document.querySelector('#deep-panel')?.open`)) break;
      }
      const opened = await page.evaluate(state);
      writeFileSync(`${OUT}/drawer-${lang}-${width}-open.png`, await page.screenshot());
      await page.press('Escape');
      await sleep(400);
      const closed = await page.evaluate(state);
      rows.push({ name: `drawer-${lang}-${width}`, lang, width, opened, closed });
      const a = (ok, msg) => { if (!ok) failures.push(`${lang}-${width}: ${msg}`); };
      a(opened.open, 'drawer opens');
      a(opened.expanded === 'true', `aria-expanded true (got ${opened.expanded})`);
      a(opened.activeInDialog, 'focus enters the drawer');
      a(opened.pageOverflow <= 0, `no page overflow (got ${opened.pageOverflow})`);
      a(opened.bodyOverflow <= 0, `no deep-body overflow (got ${opened.bodyOverflow})`);
      const note = lang === 'zh' ? '本步深入讲解不展开' : 'Not expanded in this deep dive';
      a(opened.bodyText.includes(note), `drawer has "${note}"`);
      a(closed.open === false, 'Escape closes the drawer');
      a(closed.expanded === 'false', `aria-expanded false after Escape (got ${closed.expanded})`);
      a(closed.focusOnLauncher, 'focus returns to the launcher');
      await page.close();
    }
  }
  for (const lang of ['en', 'zh']) {
    const page = await browser.tab({ width: 1440, height: 900, mobile: false });
    const url = `${BASE}/voxt/ch/rewrite-and-translate/?step=6`;
    await page.goto(url);
    await page.evaluate(`localStorage.setItem('lang', '${lang}')`);
    await page.goto(url);
    await sleep(700);
    for (let i = 0; i < 3; i++) {
      await page.evaluate(`document.querySelector('button.deep')?.click()`);
      await sleep(400);
      if (await page.evaluate(`!!document.querySelector('#deep-panel')?.open`)) break;
    }
    const opened = await page.evaluate(state);
    writeFileSync(`${OUT}/drawer-${lang}-1440-open.png`, await page.screenshot());
    rows.push({ name: `drawer-${lang}-1440`, lang, width: 1440, opened, closed: null });
    const a = (ok, msg) => { if (!ok) failures.push(`${lang}-1440: ${msg}`); };
    a(opened.open, 'desktop drawer opens');
    a(opened.expanded === 'true', `desktop aria-expanded true (got ${opened.expanded})`);
    a(opened.pageOverflow <= 0, `desktop no page overflow (got ${opened.pageOverflow})`);
    a(opened.bodyOverflow <= 0, `desktop no deep-body overflow (got ${opened.bodyOverflow})`);
    a(opened.captionLines <= 3, `desktop caption <= 3 lines with drawer open (got ${opened.captionLines})`);
    a(opened.minFont !== null && opened.minFont >= 10, `desktop visible SVG text >= 10 CSS px with drawer open (got ${opened.minFont})`);
    await page.close();
  }
} finally {
  await browser.close();
}
writeFileSync(`${OUT}/matrix.json`, JSON.stringify({ rows, failures }, null, 2));
console.log(`drawer audit: ${rows.length} entries, ${failures.length} failure(s)`);
for (const f of failures) console.error(`FAIL ${f}`);
if (failures.length) process.exit(1);
console.log('all clear');
