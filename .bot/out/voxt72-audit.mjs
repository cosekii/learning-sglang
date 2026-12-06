// Voxt Ch.16 Step 4 (Voxt-72): the manual checklist is documented, not run here.
// Four cards carry "IN THE MANUAL"; the stage says "documented · not run here" and never ticks.
// 6 entries x direct/previous, phases 0-4, plus drawer.
import { launch, sleep } from '../../scripts/lib/browser.mjs';
import { writeFileSync, mkdirSync } from 'node:fs';
const base = process.env.BASE || 'http://localhost:4321/learning-sglang';
const out = '.bot/out/voxt72-audit'; mkdirSync(out, { recursive: true });
const combos = [
  { name: 'en-1440', lang: 'en', width: 1440, height: 900, mobile: false, entry: 'direct' },
  { name: 'en-1440-prev', lang: 'en', width: 1440, height: 900, mobile: false, entry: 'previous' },
  { name: 'zh-1440', lang: 'zh', width: 1440, height: 900, mobile: false, entry: 'direct' },
  { name: 'zh-1440-prev', lang: 'zh', width: 1440, height: 900, mobile: false, entry: 'previous' },
  { name: 'zh-390', lang: 'zh', width: 390, height: 844, mobile: true, entry: 'direct' },
  { name: 'zh-390-prev', lang: 'zh', width: 390, height: 844, mobile: true, entry: 'previous' },
];
const NAMES = {
  en: ['REAL MICROPHONE', 'PERMISSION DIALOGS', 'THE KEY LISTENER', 'READING OTHER APPS'],
  zh: ['真麦克风', '权限弹窗', '按键监听', '读别的 app'],
};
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
const browser = await launch({ port: 9814 });
const runs = [];
for (const c of combos) {
  const run = { combo: c.name, failures: [], phases: {} };
  const page = await browser.tab({ width: c.width, height: c.height, mobile: c.mobile });
  try {
    await page.goto(base + '/voxt/ch/logs-tests-and-evaluation/?step=1');
    await page.evaluate(`localStorage.setItem('lang', '${c.lang}')`);
    if (c.entry === 'previous') {
      await page.goto(`${base}/voxt/ch/logs-tests-and-evaluation/?step=3`);
      await waitFor(page, `document.querySelector('.viz')?.dataset.animationStep === '2'`);
      let at = false;
      for (let i = 0; i < 12 && !at; i++) {
        await page.press('ArrowRight'); await sleep(250);
        const cur = await page.evaluate(`document.querySelector('.viz')?.dataset.animationStep`);
        if (cur === '3') at = true; else if (cur === '4') { await page.press('ArrowLeft'); await sleep(250); }
      }
      if (!at) throw new Error('previous entry never reached Step 4');
    } else {
      await page.goto(`${base}/voxt/ch/logs-tests-and-evaluation/?step=4`);
    }
    await waitFor(page, `document.querySelector('.viz')?.dataset.animationStep === '3'`);
    for (let p = 0; p <= 4; p++) {
      await waitFor(page, `Number(document.querySelector('.viz')?.dataset.animationPhase) === ${p}`, 12000);
      const s = await page.evaluate(`(() => ({
        phase: Number(document.querySelector('.viz')?.dataset.animationPhase),
        finalPhase: Number(document.querySelector('.viz')?.dataset.animationFinalPhase),
        texts: [...document.querySelectorAll('.viz svg text')].filter((e) => e.getBoundingClientRect().width).map((e) => e.textContent.trim()),
        caption: document.querySelector('.caption')?.textContent.trim() ?? '',
      }))()`);
      run.phases[p] = s;
      writeFileSync(`${out}/${c.name}-phase${p}.png`, await page.screenshot());
      const all = s.texts.join('\n');
      if (s.phase !== p) run.failures.push(`phase ${p} read as ${s.phase}`);
      if (s.finalPhase !== 4) run.failures.push(`finalPhase ${s.finalPhase} not 4`);
      if (s.texts.some((t) => t === '✓' || t === '□')) run.failures.push(`phase ${p} still shows a tick/box: ${JSON.stringify(s.texts.filter((t) => t === '✓' || t === '□'))}`);
      if (p >= 1) {
        const pills = s.texts.filter((t) => /IN THE MANUAL|写进手册/.test(t)).length;
        if (pills !== 4) run.failures.push(`phase ${p} expected 4 IN THE MANUAL pills, got ${pills}`);
        for (const n of NAMES[c.lang]) if (!all.includes(n)) run.failures.push(`phase ${p} missing ${n}`);
      } else if (/IN THE MANUAL|写进手册/.test(all)) run.failures.push('phase 0 shows cards too early');
      const docRe = c.lang === 'zh' ? /写进文档 · 这里没跑/ : /documented · not run here/;
      if (p >= 2 && !docRe.test(all)) run.failures.push(`phase ${p} missing documented-not-run line`);
      if (p < 2 && docRe.test(all)) run.failures.push(`phase ${p} shows not-run line too early`);
      if (p >= 3 && !(/fake helper|假 helper/.test(all))) run.failures.push(`phase ${p} missing fake-helper line`);
      if (p >= 4 && !/mac-e2e/.test(all)) run.failures.push(`phase ${p} missing scripts line`);
    }
    const cap = run.phases[0].caption;
    if (c.lang === 'zh') {
      if (!/没有跑/.test(cap)) run.failures.push('zh caption does not say not run: ' + cap);
    } else {
      if (!/did not run/.test(cap)) run.failures.push('en caption does not say did not run: ' + cap);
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
  console.log(`${c.name}: ${run.failures.length ? 'FAIL ' + run.failures.join('; ') : 'ok'}${run.minFontPx ? ` · min font ${run.minFontPx.toFixed(3)} CSS px` : ''}`);
}
await browser.close();
writeFileSync(`${out}/report.json`, JSON.stringify({ generated: new Date().toISOString(), runs, failures: runs.flatMap((r) => r.failures.map((f) => `${r.combo}: ${f}`)) }, null, 2));
const total = runs.flatMap((r) => r.failures);
const fonts = runs.map((r) => r.minFontPx).filter((n) => typeof n === 'number');
console.log(`\n${runs.length} runs, ${runs.length * 5} phase states, ${runs.length * 2} drawer states, ${total.length} failure(s) · min font ${fonts.length ? Math.min(...fonts).toFixed(3) : 'n/a'} CSS px · ALL ${total.length ? 'FAIL' : 'PASS'}`);
process.exit(total.length ? 1 : 0);
