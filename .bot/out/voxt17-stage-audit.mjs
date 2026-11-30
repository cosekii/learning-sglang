// Two-state check for Voxt Ch. 11 Step 4's first-request line.
// Needs the dev server on 4321. Writes PNGs + report.json under .bot/out.
import { mkdirSync, writeFileSync } from 'node:fs';
import { launch, sleep } from '../../scripts/lib/browser.mjs';

const base = 'http://localhost:4321/learning-sglang';
const chapter = `${base}/voxt/ch/models-and-app-updates/`;
const out = '.bot/out/voxt17-stage-audit';
mkdirSync(out, { recursive: true });
const views = [
  { name: 'en-desktop', lang: 'en', width: 1440, height: 900 },
  { name: 'zh-desktop', lang: 'zh', width: 1440, height: 900 },
  { name: 'zh-390', lang: 'zh', width: 390, height: 844 },
];
const probe = `(() => {
  const viz = document.querySelector('.viz');
  const svg = viz?.querySelector('svg');
  const texts = [...svg.querySelectorAll('text')].filter((t) => {
    if (!t.textContent.trim()) return false;
    for (let n = t; n && n !== svg; n = n.parentElement) {
      const s = getComputedStyle(n);
      if (s.display === 'none' || s.visibility === 'hidden') return false;
    }
    return true;
  });
  const line = texts.find((t) => /waits for ready|等就绪|first text back|第一段文字|request done|请求完成/.test(t.textContent));
  const focus = svg.querySelector('.motion-focus');
  const box = (el) => { if (!el) return null; const r = el.getBoundingClientRect(); return { left: r.left, top: r.top, right: r.right, bottom: r.bottom }; };
  const sizes = texts.filter((t) => !/^(loops|循环)$/.test(t.textContent.trim())).map((t) => {
    const m = t.getScreenCTM();
    return m ? parseFloat(getComputedStyle(t).fontSize) * Math.hypot(m.b, m.d) : 0;
  });
  return {
    step: viz?.getAttribute('data-animation-step'),
    phase: viz?.getAttribute('data-animation-phase'),
    counter: document.querySelector('.counter')?.textContent.trim().replace(/\\s+/g, ' '),
    line: line?.textContent.trim() || null,
    lineBox: box(line), focusBox: box(focus),
    minFont: sizes.length ? Math.round(Math.min(...sizes) * 1000) / 1000 : null,
  };
})()`;

const browser = await launch({ width: 1440, height: 900 });
const keepAlive = setInterval(() => {}, 1000);
const failures = [], rows = [];
try {
  for (const view of views) {
    for (const entry of ['direct', 'previous']) {
      const page = await browser.tab({ width: view.width, height: view.height, mobile: view.width < 600 });
      await page.goto(chapter);
      await page.evaluate(`localStorage.setItem('lang', '${view.lang}')`);
      if (entry === 'direct') await page.goto(`${chapter}?step=4`);
      else { await page.goto(`${chapter}?step=3`); await sleep(1200); await page.press('ArrowRight'); }
      await sleep(350);
      const a = await page.evaluate(probe);
      writeFileSync(`${out}/${view.name}-${entry}-s4-p0.png`, await page.screenshot());
      await sleep(1050);
      const b = await page.evaluate(probe);
      writeFileSync(`${out}/${view.name}-${entry}-s4-p1.png`, await page.screenshot());
      const name = `${view.name}-${entry}`;
      rows.push({ name, a, b });
      if (a.step !== '3' || b.step !== '3') failures.push(`${name}: wrong step ${a.step}/${b.step}`);
      if (!/04 \/ 06/.test(a.counter || '')) failures.push(`${name}: counter ${a.counter}`);
      if (!a.line || !b.line) failures.push(`${name}: request line missing`);
      else if (a.line === b.line) failures.push(`${name}: request line did not change (${a.line})`);
      if (a.phase === b.phase) failures.push(`${name}: phase did not advance (${a.phase})`);
      const f = a.focusBox, lb = a.lineBox;
      if (f && lb && (lb.top < f.top - 1 || lb.bottom > f.bottom + 1)) failures.push(`${name}: request line outside focus`);
      if (!a.minFont || a.minFont < 10) failures.push(`${name}: min font ${a.minFont}`);
      await page.close();
    }
  }
} finally {
  clearInterval(keepAlive);
  await browser.close();
}
writeFileSync(`${out}/report.json`, JSON.stringify({ failures, rows }, null, 2));
console.log(JSON.stringify({ failures, states: rows.map((r) => ({ name: r.name, a: r.a.line, b: r.b.line, minFont: r.a.minFont })) }, null, 2));
process.exit(failures.length ? 1 : 0);
