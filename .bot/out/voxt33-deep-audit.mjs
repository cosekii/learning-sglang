// Voxt-33: open Ch.11's deep drawer at phone widths and report horizontal overflow.
// Visible layers only: KaTeX's hidden MathML mirror is excluded; formulas are judged by
// .katex-display scroll, tables by their own local-scroll wrapper (site convention).
// usage: BASE=... node .bot/out/voxt33-deep-audit.mjs [steps...]
import { launch, sleep } from '../../scripts/lib/browser.mjs';

const base = (process.env.BASE || 'http://localhost:4832/learning-sglang').replace(/\/$/, '');
const slug = process.env.SLUG || 'models-and-app-updates';
const steps = process.argv.slice(2).map(Number);
const stepList = steps.length ? steps : [1, 2, 3, 4, 5, 6];
const widths = (process.env.WIDTHS || '360,390,430').split(',').map(Number);
const langs = (process.env.LANGS || 'en,zh').split(',');

const browser = await launch({ port: 9341, width: 390, height: 844 });
const rows = [];
let failures = 0;
for (const lang of langs) {
  for (const width of widths) {
    for (const s of stepList) {
      const tab = await browser.tab({ width, height: 844, mobile: true });
      const url = `${base}/voxt/ch/${slug}/?step=${s}`;
      await tab.goto(url);
      await tab.evaluate(`localStorage.setItem('lang', ${JSON.stringify(lang)})`);
      await tab.goto(url);
      await sleep(900);
      await tab.evaluate(`(() => { const b = document.querySelector('button.deep'); if (b && b.getAttribute('aria-expanded') !== 'true') b.click(); })()`);
      await sleep(700);
      const r = await tab.evaluate(`(() => {
        const body = document.querySelector('.deep-body');
        if (!body) return { missing: true };
        const cr = body.getBoundingClientRect();
        const bad = [];
        for (const el of body.querySelectorAll('*')) {
          if (el.closest('.katex-mathml')) continue;             // hidden MathML mirror
          if (el.closest('.katex-display')) continue;            // judged below
          if (el.closest('table')) continue;                     // judged below
          const rc = el.getBoundingClientRect();
          if (rc.width === 0) continue;
          const over = Math.round((rc.right - cr.right) * 100) / 100;
          if (over > 0.5) bad.push({ tag: el.tagName, cls: String(el.className).slice(0, 30), over, text: (el.textContent || '').trim().slice(0, 50) });
        }
        const math = [...body.querySelectorAll('.katex-display')]
          .map((d) => d.scrollWidth - d.clientWidth).filter((n) => n > 1);
        const tables = [...body.querySelectorAll('table')]
          .map((t) => t.scrollWidth - t.parentElement.clientWidth).filter((n) => n > 1);
        const pageOver = document.documentElement.scrollWidth - document.documentElement.clientWidth;
        return {
          bodyOver: Math.round((body.scrollWidth - body.clientWidth) * 100) / 100,
          pageOver, mathMax: math.length ? Math.max(...math) : 0, tableMax: tables.length ? Math.max(...tables) : 0,
          bad: bad.slice(0, 5), badCount: bad.length,
        };
      })()`);
      await tab.close();
      if (r.missing) { console.log(`MISSING deep ${lang} ${width} s${s}`); failures++; continue; }
      const flag = r.bodyOver > 0 || r.pageOver > 0 || r.mathMax > 0 || r.badCount > 0;
      if (flag) failures++;
      rows.push({ lang, width, s, ...r });
      console.log(`${flag ? 'FAIL' : 'ok  '} ${lang} ${width}px s${s} bodyOver=${r.bodyOver} pageOver=${r.pageOver} mathScroll=${r.mathMax} tableScroll=${r.tableMax} bad=${r.badCount}${r.bad.length ? ' ' + JSON.stringify(r.bad) : ''}`);
    }
  }
}
browser.close();
const fails = rows.filter((r) => r.bodyOver > 0 || r.pageOver > 0 || r.mathMax > 0 || r.badCount > 0);
console.log(`\n${fails.length} failing states of ${rows.length}; tables with local scroll: ${rows.filter((r) => r.tableMax > 0).length}`);
process.exit(failures ? 1 : 0);
