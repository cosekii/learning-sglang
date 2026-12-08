// Voxt-33: open Ch.11's deep drawer at phone widths and check it as EVAL 142-143 asks:
// drawer identity + focus, two-sided bounds for every visible descendant, and the
// .katex-display / table scroll of each container. KaTeX's hidden MathML mirror is
// skipped (it is clipped by design); the visible .katex-html children are not.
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
        const btn = document.querySelector('button.deep');
        const panel = document.querySelector('#deep-panel');
        const body = document.querySelector('.deep-body');
        if (!btn || !panel || !body) return { missing: true };
        const drawerBad = [];
        if (btn.getAttribute('aria-expanded') !== 'true') drawerBad.push('aria-expanded');
        if (!panel.hasAttribute('open')) drawerBad.push('dialog open');
        if (!panel.contains(document.activeElement)) drawerBad.push('focus inside');
        const cr = body.getBoundingClientRect();
        const bad = [];
        for (const el of body.querySelectorAll('*')) {
          if (el.closest('.katex-mathml')) continue;             // hidden MathML mirror, clipped by design
          const rc = el.getBoundingClientRect();
          if (rc.width === 0) continue;
          const left = Math.round((cr.left - rc.left) * 100) / 100;
          const right = Math.round((rc.right - cr.right) * 100) / 100;
          if (left > 0.5 || right > 0.5) bad.push({ tag: el.tagName, cls: String(el.className).slice(0, 30), left, right, text: (el.textContent || '').trim().slice(0, 40) });
        }
        const math = [...body.querySelectorAll('.katex-display')]
          .map((d) => d.scrollWidth - d.clientWidth).filter((n) => n > 1);
        const tables = [...body.querySelectorAll('table')]
          .map((t) => t.scrollWidth - t.parentElement.clientWidth).filter((n) => n > 1);
        const pageOver = document.documentElement.scrollWidth - document.documentElement.clientWidth;
        return {
          drawerBad, bodyOver: Math.round((body.scrollWidth - body.clientWidth) * 100) / 100,
          pageOver, mathMax: math.length ? Math.max(...math) : 0, tableMax: tables.length ? Math.max(...tables) : 0,
          bad: bad.slice(0, 5), badCount: bad.length,
        };
      })()`);
      await tab.close();
      if (r.missing) { console.log(`MISSING deep ${lang} ${width} s${s}`); failures++; continue; }
      const flag = r.drawerBad.length > 0 || r.bodyOver > 0 || r.pageOver > 0 || r.mathMax > 0 || r.tableMax > 0 || r.badCount > 0;
      if (flag) failures++;
      rows.push({ lang, width, s, ...r });
      console.log(`${flag ? 'FAIL' : 'ok  '} ${lang} ${width}px s${s} drawer=${r.drawerBad.length ? r.drawerBad.join('+') : 'ok'} bodyOver=${r.bodyOver} pageOver=${r.pageOver} mathScroll=${r.mathMax} tableScroll=${r.tableMax} bad=${r.badCount}${r.bad.length ? ' ' + JSON.stringify(r.bad) : ''}`);
    }
  }
}
browser.close();
const fails = rows.filter((r) => r.drawerBad.length > 0 || r.bodyOver > 0 || r.pageOver > 0 || r.mathMax > 0 || r.tableMax > 0 || r.badCount > 0);
console.log(`\n${fails.length} failing states of ${rows.length}`);
process.exit(failures ? 1 : 0);
