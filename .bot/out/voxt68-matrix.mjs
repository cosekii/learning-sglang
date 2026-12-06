// Two-state mechanism matrix for Voxt Ch.17 Step 2 (Voxt-68).
// 3 language/viewport combos × 2 entries (direct ?step=2, previous step→Next) = 6 runs.
// Each run reads an early phase (>=2) and the final phase (8) and records object-level changes.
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

const COLLECT = `(() => {
  const visible = (el) => {
    if (!el) return false;
    const r = el.getBoundingClientRect();
    if (!r.width || !r.height) return false;
    const s = getComputedStyle(el);
    return s.display !== 'none' && s.visibility !== 'hidden' && Number(s.opacity) !== 0;
  };
  const el = (sel) => document.querySelector(sel);
  const one = (sel) => {
    const e = el(sel);
    return e ? { text: e.textContent.trim(), visible: visible(e) } : null;
  };
  const beats = [0,1,2,3].map((i) => {
    const e = el('[data-rt="beat-' + i + '"]');
    if (!e) return { i, visible: false };
    const s = getComputedStyle(e);
    return { i, visible: visible(e), fill: s.fill, stroke: s.stroke, strokeWidth: s.strokeWidth };
  });
  const fig = el('.viz');
  return {
    step: Number(fig?.dataset.animationStep),
    phase: Number(fig?.dataset.animationPhase),
    finalPhase: Number(fig?.dataset.animationFinalPhase),
    caption: el('.caption span')?.textContent.trim() ?? null,
    caseAUse: one('[data-rt="caseA-use"]'),
    caseAClip: one('[data-rt="caseA-clip"]'),
    caseBSelection: one('[data-rt="caseB-selection"]'),
    caseBAllow: one('[data-rt="caseB-allow"]'),
    copyCard: one('[data-rt="copy-card"]'),
    clipboardLine: one('[data-rt="clipboard-line"]'),
    beats,
    visibleTexts: [...document.querySelectorAll('.viz svg text')].filter(visible).map((e) => e.textContent.trim()),
  };
})()`;

const waitFor = async (page, expr, timeout = 8000) => {
  const t0 = Date.now();
  for (;;) {
    const v = await page.evaluate(expr);
    if (v) return v;
    if (Date.now() - t0 > timeout) throw new Error('timeout: ' + expr);
    await sleep(80);
  }
};

const browser = await launch({ port: 9800 });
const report = [];
for (const combo of combos) {
  for (const entry of entries) {
    const run = { combo: combo.name, lang: combo.lang, entry, failures: [], states: {} };
    const page = await browser.tab({ width: combo.width, height: combo.height, mobile: combo.mobile });
    try {
      await page.goto(base + '/voxt/ch/rewrite-and-translate/?step=1');
      await page.evaluate(`localStorage.setItem('lang', '${combo.lang}')`);
      const target = entry === 'direct' ? 2 : 1;
      await page.goto(`${base}/voxt/ch/rewrite-and-translate/?step=${target}`);
      await waitFor(page, `document.querySelector('.viz')?.dataset.animationStep === '${target - 1}'`);
      if (entry === 'previous') {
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
      await waitFor(page, `Number(document.querySelector('.viz')?.dataset.animationPhase) >= 8`, 12000);
      const final = await page.evaluate(COLLECT);
      run.states.final = final;
      writeFileSync(`${outDir}/${combo.name}-${entry}-final.png`, await page.screenshot());

      const fail = (m) => run.failures.push(m);
      if (early.step + 1 !== 2 || final.step + 1 !== 2) fail(`step ${early.step + 1}/${final.step + 1} not 2`);
      if (final.finalPhase !== 8) fail(`finalPhase ${final.finalPhase} not 8`);
      if (!(early.phase >= 2 && early.phase < 4)) fail(`early phase ${early.phase} not 2-3`);
      for (const [label, state] of [['early', early], ['final', final]]) {
        for (const k of ['caseAUse', 'caseAClip', 'caseBSelection', 'caseBAllow']) {
          if (!state[k]?.visible) fail(`${label} ${k} not visible`);
        }
      }
      if (early.copyCard?.visible) fail('early copy card visible');
      if (early.clipboardLine?.visible) fail('early clipboard line visible');
      if (!final.copyCard?.visible) fail('final copy card not visible');
      if (!final.clipboardLine?.visible) fail('final clipboard line not visible');
      const visBeats = final.beats.filter((b) => b.visible);
      if (visBeats.length !== 4) fail(`final beats ${visBeats.length} not 4`);
      if (new Set(visBeats.map((b) => b.stroke)).size !== 1) fail('final beats not all in one done state');
      if (!final.clipboardLine?.text.includes('✓')) fail('final clipboard line not restored with check');
      if (early.copyCard?.visible === final.copyCard?.visible && early.beats.filter((b) => b.visible).length === visBeats.length)
        fail('no copy-card mechanism change between states');
      if ((early.visibleTexts?.length ?? 0) >= (final.visibleTexts?.length ?? 0)) fail('no text growth between states');
      run.mechanism = {
        copyCard: `${early.copyCard?.visible ? 'visible' : 'absent'} → ${final.copyCard?.visible ? 'visible' : 'absent'}`,
        beatsVisible: `${early.beats.filter((b) => b.visible).length} → ${visBeats.length}`,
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
console.log(`\n${report.length} runs, ${total.length} failure(s), ${report.length * 2} states · ALL ${total.length ? 'FAIL' : 'PASS'}`);
process.exit(total.length ? 1 : 0);
