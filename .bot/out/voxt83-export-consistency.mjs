// Voxt-83: the same finished history row must show identical id, time, app and
// delivered text on the desktop and the phone layout. Step 7 is the JSONL
// export (id, created_at, app, text, heard); step 8 is the Markdown export
// (time, app, text). usage: node .bot/out/voxt83-export-consistency.mjs [baseUrl]
import { mkdirSync, writeFileSync } from 'node:fs';
import { launch, sleep } from '../../scripts/lib/browser.mjs';

const base = (process.argv[2] ?? 'http://localhost:4371/learning-sglang').replace(/\/$/, '');
const url = (step) => `${base}/voxt/ch/history-retry-retention/?step=${step}`;
const VIEWS = [
  { name: 'desktop', width: 1000, height: 900, mobile: false },
  { name: 'phone', width: 390, height: 844, mobile: true },
];
const LANGS = ['en', 'zh'];
const FINAL = { 7: 5, 8: 5 };

const SNAP = `(() => {
  const svg = document.querySelector('figure.viz svg');
  const visible = (el) => {
    const r = el.getBoundingClientRect();
    if (!r.width || !r.height) return false;
    for (let n = el; n instanceof SVGElement; n = n.parentElement) {
      const s = getComputedStyle(n);
      if (s.display === 'none' || s.visibility === 'hidden' || Number(s.opacity) === 0) return false;
    }
    return true;
  };
  const nodes = [...svg.querySelectorAll('text')]
    .filter((t) => visible(t) && t.textContent.trim())
    .map((t) => t.textContent.trim());
  return {
    phase: +document.querySelector('[data-animation-step]').dataset.animationPhase,
    joined: nodes.join('\\n'),
    row: nodes.find((x) => x.startsWith('- 09:14')) ?? null,
  };
})()`;

const waitFinal = async (page, want) => {
  for (let i = 0; i < 90; i++) {
    const p = await page.evaluate(`+document.querySelector('[data-animation-step]').dataset.animationPhase`);
    if (p === want) { await sleep(450); return true; }
    await sleep(100);
  }
  return false;
};

const JSONL_FIELDS = [
  ['id', '"id":"7f3"'],
  ['time', '"2026-11-26T09:14:00Z"'],
  ['app', '"app":"Mail"'],
  ['text', '"text":"send it to Priya."'],
  ['heard', '"heard":"send it to Priya."'],
];
const MARKDOWN_ROW = '- 09:14 · Mail: send it to Priya.';

const browser = await launch({ port: 9350 });
const report = { base, checks: 0, failures: [], rows: [] };
for (const lang of LANGS) {
  for (const step of [7, 8]) {
    const snaps = {};
    for (const view of VIEWS) {
      const page = await browser.tab({ width: view.width, height: view.height, mobile: view.mobile });
      await page.evaluate(`localStorage.setItem('lang', '${lang}')`).catch(() => {});
      await page.goto(url(step));
      await page.evaluate(`localStorage.setItem('lang', '${lang}')`).catch(() => {});
      await page.goto(url(step));
      await sleep(900);
      const ok = await waitFinal(page, FINAL[step]);
      if (!ok) report.failures.push({ lang, step, view: view.name, issue: 'final phase never reached' });
      const snap = await page.evaluate(SNAP);
      await page.close();
      snaps[view.name] = snap;
      report.rows.push({ lang, step, view: view.name, phase: snap.phase, row: snap.row });
    }
    const d = snaps.desktop, p = snaps.phone;
    report.checks++;
    if (!d || !p) { report.failures.push({ lang, step, issue: 'missing viewport snapshot' }); continue; }
    const all = [d.joined, p.joined];
    if (all.some((s) => s.includes('hello Priya'))) {
      report.failures.push({ lang, step, issue: 'one viewport still shows "hello Priya"' });
    }
    if (step === 7) {
      for (const [field, needle] of JSONL_FIELDS) {
        for (const view of VIEWS) {
          if (!snaps[view.name].joined.includes(needle)) {
            report.failures.push({ lang, step, view: view.name, field, issue: `missing ${needle}` });
          }
        }
        const dv = d.joined.includes(needle), pv = p.joined.includes(needle);
        if (dv !== pv) report.failures.push({ lang, step, field, issue: 'field differs between viewports' });
      }
    } else {
      for (const view of VIEWS) {
        if (snaps[view.name].row !== MARKDOWN_ROW) {
          report.failures.push({ lang, step, view: view.name, field: 'row', got: snaps[view.name].row, want: MARKDOWN_ROW });
        }
      }
      if (d.row !== p.row) report.failures.push({ lang, step, issue: 'desktop and phone rows differ', desktop: d.row, phone: p.row });
    }
  }
}
browser.close();
mkdirSync('.bot/out/voxt83-export-consistency', { recursive: true });
writeFileSync('.bot/out/voxt83-export-consistency/report.json', JSON.stringify(report, null, 2) + '\n');
console.log(`checks=${report.checks} failures=${report.failures.length}`);
if (report.failures.length) { console.log(JSON.stringify(report.failures.slice(0, 12), null, 1)); process.exit(1); }
