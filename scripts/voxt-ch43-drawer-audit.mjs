// Voxt Ch.43 deep-dive drawer audit. English and Chinese, desktop 1440 and 360/390/430 px, every
// step: aria-expanded, modal (background inert), focus inside, Tab containment, Escape closes and
// returns focus to the Deep dive button, open-drawer SVG font size, desktop caption <=3 lines,
// document and .deep-body horizontal containment, and KaTeX/table containment inside .deep-body.
// usage: node scripts/voxt-ch43-drawer-audit.mjs [baseUrl]
import { mkdirSync, writeFileSync } from 'node:fs';
import { launch, sleep } from './lib/browser.mjs';

const base = (process.argv[2] ?? 'http://localhost:4321/learning-sglang').replace(/\/$/, '');
const url = (step) => `${base}/voxt/ch/update-checks/?step=${step}`;
const OUT = new URL('../.bot/out/voxt-ch43-drawer/', import.meta.url);
mkdirSync(OUT, { recursive: true });

const SNAP = `(() => {
  const btn = document.querySelector('button.deep');
  const dlg = document.querySelector('dialog.deep-panel');
  const body = dlg?.querySelector('.deep-body');
  const bodyR = body?.getBoundingClientRect();
  const conv = [];
  for (const el of body ? body.querySelectorAll('.katex-display, .katex, table') : []) {
    const r = el.getBoundingClientRect();
    conv.push({ tag: el.tagName.toLowerCase(), left: +r.left.toFixed(1), right: +r.right.toFixed(1), bodyLeft: +bodyR.left.toFixed(1), bodyRight: +bodyR.right.toFixed(1) });
  }
  const svgTexts = [...document.querySelectorAll('figure.viz svg text')].filter((t) => {
    const r = t.getBoundingClientRect(); const cs = getComputedStyle(t);
    return r.width > 0 && r.height > 0 && cs.display !== 'none' && cs.visibility !== 'hidden';
  });
  const fonts = svgTexts.map((t) => parseFloat(getComputedStyle(t).fontSize)).filter(Number.isFinite);
  const cap = document.querySelector('.caption');
  const capCs = cap ? getComputedStyle(cap) : null;
  return {
    expanded: btn?.getAttribute('aria-expanded') === 'true',
    open: dlg?.open === true,
    modal: dlg?.matches(':modal') === true,
    focusInside: !!dlg && dlg.contains(document.activeElement),
    bodyChars: body ? body.textContent.trim().length : 0,
    bodyOverflow: body ? body.scrollWidth - body.clientWidth : -1,
    docOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    minFont: fonts.length ? Math.min(...fonts) : 0,
    captionLines: cap && capCs ? cap.scrollHeight / parseFloat(capCs.lineHeight) : 0,
    captionClipped: cap ? cap.scrollHeight <= cap.clientHeight + 1 : true,
    conv,
  };
})()`;

const browser = await launch({ port: 9366 });
const report = { base, checks: 0, failures: [], states: [] };

for (const lang of ['en', 'zh']) {
  for (const [view, width, height, mobile] of [['desktop', 1440, 900, false], ['430', 430, 844, true], ['390', 390, 844, true], ['360', 360, 844, true]]) {
    const page = await browser.tab({ width, height, mobile });
    await page.goto(url(1));
    await page.evaluate(`localStorage.setItem('lang', '${lang}')`);
    await page.goto(url(1));
    for (let n = 1; n <= 6; n++) {
      await page.goto(url(n));
      await sleep(350);
      const hasBtn = await page.evaluate(`!!document.querySelector('button.deep')`);
      if (!hasBtn) { report.failures.push({ lang, view, step: n, issue: 'no deep button' }); continue; }
      await page.evaluate(`document.querySelector('button.deep').click()`);
      await sleep(350);
      const s = await page.evaluate(SNAP);
      report.checks += 8;
      const tag = { lang, view, step: n };
      if (!s.expanded || !s.open) report.failures.push({ ...tag, issue: `drawer did not open ${JSON.stringify({ expanded: s.expanded, open: s.open })}` });
      if (!s.modal) report.failures.push({ ...tag, issue: 'drawer is not modal (background not inert)' });
      if (!s.focusInside) report.failures.push({ ...tag, issue: 'focus not inside the drawer' });
      if (s.bodyChars < 40) report.failures.push({ ...tag, issue: `deep body too short ${s.bodyChars}` });
      if (s.bodyOverflow > 1) report.failures.push({ ...tag, issue: `deep-body overflow ${s.bodyOverflow}` });
      if (s.docOverflow > 1) report.failures.push({ ...tag, issue: `document overflow ${s.docOverflow}` });
      for (const c of s.conv) {
        if (c.right > c.bodyRight + 1 || c.left < c.bodyLeft - 1) report.failures.push({ ...tag, issue: `${c.tag} outside deep-body ${JSON.stringify(c)}` });
      }
      if (view === 'desktop') {
        if (s.minFont < 10) report.failures.push({ ...tag, issue: `open-drawer SVG font ${s.minFont.toFixed(3)} < 10` });
        if (!s.captionClipped || s.captionLines > 3.2) report.failures.push({ ...tag, issue: `caption ${s.captionLines.toFixed(2)} lines or clipped=${s.captionClipped}` });
      }
      // Tab containment: eight Tab presses must keep focus inside the dialog.
      for (let i = 0; i < 8; i++) {
        await page.press('Tab');
        const inside = await page.evaluate(`!!document.activeElement && document.activeElement.closest('dialog.deep-panel') !== null`);
        if (!inside) { report.failures.push({ ...tag, issue: `Tab ${i + 1} left the drawer` }); break; }
      }
      await page.press('Escape');
      await sleep(300);
      const after = await page.evaluate(`(() => { const b = document.querySelector('button.deep'); return { expanded: b?.getAttribute('aria-expanded') === 'true', open: document.querySelector('dialog.deep-panel')?.open === true, returned: document.activeElement === b }; })()`);
      if (after.expanded || after.open) report.failures.push({ ...tag, issue: 'Escape did not close the drawer' });
      if (!after.returned) report.failures.push({ ...tag, issue: 'focus did not return to the Deep dive button' });
      report.states.push({ ...tag, minFont: +s.minFont.toFixed(3), captionLines: +s.captionLines.toFixed(2), bodyOverflow: s.bodyOverflow, docOverflow: s.docOverflow, convCount: s.conv.length, bodyChars: s.bodyChars });
    }
    await page.close();
  }
}

writeFileSync(new URL('report.json', OUT), JSON.stringify(report, null, 2));
console.log(JSON.stringify({ checks: report.checks, states: report.states.length, failureCount: report.failures.length, failures: report.failures.slice(0, 12) }, null, 2));
await browser.close();
process.exit(report.failures.length ? 1 : 0);
