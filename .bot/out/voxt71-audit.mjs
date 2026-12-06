// Voxt Ch.24 Step 3 (Voxt-71): the chat lane counts only microphone time:
// 30 s on, 45 s off held at 30 s, on again to 120 s, then 2 min off resets to 0 s.
// Zoom/Teams stay as comparisons. 6 entries x direct/previous, phases 0-6, plus drawer.
import { launch, sleep } from '../../scripts/lib/browser.mjs';
import { writeFileSync, mkdirSync } from 'node:fs';
const base = process.env.BASE || 'http://localhost:4321/learning-sglang';
const out = '.bot/out/voxt71-audit'; mkdirSync(out, { recursive: true });
const combos = [
  { name: 'en-1440', lang: 'en', width: 1440, height: 900, mobile: false, entry: 'direct' },
  { name: 'en-1440-prev', lang: 'en', width: 1440, height: 900, mobile: false, entry: 'previous' },
  { name: 'zh-1440', lang: 'zh', width: 1440, height: 900, mobile: false, entry: 'direct' },
  { name: 'zh-1440-prev', lang: 'zh', width: 1440, height: 900, mobile: false, entry: 'previous' },
  { name: 'zh-390', lang: 'zh', width: 390, height: 844, mobile: true, entry: 'direct' },
  { name: 'zh-390-prev', lang: 'zh', width: 390, height: 844, mobile: true, entry: 'previous' },
];
const EXPECT_COUNTS = [
  { zoom: '0 s', teams: '0 s', chat: '0 s' },
  { zoom: '0 s', teams: '0.4 s', chat: '0 s' },
  { zoom: '0 s', teams: '1 s', chat: '0 s' },
  { zoom: '0 s', teams: '1 s', chat: '30 s' },
  { zoom: '0 s', teams: '1 s', chat: '30 s' },
  { zoom: '0 s', teams: '1 s', chat: '120 s' },
  { zoom: '0 s', teams: '1 s', chat: '0 s' },
];
const SUB = [
  null, null, null,
  /on the mic · counting|用麦克风 · 累计/,
  /off 45 s · held at 30 s|停 45 秒 · 保持 30 秒/,
  /on again → 120 s|再开 → 120 秒/,
  /reset 0 s|清零/,
];
const DEFAULT_SUB = /2 min on the mic|麦克风用满 2 分钟/;
const DRAWER_OPEN = `(() => {
  const panel = document.querySelector('#deep-panel');
  const btn = document.querySelector('button.deep');
  const visible = (el) => {
    const r = el.getBoundingClientRect();
    if (!r.width || !r.height) return false;
    for (let n = el; n instanceof SVGElement; n = n.parentElement) {
      const s = getComputedStyle(n);
      if (s.display === 'none' || s.visibility === 'hidden' || Number(s.opacity) === 0) return false;
    }
    return true;
  };
  const fontPx = [...document.querySelectorAll('.viz svg text')].filter(visible).map((e) => {
    const s = getComputedStyle(e); const m = e.getScreenCTM();
    return parseFloat(s.fontSize) * Math.hypot(m.b, m.d);
  });
  const body = panel?.querySelector('.deep-body');
  return {
    open: !!panel?.open,
    ariaExpanded: btn?.getAttribute('aria-expanded'),
    focusInside: !!panel && panel.contains(document.activeElement),
    drawerOverflow: body ? body.scrollWidth - body.clientWidth : null,
    minFontPx: fontPx.length ? Math.min(...fontPx) : null,
  };
})()`;
const DRAWER_CLOSED = `(() => {
  const panel = document.querySelector('#deep-panel');
  const btn = document.querySelector('button.deep');
  return { open: !!panel?.open, ariaExpanded: btn?.getAttribute('aria-expanded'), focusBack: document.activeElement === btn };
})()`;
const waitFor = async (page, expr, timeout = 9000) => {
  const t0 = Date.now();
  for (;;) { if (await page.evaluate(expr)) return; if (Date.now() - t0 > timeout) throw new Error('timeout: ' + expr); await sleep(70); }
};
const browser = await launch({ port: 9813 });
const runs = [];
for (const c of combos) {
  const run = { combo: c.name, failures: [], phases: {} };
  const page = await browser.tab({ width: c.width, height: c.height, mobile: c.mobile });
  try {
    await page.goto(base + '/voxt/ch/meeting-detection/?step=1');
    await page.evaluate(`localStorage.setItem('lang', '${c.lang}')`);
    if (c.entry === 'previous') {
      await page.goto(`${base}/voxt/ch/meeting-detection/?step=2`);
      await waitFor(page, `document.querySelector('.viz')?.dataset.animationStep === '1'`);
      let at = false;
      for (let i = 0; i < 12 && !at; i++) {
        await page.press('ArrowRight'); await sleep(250);
        const cur = await page.evaluate(`document.querySelector('.viz')?.dataset.animationStep`);
        if (cur === '2') at = true; else if (cur === '3') { await page.press('ArrowLeft'); await sleep(250); }
      }
      if (!at) throw new Error('previous entry never reached Step 3');
    } else {
      await page.goto(`${base}/voxt/ch/meeting-detection/?step=3`);
    }
    await waitFor(page, `document.querySelector('.viz')?.dataset.animationStep === '2'`);
    for (let p = 0; p <= 6; p++) {
      await waitFor(page, `Number(document.querySelector('.viz')?.dataset.animationPhase) === ${p}`, 12000);
      const s = await page.evaluate(`(() => ({
        phase: Number(document.querySelector('.viz')?.dataset.animationPhase),
        finalPhase: Number(document.querySelector('.viz')?.dataset.animationFinalPhase),
        counts: [...document.querySelectorAll('.viz svg text.mono')].map((e) => e.textContent.trim()),
        texts: [...document.querySelectorAll('.viz svg text')].filter((e) => e.getBoundingClientRect().width).map((e) => e.textContent.trim()),
        caption: document.querySelector('.caption')?.textContent.trim() ?? '',
      }))()`);
      run.phases[p] = s;
      writeFileSync(`${out}/${c.name}-phase${p}.png`, await page.screenshot());
      const all = s.texts.join('\n');
      if (s.phase !== p) run.failures.push(`phase ${p} read as ${s.phase}`);
      if (s.finalPhase !== 6) run.failures.push(`finalPhase ${s.finalPhase} not 6`);
      const e = EXPECT_COUNTS[p];
      if (s.counts.length !== 3) run.failures.push(`phase ${p} expected 3 lane counts, got ${s.counts.length}: ${JSON.stringify(s.counts)}`);
      else {
        if (s.counts[0] !== e.zoom) run.failures.push(`phase ${p} Zoom ${s.counts[0]} != ${e.zoom}`);
        if (s.counts[1] !== e.teams) run.failures.push(`phase ${p} Teams ${s.counts[1]} != ${e.teams}`);
        if (s.counts[2] !== e.chat) run.failures.push(`phase ${p} chat ${s.counts[2]} != ${e.chat}`);
      }
      if (p >= 3) { if (!SUB[p].test(all)) run.failures.push(`phase ${p} missing chat note ${SUB[p]}`); }
      else if (!DEFAULT_SUB.test(all)) run.failures.push(`phase ${p} missing default chat subtitle`);
    }
    const cap = run.phases[0].caption;
    if (c.lang === 'zh') {
      if (!/只累计麦克风时间/.test(cap) || !/清零/.test(cap)) run.failures.push('zh caption missing only-mic/reset: ' + cap);
    } else {
      if (!/only microphone time/.test(cap) || !/forget after two minutes off/.test(cap)) run.failures.push('en caption missing only-mic/reset: ' + cap);
    }
    await page.evaluate(`(() => { const b = document.querySelector('button.deep'); b.focus(); b.click(); })()`);
    await waitFor(page, `document.querySelector('#deep-panel')?.open && document.querySelector('button.deep')?.getAttribute('aria-expanded') === 'true'`, 4000);
    const drawerOpen = await page.evaluate(DRAWER_OPEN);
    await page.press('Escape');
    await waitFor(page, `!document.querySelector('#deep-panel')?.open && document.querySelector('button.deep')?.getAttribute('aria-expanded') === 'false'`, 4000);
    const drawerClosed = await page.evaluate(DRAWER_CLOSED);
    run.drawer = { open: drawerOpen, closed: drawerClosed };
    if (!drawerOpen.open || drawerOpen.ariaExpanded !== 'true') run.failures.push('drawer did not open');
    if (!drawerOpen.focusInside) run.failures.push('drawer focus did not enter the panel');
    if (drawerOpen.drawerOverflow === null || drawerOpen.drawerOverflow > 1) run.failures.push(`drawer horizontal overflow ${drawerOpen.drawerOverflow}`);
    if (drawerOpen.minFontPx === null || drawerOpen.minFontPx < 10) run.failures.push(`drawer-open stage font ${drawerOpen.minFontPx}`);
    if (drawerClosed.open || drawerClosed.ariaExpanded !== 'false') run.failures.push('drawer did not close');
    if (!drawerClosed.focusBack) run.failures.push('focus did not return to Deep dive button');
    run.minFontPx = drawerOpen.minFontPx;
  } catch (e) { run.failures.push('exception: ' + e.message); }
  await page.close();
  runs.push(run);
  console.log(`${c.name}: ${run.failures.length ? 'FAIL ' + run.failures.join('; ') : 'ok'}${run.minFontPx ? ` · min font ${run.minFontPx.toFixed(3)} CSS px` : ''} · chat ${[0,1,2,3,4,5,6].map((p) => run.phases[p]?.counts?.[2]).join(' → ')}`);
}
await browser.close();
writeFileSync(`${out}/report.json`, JSON.stringify({ generated: new Date().toISOString(), runs, failures: runs.flatMap((r) => r.failures.map((f) => `${r.combo}: ${f}`)) }, null, 2));
const total = runs.flatMap((r) => r.failures);
const fonts = runs.map((r) => r.minFontPx).filter((n) => typeof n === 'number');
console.log(`\n${runs.length} runs, ${runs.length * 7} phase states, ${runs.length * 2} drawer states, ${total.length} failure(s) · min font ${fonts.length ? Math.min(...fonts).toFixed(3) : 'n/a'} CSS px · ALL ${total.length ? 'FAIL' : 'PASS'}`);
process.exit(total.length ? 1 : 0);
