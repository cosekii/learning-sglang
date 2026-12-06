// Two-state (plus phase 4-8) mechanism matrix for Voxt Ch.17 Step 2 (Voxt-68).
// 3 language/viewport combos × 2 entries (direct ?step=2, previous step→Next) = 6 runs.
// Each run records phases 4,5,6,7,8 and checks the now/done/next sequence by data-state
// and the actual amber accent colours, plus the SVG aria-label, with a negative control.
import { launch, sleep } from '../../scripts/lib/browser.mjs';
import { writeFileSync, mkdirSync } from 'node:fs';

const base = process.env.BASE || 'http://localhost:4321/learning-sglang';
const outDir = '.bot/out/voxt68-matrix';
mkdirSync(outDir, { recursive: true });

const combos = [
  { name: 'en-desktop', lang: 'en', width: 1440, height: 900, mobile: false },
  { name: 'zh-desktop', lang: 'zh', width: 1440, height: 900, mobile: false },
  { name: 'zh-390', lang: 'zh', width: 390, height: 844, mobile: true },
];
const entries = ['direct', 'previous'];

const EXPECT = {
  4: ['now', 'next', 'next', 'next'],
  5: ['done', 'now', 'next', 'next'],
  6: ['done', 'done', 'now', 'next'],
  7: ['done', 'done', 'done', 'now'],
  8: ['done', 'done', 'done', 'done'],
};
const COLOR = {
  done: { fill: 'rgb(253, 231, 194)', stroke: 'rgb(217, 119, 6)' }, // --gen-soft / --gen (amber)
  now: { fill: 'rgb(227, 234, 255)', stroke: 'rgb(47, 91, 234)' }, // --accent-soft / --accent
  next: { fill: 'rgb(227, 234, 255)', stroke: 'rgb(122, 119, 111)' }, // --accent-soft / --muted
};

// A beat set passes only when every beat has the expected state AND its fill/stroke.
const beatFailures = (phase, beats) => {
  const errs = [];
  if (beats.length !== 4) return [`phase ${phase}: ${beats.length} beats`];
  const exp = EXPECT[phase];
  beats.forEach((b, i) => {
    if (!b.visible) errs.push(`phase ${phase} beat ${i} not visible`);
    if (b.state !== exp[i]) errs.push(`phase ${phase} beat ${i} state ${b.state} != ${exp[i]}`);
    const c = COLOR[exp[i]];
    if (b.fill !== c.fill) errs.push(`phase ${phase} beat ${i} fill ${b.fill} != ${c.fill}`);
    if (b.stroke !== c.stroke) errs.push(`phase ${phase} beat ${i} stroke ${b.stroke} != ${c.stroke}`);
  });
  return errs;
};

const COLLECT = `(() => {
  const visible = (el) => {
    if (!el) return false;
    const r = el.getBoundingClientRect();
    if (!r.width || !r.height) return false;
    const s = getComputedStyle(el);
    return s.display !== 'none' && s.visibility !== 'hidden' && Number(s.opacity) !== 0;
  };
  const one = (sel) => {
    const e = document.querySelector(sel);
    return e ? { text: e.textContent.trim(), visible: visible(e) } : null;
  };
  const beats = [0,1,2,3].map((i) => {
    const e = document.querySelector('[data-rt="beat-' + i + '"]');
    if (!e) return { i, visible: false };
    const s = getComputedStyle(e);
    return { i, visible: visible(e), state: e.dataset.state ?? null, fill: s.fill, stroke: s.stroke, strokeWidth: s.strokeWidth };
  });
  const fig = document.querySelector('.viz');
  return {
    step: Number(fig?.dataset.animationStep),
    phase: Number(fig?.dataset.animationPhase),
    finalPhase: Number(fig?.dataset.animationFinalPhase),
    ariaLabel: document.querySelector('.viz svg[role="img"]')?.getAttribute('aria-label') ?? null,
    caption: document.querySelector('.caption span')?.textContent.trim() ?? null,
    caseAUse: one('[data-rt="caseA-use"]'),
    caseAClip: one('[data-rt="caseA-clip"]'),
    caseBSelection: one('[data-rt="caseB-selection"]'),
    caseBAllow: one('[data-rt="caseB-allow"]'),
    caseBNone: one('[data-rt="caseB-none"]'),
    copyCard: one('[data-rt="copy-card"]'),
    clipboardLine: one('[data-rt="clipboard-line"]'),
    beats,
    visibleTexts: [...document.querySelectorAll('.viz svg text')].filter(visible).map((e) => e.textContent.trim()),
  };
})()`;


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
    active: document.activeElement?.className || document.activeElement?.tagName,
    drawerOverflow: body ? body.scrollWidth - body.clientWidth : null,
    drawerWidth: panel?.getBoundingClientRect().width ?? null,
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
    active: document.activeElement?.className || document.activeElement?.tagName,
  };
})()`;

const waitFor = async (page, expr, timeout = 9000) => {
  const t0 = Date.now();
  for (;;) {
    const v = await page.evaluate(expr);
    if (v) return v;
    if (Date.now() - t0 > timeout) throw new Error('timeout: ' + expr);
    await sleep(70);
  }
};

const slim = (s) => ({
  phase: s.phase,
  beats: s.beats,
  caseAUse: s.caseAUse?.visible,
  caseBNone: s.caseBNone?.visible,
  copyCard: s.copyCard?.visible,
  clipboardLine: s.clipboardLine?.text ?? null,
});

const browser = await launch({ port: 9801 });
const report = [];
for (const combo of combos) {
  for (const entry of entries) {
    const run = { combo: combo.name, lang: combo.lang, entry, failures: [], states: {} };
    const page = await browser.tab({ width: combo.width, height: combo.height, mobile: combo.mobile });
    const fail = (m) => run.failures.push(m);
    try {
      // Step 1 first, in the requested language: capture its aria-label for the step-follow check.
      await page.goto(base + '/voxt/ch/rewrite-and-translate/?step=1');
      await page.evaluate(`localStorage.setItem('lang', '${combo.lang}')`);
      await page.goto(`${base}/voxt/ch/rewrite-and-translate/?step=1`);
      await waitFor(page, `document.querySelector('.viz')?.dataset.animationStep === '0'`);
      const ariaStep1 = await page.evaluate(`document.querySelector('.viz svg[role="img"]')?.getAttribute('aria-label') ?? null`);
      if (!ariaStep1) fail('step 1 aria-label empty');

      if (entry === 'direct') {
        await page.goto(`${base}/voxt/ch/rewrite-and-translate/?step=2`);
        await waitFor(page, `document.querySelector('.viz')?.dataset.animationStep === '1'`);
      } else {
        // Hydration has happened (step 1 counter is set); press Next, retry if a key lands before listeners attach.
        let atTwo = false;
        for (let i = 0; i < 20 && !atTwo; i++) {
          await page.press('ArrowRight');
          await sleep(250);
          const cur = await page.evaluate(`document.querySelector('.viz')?.dataset.animationStep`);
          if (cur === '1') atTwo = true;
          else if (cur === '2') { await page.press('ArrowLeft'); await sleep(250); }
        }
        if (!atTwo) throw new Error('previous entry never reached Step 2');
      }

      await waitFor(page, `Number(document.querySelector('.viz')?.dataset.animationPhase) >= 2`);
      const early = await page.evaluate(COLLECT);
      run.states.early = early;
      writeFileSync(`${outDir}/${combo.name}-${entry}-early.png`, await page.screenshot());

      // Record every beat phase 4-8 and check the now/done/next sequence and amber colours.
      run.states.phases = {};
      for (let p = 4; p <= 8; p++) {
        await waitFor(page, `Number(document.querySelector('.viz')?.dataset.animationPhase) === ${p}`, 12000);
        const s = await page.evaluate(COLLECT);
        if (s.phase !== p) fail(`phase ${p} captured as ${s.phase}`);
        run.states.phases[p] = slim(s);
        writeFileSync(`${outDir}/${combo.name}-${entry}-phase${p}.png`, await page.screenshot());
        for (const e of beatFailures(p, s.beats)) fail(e);
        if (p === 8) {
          run.states.final = s;
          writeFileSync(`${outDir}/${combo.name}-${entry}-final.png`, await page.screenshot());
        }
      }

      // Negative controls: an all-pending set at phase 8 and an all-done set at phase 4 must both be rejected.
      const all = (state, visible = true) => [0,1,2,3].map((i) => ({ i, visible, state, ...COLOR[state] }));
      run.negativeControls = {
        allPendingAt8Rejected: beatFailures(8, all('next')).length > 0,
        allDoneAt4Rejected: beatFailures(4, all('done')).length > 0,
        allPendingAt8Errors: beatFailures(8, all('next')).length,
        allDoneAt4Errors: beatFailures(4, all('done')).length,
      };
      if (!run.negativeControls.allPendingAt8Rejected) fail('negative control not rejected: all pending at phase 8');
      if (!run.negativeControls.allDoneAt4Rejected) fail('negative control not rejected: all done at phase 4');

      const final = run.states.final;
      if (early.step !== 1 || final.step !== 1) fail(`step ${early.step + 1}/${final.step + 1} not 2`);
      if (final.finalPhase !== 8) fail(`finalPhase ${final.finalPhase} not 8`);
      if (!(early.phase >= 2 && early.phase < 4)) fail(`early phase ${early.phase} not 2-3`);
      for (const [label, state] of [['early', early], ['final', final]]) {
        for (const k of ['caseAUse', 'caseAClip', 'caseBSelection', 'caseBAllow', 'caseBNone']) {
          if (!state[k]?.visible) fail(`${label} ${k} not visible`);
        }
      }
      if (!early.caseBNone?.text.includes('none')) fail('early caseB-none text lacks none');
      if (early.copyCard?.visible) fail('early copy card visible');
      if (early.clipboardLine?.visible) fail('early clipboard line visible');
      if (!final.copyCard?.visible) fail('final copy card not visible');
      if (!final.clipboardLine?.visible) fail('final clipboard line not visible');
      if (!final.clipboardLine?.text.includes('✓')) fail('final clipboard line not restored with check');

      // Accessible name: non-empty, follows this step, differs from Step 1, same in both states.
      const a = final.ariaLabel ?? '';
      if (!a) fail('aria-label empty');
      else if (combo.lang === 'en' && !(/Two independent examples/.test(a) && /command-C/.test(a) && /empty or unusable Accessibility read/.test(a))) fail('en aria-label does not describe Step 2');
      else if (combo.lang === 'zh' && !(/两个独立的例子/.test(a) && /⌘C/.test(a) && /不能用/.test(a))) fail('zh aria-label does not describe Step 2');
      if (ariaStep1 && a === ariaStep1) fail('aria-label did not change from Step 1');
      if (early.ariaLabel !== final.ariaLabel) fail('aria-label changed between states');
      run.aria = { step1: ariaStep1, step2: final.ariaLabel };

      // Drawer presentation: open, focus enters the dialog, no horizontal overflow, stage text floor, Escape returns focus.
      await page.evaluate(`(() => { const b = document.querySelector('button.deep'); b.focus(); b.click(); })()`);
      await waitFor(page, `document.querySelector('#deep-panel')?.open && document.querySelector('button.deep')?.getAttribute('aria-expanded') === 'true'`, 4000);
      const drawerOpen = await page.evaluate(DRAWER_OPEN);
      await page.press('Escape');
      await waitFor(page, `!document.querySelector('#deep-panel')?.open && document.querySelector('button.deep')?.getAttribute('aria-expanded') === 'false'`, 4000);
      const drawerClosed = await page.evaluate(DRAWER_CLOSED);
      run.drawer = { open: drawerOpen, closed: drawerClosed };
      if (!drawerOpen.open || drawerOpen.ariaExpanded !== 'true') fail('drawer did not open');
      if (!drawerOpen.focusInside) fail('drawer focus did not enter the panel');
      if (drawerOpen.drawerOverflow === null || drawerOpen.drawerOverflow > 1) fail(`drawer horizontal overflow ${drawerOpen.drawerOverflow}`);
      if (drawerOpen.captionHeight === null || drawerOpen.captionBox === null || drawerOpen.captionHeight > drawerOpen.captionBox + 1) fail('caption clipped while drawer open');
      if (drawerOpen.minFontPx === null || drawerOpen.minFontPx < 10) fail(`drawer-open stage font ${drawerOpen.minFontPx}`);
      if (drawerClosed.open || drawerClosed.ariaExpanded !== 'false') fail('drawer did not close');
      if (!drawerClosed.focusBack) fail('focus did not return to Deep dive button');

      run.mechanism = {
        copyCard: `${early.copyCard?.visible ? 'visible' : 'absent'} → ${final.copyCard?.visible ? 'visible' : 'absent'}`,
        beats: '4..8 => ' + [4,5,6,7,8].map((p) => run.states.phases[p].beats.map((b) => b.state).join(',')).join(' | '),
        clipboardLine: `${early.clipboardLine?.text ?? 'absent'} → ${final.clipboardLine?.text ?? 'absent'}`,
        visibleTexts: `${early.visibleTexts?.length} → ${final.visibleTexts?.length}`,
      };
    } catch (e) {
      run.failures.push('exception: ' + e.message);
    }
    await page.close();
    report.push(run);
    console.log(`${combo.name} ${entry}: ${run.failures.length ? 'FAIL ' + run.failures.join('; ') : 'ok'} · ${run.mechanism ? JSON.stringify(run.mechanism) : ''}`);
  }
}
await browser.close();
writeFileSync(`${outDir}/report.json`, JSON.stringify({ generated: new Date().toISOString(), runs: report, failures: report.flatMap((r) => r.failures.map((f) => `${r.combo}/${r.entry}: ${f}`)) }, null, 2));
const total = report.flatMap((r) => r.failures);
console.log(`\n${report.length} runs, ${report.length * 5} recorded beat phases, ${total.length} failure(s) · ALL ${total.length ? 'FAIL' : 'PASS'}`);
process.exit(total.length ? 1 : 0);
