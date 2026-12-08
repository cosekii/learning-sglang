// Voxt-116 Step 8 (stop vs cancel) mechanism probe.
// En desktop, 中文 desktop, 中文 390 × direct / previous; two timestamped states,
// final counter 08 / 08 + deep drawer, all-visible font ≥10 CSS px.
import { mkdirSync, writeFileSync } from 'node:fs';
import { launch, sleep } from '../../scripts/lib/browser.mjs';

const base = 'http://localhost:4321/learning-sglang';
const chapter = `${base}/voxt/ch/floating-pill/`;
const out = '.bot/out/voxt116-stop-cancel-audit';
mkdirSync(out, { recursive: true });

const probe = `(() => {
  const viz = document.querySelector('.viz');
  const svg = viz?.querySelector('svg');
  const texts = [...svg.querySelectorAll('text')].filter((t) => {
    if (!t.textContent.trim()) return false;
    for (let n = t; n && n !== svg; n = n.parentElement) {
      const s = getComputedStyle(n);
      if (s.display === 'none' || s.visibility === 'hidden' || parseFloat(s.opacity) < 0.05) return false;
    }
    return true;
  });
  const str = texts.map((t) => t.textContent.trim());
  const sizes = texts.map((t) => { const m = t.getScreenCTM(); return m ? parseFloat(getComputedStyle(t).fontSize) * Math.hypot(m.b, m.d) : 0; });
  return {
    step: viz?.getAttribute('data-animation-step'),
    phase: viz?.getAttribute('data-animation-phase'),
    finalPhase: viz?.getAttribute('data-animation-final-phase'),
    counter: (document.querySelector('.counter')?.textContent || '').replace(/\\s+/g, ' ').trim(),
    texts: str,
    stopOn: str.some((x) => /STOP|停止/.test(x)),
    sent: str.some((x) => /words sent|文字送出/.test(x)),
    history: str.some((x) => /History · cancelled|历史 · 已取消/.test(x)),
    retry: str.some((x) => /Retry|重试/.test(x)),
    minFont: sizes.length ? Math.round(Math.min(...sizes) * 1000) / 1000 : null,
  };
})()`;

const views = [
  { name: 'en-desktop', lang: 'en', width: 1440, height: 900 },
  { name: 'zh-desktop', lang: 'zh', width: 1440, height: 900 },
  { name: 'zh-390', lang: 'zh', width: 390, height: 844, mobile: true },
];

const browser = await launch({ width: 1440, height: 900 });
const keepAlive = setInterval(() => {}, 1000);
const failures = [], rows = [];
try {
  for (const view of views) {
    for (const entry of ['direct', 'previous']) {
      const name = `${view.name}-${entry}`;
      const page = await browser.tab({ width: view.width, height: view.height, mobile: !!view.mobile });
      await page.goto(chapter);
      await page.evaluate(`localStorage.setItem('lang', '${view.lang}'); localStorage.setItem('deep', '0')`);
      if (entry === 'direct') await page.goto(`${chapter}?step=8`);
      else { await page.goto(`${chapter}?step=7`); await sleep(1200); await page.press('ArrowRight'); }
      await sleep(500);
      const states = [];
      const t0 = Date.now();
      for (let i = 0; i < 40; i++) { const s = await page.evaluate(probe); s.at = Date.now() - t0; states.push(s); await sleep(200); }
      const phases = new Set(states.map((s) => s.phase));
      const minFont = Math.min(...states.map((s) => s.minFont).filter((v) => typeof v === 'number'));
      if (states.some((s) => s.step !== '7')) failures.push(`${name}: wrong step`);
      if (minFont < 10) failures.push(`${name}: min font ${minFont}`);
      for (const ph of ['1', '2', '3']) if (!phases.has(ph)) failures.push(`${name}: phase ${ph} not observed`);
      if (!states.some((s) => /words sent|文字送出/.test(s.texts.join(' ')))) failures.push(`${name}: stop result missing`);
      if (!states.some((s) => /History · cancelled|历史 · 已取消/.test(s.texts.join(' ')))) failures.push(`${name}: cancel/history result missing`);
      const s0 = states[0];
      const s1 = states.find((s) => s.at > s0.at && s.phase !== s0.phase && s.texts.join('|') !== s0.texts.join('|'));
      if (!s1) failures.push(`${name}: no second mechanism state`);
      // Final phase + counter.
      let fin = null;
      for (let i = 0; i < 60; i++) { const s = await page.evaluate(probe); if (s.phase === s.finalPhase) { fin = s; break; } await sleep(200); }
      if (!fin) failures.push(`${name}: never reached final phase`);
      else { if (fin.phase !== '3' || fin.counter !== '08 / 08') failures.push(`${name}: final phase ${fin.phase} counter "${fin.counter}"`); }
      writeFileSync(`${out}/${name}-final.png`, await page.screenshot());
      await page.evaluate(`(() => { const d = document.querySelector('#deep-panel'); if (!(d && d.open)) document.querySelector('.deep')?.click(); })()`);
      await sleep(400);
      const drawer = await page.evaluate(`(() => { const b = document.querySelector('.deep'); const d = document.querySelector('#deep-panel'); return { expanded: b?.getAttribute('aria-expanded'), open: !!d?.open }; })()`);
      if (drawer.expanded !== 'true' || !drawer.open) failures.push(`${name}: deep drawer not open`);
      writeFileSync(`${out}/${name}-deep.png`, await page.screenshot());
      await page.close();
      rows.push({ name, minFont, phases: [...phases].sort(), final: fin ? `${fin.phase} ${fin.counter}` : null, drawer, pair: s1 ? [ `${s0.at}ms p${s0.phase}`, `${s1.at}ms p${s1.phase}` ] : null });
    }
  }
} finally {
  clearInterval(keepAlive);
  await browser.close();
}
writeFileSync(`${out}/report.json`, JSON.stringify({ failures, rows }, null, 2));
console.log(JSON.stringify({ failures, rows }, null, 2));
process.exit(failures.length ? 1 : 0);
