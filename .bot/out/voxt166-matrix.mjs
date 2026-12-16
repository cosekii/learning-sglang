// Animation matrix for microphone-to-voice-frames Steps 1-3: for English desktop, Chinese desktop and
// Chinese 390 px, through both entries (direct ?step=N and previous step + ArrowRight; Step 1 has no
// previous step, so its second entry is the plain chapter load), save an early and a final mechanism
// state and assert what actually changed: the mono row, the resampled strip, the revealed wave + frames.
import { launch, sleep } from '../../scripts/lib/browser.mjs';
import { mkdirSync, writeFileSync } from 'node:fs';
const base = process.env.BASE || 'http://localhost:4325/learning-sglang';
const out = '.bot/out/voxt166-matrix';
mkdirSync(out, { recursive: true });
const b = await launch({ port: 0, width: 1440, height: 900 });
const seed = await b.tab();
await seed.goto(`${base}/voxt/ch/microphone-to-voice-frames/`);
await seed.close();
const fails = [];
const rows = [];
const STATE = `(async () => {
  const fig = document.querySelector('figure.viz');
  const norm = (s) => (s || '').replace(/\\s+/g, ' ').trim();
  const texts = () => [...fig.querySelectorAll('svg text')].map(t => norm(t.textContent));
  const q = (sel) => fig.querySelector(sel);
  const clip = fig.querySelector('#wave-reveal rect');
  return {
    hydrated: document.querySelector('figure.viz')?.dataset.hydrated,
    counter: norm(document.querySelector('.counter')?.textContent),
    step: fig.dataset.animationStep, phase: fig.dataset.animationPhase, final: fig.dataset.animationFinalPhase,
    monoRow: !!q('[data-mono-row]'),
    mono: q('[data-mono-row]') ? [...q('[data-mono-row]').querySelectorAll('text')].map(t => norm(t.textContent)) : [],
    modelStrip: !!q('[data-model-strip]'),
    resampleFormula: !!q('[data-resample-formula]'),
    frameBoxes: q('[data-frame-boxes]') ? q('[data-frame-boxes]').querySelectorAll('rect').length : 0,
    frameFormulas: !!q('[data-frame-formulas]'),
    clipWidth: clip ? Number(clip.getAttribute('width')) : null,
    texts: texts(),
  };
})()`;
async function waitFor(tab, want) {
  let last;
  for (let i = 0; i < 400; i++) {
    last = await tab.evaluate(STATE);
    if (process.env.DBG && i % 20 === 0) console.log('  poll', i, JSON.stringify({ c: last.counter, p: last.phase, s: last.step }), await tab.evaluate('location.search'));
    if (last.hydrated === 'true' && last.counter === want.counter && (want.phase === undefined || last.phase === want.phase)) return last;
    await sleep(50);
  }
  throw new Error(`timed out waiting for ${JSON.stringify(want)}, last ${JSON.stringify({ c: last?.counter, p: last?.phase, s: last?.step })}`);
}
for (const c of [{ lang: 'en', w: 0 }, { lang: 'zh', w: 0 }, { lang: 'zh', w: 390 }]) {
  for (const step of [1, 2, 3]) {
    for (const entry of ['direct', 'previous']) {
      if (step === 1 && entry === 'previous') continue;
      const tab = await b.tab(c.w ? { width: c.w, height: 844, mobile: true } : { width: 1440, height: 900 });
      await tab.evaluate(`localStorage.setItem('lang','${c.lang}')`).catch(() => {});
      const step1 = step === 1 && entry === 'direct';
      if (entry === 'previous') {
        await tab.goto(`${base}/voxt/ch/microphone-to-voice-frames/?step=${step - 1}`);
        await waitFor(tab, { counter: `${String(step - 1).padStart(2, '0')} / 10` });
        await tab.press('ArrowRight');
      } else {
        await tab.goto(step1 ? `${base}/voxt/ch/microphone-to-voice-frames/` : `${base}/voxt/ch/microphone-to-voice-frames/?step=${step}`);
      }
      const target = `${String(step).padStart(2, '0')} / 10`;
      const early = await waitFor(tab, { counter: target, phase: '0' });
      const tag = `${c.lang}-${c.w || 'desktop'}-s${step}-${entry}`;
      writeFileSync(`${out}/${tag}-early.png`, await tab.screenshot());
      const fin = await waitFor(tab, { counter: target, phase: early.final });
      writeFileSync(`${out}/${tag}-final.png`, await tab.screenshot());
      rows.push({ lang: c.lang, w: c.w, step, entry, early, final: fin });
      const fail = (m) => fails.push(`${tag}: ${m}`);
      if (early.step !== String(step - 1)) fail(`early step ${early.step}`);
      if (fin.step !== String(step - 1)) fail(`final step ${fin.step}`);
      if (step === 1) {
        if (early.monoRow) fail('mono row visible in the early state');
        if (!fin.monoRow) fail('mono row missing in the final state');
        for (const v of ['0.18', '0.30', '0.42']) if (!fin.mono.includes(v)) fail(`mono row lacks ${v} in the final state`);
        if (!fin.texts.includes('0.12') || !fin.texts.includes('0.24')) fail('channel values missing');
      }
      if (step === 2) {
        if (early.modelStrip) fail('resampled strip visible in the early state');
        if (!fin.modelStrip) fail('resampled strip missing in the final state');
        if (!fin.resampleFormula) fail('resample formula missing in the final state');
        if (!fin.texts.some(t => t.includes('48,000 ÷ 3 = 16,000'))) fail('48,000 ÷ 3 = 16,000 missing');
      }
      if (step === 3) {
        if (early.frameBoxes !== 0) fail(`early frame boxes ${early.frameBoxes}, expected 0`);
        if (fin.frameBoxes !== 10) fail(`final frame boxes ${fin.frameBoxes}, expected 10`);
        if (!fin.frameFormulas) fail('frame formulas missing in the final state');
        if (!fin.texts.some(t => t.includes('= 1,600'))) fail('1,600 per frame missing');
        if (!(fin.clipWidth > early.clipWidth)) fail(`wave reveal did not grow: ${early.clipWidth} -> ${fin.clipWidth}`);
      }
      await tab.close();
    }
  }
}
writeFileSync(`${out}/report.json`, JSON.stringify({ rows, fails }, null, 2));
console.log(rows.map(r => `${r.lang}-${r.w || 'desktop'}-s${r.step}-${r.entry}: phase ${r.early.phase}->${r.final.phase} mono ${r.early.monoRow}->${r.final.monoRow} strip ${r.early.modelStrip}->${r.final.modelStrip} frames ${r.early.frameBoxes}->${r.final.frameBoxes} clip ${r.early.clipWidth}->${r.final.clipWidth}`).join('\n'));
console.log(fails.length ? `FAIL\n  ${fails.join('\n  ')}` : 'all pass');
await b.close();
process.exit(fails.length ? 1 : 0);
