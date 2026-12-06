// Voxt Ch.21 Step 2 (Voxt-70): the same-team path reads without a panel first;
// the folder panel is a separate OTHER SIGNATURE / EPERM branch.
// 3 language/viewport combos x direct and previous entry, phases 0-5, plus drawer open/close.
import { launch, sleep } from '../../scripts/lib/browser.mjs';
import { writeFileSync, mkdirSync } from 'node:fs';
const base = process.env.BASE || 'http://localhost:4321/learning-sglang';
const out = '.bot/out/voxt70-audit'; mkdirSync(out, { recursive: true });
const combos = [
  { name: 'en-1440', lang: 'en', width: 1440, height: 900, mobile: false, entry: 'direct' },
  { name: 'en-1440-prev', lang: 'en', width: 1440, height: 900, mobile: false, entry: 'previous' },
  { name: 'zh-1440', lang: 'zh', width: 1440, height: 900, mobile: false, entry: 'direct' },
  { name: 'zh-1440-prev', lang: 'zh', width: 1440, height: 900, mobile: false, entry: 'previous' },
  { name: 'zh-390', lang: 'zh', width: 390, height: 844, mobile: true, entry: 'direct' },
  { name: 'zh-390-prev', lang: 'zh', width: 390, height: 844, mobile: true, entry: 'previous' },
];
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
  const cap = document.querySelector('.caption'); const span = cap?.querySelector('span');
  const body = panel?.querySelector('.deep-body');
  return {
    open: !!panel?.open,
    ariaExpanded: btn?.getAttribute('aria-expanded'),
    focusInside: !!panel && panel.contains(document.activeElement),
    drawerOverflow: body ? body.scrollWidth - body.clientWidth : null,
    captionHeight: span?.getBoundingClientRect().height ?? null,
    captionBox: cap?.getBoundingClientRect().height ?? null,
    minFontPx: fontPx.length ? Math.min(...fontPx) : null,
  };
})()`;
const DRAWER_CLOSED = `(() => {
  const panel = document.querySelector('#deep-panel');
  const btn = document.querySelector('button.deep');
  return {
    open: !!panel?.open,
    ariaExpanded: btn?.getAttribute('aria-expanded'),
    focusBack: document.activeElement === btn,
  };
})()`;
const STEP1_BAD = /no permission to the old one|打不开旧的那个/;
const STEP1_GOOD = /same team reads it|同签名能读/;
const re = {
  probe: /read 1 (?:个)?byte|读 1 (?:个)?字节/,
  reads: /without asking|不用问|读得到/,
  noPanel: /no panel|不弹面板/,
  cannotRead: /cannot read|读不到/,
  panel: /preset on|panel preset|停在|open panel|打开面板/,
  consent: /is the consent|pick = consent|就是同意|选择 = 同意/,
  then: /then open read-only|然后只读打开/,
  both: /BOTH|两种/,
  shared: /-wal/,
  question: /what comes over|什么搬过来/,
  mainLabel: /MAIN PATH|主路径/,
  branchLabel: /OTHER SIGNATURE|别的签名/,
};
const waitFor = async (page, expr, timeout = 9000) => {
  const t0 = Date.now();
  for (;;) { if (await page.evaluate(expr)) return; if (Date.now() - t0 > timeout) throw new Error('timeout: ' + expr); await sleep(70); }
};
const browser = await launch({ port: 9812 });
const runs = [];
for (const c of combos) {
  const run = { combo: c.name, failures: [], phases: {} };
  const page = await browser.tab({ width: c.width, height: c.height, mobile: c.mobile });
  try {
    await page.goto(base + '/voxt/ch/bring-the-previous-voxt/?step=1');
    await page.evaluate(`localStorage.setItem('lang', '${c.lang}')`);
    await page.goto(`${base}/voxt/ch/bring-the-previous-voxt/?step=1`);
    await waitFor(page, `document.querySelector('.viz')?.dataset.animationStep === '0'`);
    await waitFor(page, `Number(document.querySelector('.viz')?.dataset.animationPhase) === Number(document.querySelector('.viz')?.dataset.animationFinalPhase)`, 12000);
    const s1 = await page.evaluate(`(() => ({
      texts: [...document.querySelectorAll('.viz svg text')].filter((e) => e.getBoundingClientRect().width).map((e) => e.textContent.trim()),
      caption: document.querySelector('.caption')?.textContent.trim() ?? '',
    }))()`);
    run.step1 = s1;
    const s1all = s1.texts.join('\n');
    const bad1 = s1all.match(STEP1_BAD);
    if (bad1) run.failures.push('Step 1 still claims no permission to the old container: ' + bad1[0]);
    if (!STEP1_GOOD.test(s1all)) run.failures.push('Step 1 missing same-team access line');
    if (!/directly|直接读/.test(s1all)) run.failures.push('Step 1 closing question not synced');
    writeFileSync(`${out}/${c.name}-step1.png`, await page.screenshot());
    if (c.entry === 'previous') {
      let at = false;
      for (let i = 0; i < 20 && !at; i++) {
        await page.press('ArrowRight'); await sleep(250);
        const cur = await page.evaluate(`document.querySelector('.viz')?.dataset.animationStep`);
        if (cur === '1') at = true; else if (cur === '2') { await page.press('ArrowLeft'); await sleep(250); }
      }
      if (!at) throw new Error('previous entry never reached Step 2');
    } else {
      await page.goto(`${base}/voxt/ch/bring-the-previous-voxt/?step=2`);
      await waitFor(page, `document.querySelector('.viz')?.dataset.animationStep === '1'`);
    }
    for (let p = 0; p <= 5; p++) {
      await waitFor(page, `Number(document.querySelector('.viz')?.dataset.animationPhase) === ${p}`, 12000);
      const s = await page.evaluate(`(() => {
        return {
          phase: Number(document.querySelector('.viz')?.dataset.animationPhase),
          finalPhase: Number(document.querySelector('.viz')?.dataset.animationFinalPhase),
          caption: document.querySelector('.caption')?.textContent.trim() ?? '',
          texts: [...document.querySelectorAll('.viz svg text')].filter((e) => e.getBoundingClientRect().width).map((e) => e.textContent.trim()),
        };
      })()`);
      run.phases[p] = s;
      writeFileSync(`${out}/${c.name}-phase${p}.png`, await page.screenshot());
      const all = s.texts.join('\n');
      const has = (k) => re[k].test(all);
      if (s.phase !== p) run.failures.push(`phase ${p} read as ${s.phase}`);
      if (s.finalPhase !== 5) run.failures.push(`finalPhase ${s.finalPhase} not 5`);
      if (!has('mainLabel')) run.failures.push(`phase ${p} missing main label`);
      if (!has('branchLabel')) run.failures.push(`phase ${p} missing branch label`);
      // The main (no-panel) path is drawn first; the panel branch must not appear before phase 4.
      if (p <= 0 && has('probe')) run.failures.push('phase 0 shows the probe too early');
      if (p >= 1 && !has('probe')) run.failures.push(`phase ${p} missing probe`);
      if (p >= 2 && !(has('reads') && has('noPanel'))) run.failures.push(`phase ${p} missing main read/no-panel result`);
      if (p < 2 && has('noPanel')) run.failures.push(`phase ${p} shows no-panel result before phase 2`);
      if (p <= 2 && has('panel')) run.failures.push(`phase ${p} shows the folder panel before phase 3`);
      if (p >= 3 && !has('cannotRead')) run.failures.push(`phase ${p} missing branch cannot-read`);
      if (p <= 3 && has('panel')) run.failures.push(`phase ${p} shows the folder panel before phase 4`);
      if (p >= 4 && !(has('panel') && has('consent') && has('then') && has('both') && has('shared'))) run.failures.push(`phase ${p} missing panel/consent/shared lines`);
      if (p < 4 && has('both')) run.failures.push(`phase ${p} shows the shared read-only card too early`);
      if (p >= 5 && !has('question')) run.failures.push('phase 5 missing closing question');
      if (p < 5 && has('question')) run.failures.push(`phase ${p} shows the closing question too early`);
    }
    const cap = run.phases[0].caption;
    if (c.lang === 'zh') {
      if (!/同签名/.test(cap) || !/别的版本/.test(cap) || !/只读/.test(cap)) run.failures.push('zh caption not conditional: ' + cap);
      if (/选一次文件夹就是/.test(cap)) run.failures.push('zh caption still calls the pick mandatory: ' + cap);
    } else {
      if (!/same-team/.test(cap) || !/Any other/.test(cap) || !/read-only/.test(cap)) run.failures.push('en caption not conditional: ' + cap);
      if (/One folder pick is/.test(cap)) run.failures.push('en caption still calls the pick mandatory: ' + cap);
    }
    // Drawer presentation: open, focus enters the dialog, no horizontal overflow, caption intact, stage text floor, Escape returns focus.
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
    if (drawerOpen.captionHeight === null || drawerOpen.captionBox === null || drawerOpen.captionHeight > drawerOpen.captionBox + 1) run.failures.push('caption clipped while drawer open');
    if (drawerOpen.minFontPx === null || drawerOpen.minFontPx < 10) run.failures.push(`drawer-open stage font ${drawerOpen.minFontPx}`);
    if (drawerClosed.open || drawerClosed.ariaExpanded !== 'false') run.failures.push('drawer did not close');
    if (!drawerClosed.focusBack) run.failures.push('focus did not return to Deep dive button');
    run.minFontPx = drawerOpen.minFontPx;
  } catch (e) { run.failures.push('exception: ' + e.message); }
  await page.close();
  runs.push(run);
  const pick = (k) => { const t = run.phases[k]?.texts.join(' | ') ?? ''; return t.length > 160 ? t.slice(0, 160) + '…' : t; };
  console.log(`${c.name}: ${run.failures.length ? 'FAIL ' + run.failures.join('; ') : 'ok'}${run.minFontPx ? ` · min font ${run.minFontPx.toFixed(3)} CSS px` : ''}`);
  console.log(`   p2: ${pick(2)}`);
  console.log(`   p4: ${pick(4)}`);
}
await browser.close();
writeFileSync(`${out}/report.json`, JSON.stringify({ generated: new Date().toISOString(), runs, failures: runs.flatMap((r) => r.failures.map((f) => `${r.combo}: ${f}`)) }, null, 2));
const total = runs.flatMap((r) => r.failures);
const fonts = runs.map((r) => r.minFontPx).filter((n) => typeof n === 'number');
console.log(`\n${runs.length} runs, ${runs.length * 6} phase states, ${runs.length * 2} drawer states (${runs.length} open + ${runs.length} close), ${total.length} failure(s) · min font ${fonts.length ? Math.min(...fonts).toFixed(3) : 'n/a'} CSS px · ALL ${total.length ? 'FAIL' : 'PASS'}`);
process.exit(total.length ? 1 : 0);
