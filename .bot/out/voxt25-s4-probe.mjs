// Voxt Ch.25 dictation-collection Step 4: pre-consent counterexample + mechanism matrix.
// Usage: node .bot/out/voxt25-s4-probe.mjs [baseUrl] [outDir]
// Captures an early state (data-animation-phase < 2, before consent) and the final phase,
// for en/中文 desktop and 中文 390px, through both ?step=4 and step3→ArrowRight entries.
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { launch, sleep } from '../../scripts/lib/browser.mjs';

const base = (process.argv[2] ?? 'http://localhost:4328/learning-sglang').replace(/\/$/, '');
const outDir = process.argv[3] ?? join(process.env.TMPDIR || '/tmp', 'voxt25-s4');
mkdirSync(outDir, { recursive: true });
const url = `${base}/voxt/ch/dictation-collection/`;

const COMBOS = [
  { name: 'en-desktop', width: 1440, height: 900, mobile: false, lang: 'en', entry: 'direct' },
  { name: 'en-desktop-prev', width: 1440, height: 900, mobile: false, lang: 'en', entry: 'prev' },
  { name: 'zh-desktop', width: 1440, height: 900, mobile: false, lang: 'zh', entry: 'direct' },
  { name: 'zh-desktop-prev', width: 1440, height: 900, mobile: false, lang: 'zh', entry: 'prev' },
  { name: 'zh-phone', width: 390, height: 844, mobile: true, lang: 'zh', entry: 'direct' },
  { name: 'zh-phone-prev', width: 390, height: 844, mobile: true, lang: 'zh', entry: 'prev' },
];

const READ = `(() => {
  const norm = (s) => (s || '').replace(/\\s+/g, ' ').trim();
  const root = document.querySelector('figure.viz');
  const texts = [...document.querySelectorAll('.canvas svg text')]
    .map((el) => {
      const cs = getComputedStyle(el);
      const r = el.getBoundingClientRect();
      const visible = cs.display !== 'none' && cs.visibility !== 'hidden' && parseFloat(cs.opacity) > 0.01 && r.width > 0 && r.height > 0;
      return { text: norm(el.textContent), visible, x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width) };
    })
    .filter((t) => t.text && t.visible);
  const vr = root?.getBoundingClientRect();
  return {
    phase: root?.getAttribute('data-animation-phase'),
    step: root?.getAttribute('data-animation-step'),
    finalPhase: root?.getAttribute('data-animation-final-phase'),
    caption: norm(document.querySelector('.caption')?.textContent),
    consentFound: !!document.querySelector('[data-consent-box]'),
    consentTicked: document.querySelector('[data-consent-box]')?.getAttribute('data-ticked') ?? null,
    texts,
    vizClip: vr ? { x: vr.x + window.scrollX, y: vr.y + window.scrollY, width: vr.width, height: vr.height, scale: 1 } : null,
  };
})()`;

const waitFor = async (page, expr, ms = 30000) => {
  const deadline = Date.now() + ms;
  while (Date.now() < deadline) {
    if (await page.evaluate(expr)) return true;
    await sleep(40);
  }
  return false;
};

const browser = await launch({ port: 9336 });
const results = [];
let failures = 0;

for (const c of COMBOS) {
  const page = await browser.tab({ width: c.width, height: c.height, mobile: c.mobile });
  try {
    if (c.entry === 'direct') {
      await page.goto(`${url}?step=4`);
    } else {
      await page.goto(`${url}?step=3`);
    }
    const stepIndex = c.entry === 'direct' ? 3 : 2;
    const up = await waitFor(page, `document.querySelector('figure.viz')?.getAttribute('data-animation-step') === '${stepIndex}'`);
    if (!up) throw new Error('hydration did not reach step index ' + stepIndex);
    if (c.entry === 'prev') {
      await page.press('ArrowRight');
      await waitFor(page, `document.querySelector('figure.viz')?.getAttribute('data-animation-step') === '3'`);
    }
    if (c.lang === 'zh') {
      await page.evaluate(`document.documentElement.dataset.lang = 'zh'; window.dispatchEvent(new CustomEvent('langchange', { detail: 'zh' }))`);
      await sleep(250);
    }
    // early: phase 0 or 1, i.e. before the consent box ticks at phase 2
    const early = await waitFor(page, `['0','1'].includes(document.querySelector('figure.viz')?.getAttribute('data-animation-phase'))`, 12000);
    if (!early) throw new Error('never caught a phase below 2');
    const earlyState = await page.evaluate(READ);
    if (earlyState.vizClip) writeFileSync(join(outDir, `${c.name}-early.png`), await page.screenshot(earlyState.vizClip));
    // final: animation phase reaches its declared final
    await waitFor(page, `(() => { const r = document.querySelector('figure.viz'); return r && r.getAttribute('data-animation-phase') === r.getAttribute('data-animation-final-phase'); })()`, 12000);
    const finalState = await page.evaluate(READ);
    if (finalState.vizClip) writeFileSync(join(outDir, `${c.name}-final.png`), await page.screenshot(finalState.vizClip));

    const earlyText = earlyState.texts.map((t) => t.text).join(' | ');
    const finalText = finalState.texts.map((t) => t.text).join(' | ');
    const isZh = c.lang === 'zh';
    const hasPreeya = /Preeya/.test(earlyText);
    const hasConsequence = /leaves|走|进 zip/.test(earlyText);
    const earlyConsentUnchecked = earlyState.consentFound && earlyState.consentTicked === 'false';
    const finalHasDictionaryList = isZh ? /词条清单/.test(finalText) : /the dictionary list/.test(finalText);
    const finalHasPromptsLine = isZh ? /自定义提示词 · 场景提示词/.test(finalText) : /custom prompt · scene prompts/.test(finalText);
    const finalHasCounterexample = /Preeya/.test(finalText) && (isZh ? /进 zip/.test(finalText) : /leaves in the zip|leaves in zip/.test(finalText));
    const finalHasJsonl = /entries\.jsonl/.test(finalText);
    const finalHasManifest = /manifest\.json/.test(finalText);
    const finalHasRejectedOldWording = !(isZh ? /词典词条/.test(finalText) : /dictionary terms/.test(finalText));
    const earlySet = new Set(earlyState.texts.map((t) => t.text));
    const added = [...new Set(finalState.texts.map((t) => t.text))].filter((t) => !earlySet.has(t));
    const ok = Number(earlyState.phase) < 2 && earlyConsentUnchecked && hasPreeya && hasConsequence
      && finalHasDictionaryList && finalHasPromptsLine && finalHasCounterexample && finalHasJsonl && finalHasManifest && finalHasRejectedOldWording;
    if (!ok) failures++;
    results.push({
      combo: c.name, entry: c.entry, lang: c.lang, viewport: `${c.width}x${c.height}`,
      earlyPhase: earlyState.phase, finalPhase: finalState.phase,
      earlyConsentTicked: earlyState.consentTicked,
      preConsentHasPreeya: hasPreeya, preConsentHasConsequence: hasConsequence,
      finalHasDictionaryList, finalHasPromptsLine, finalHasCounterexample,
      finalHasJsonl, finalHasManifest, finalHasRejectedOldWording,
      addedAtFinal: added, ok,
      screenshots: [`${outDir}/${c.name}-early.png`, `${outDir}/${c.name}-final.png`],
    });
    console.log(`${ok ? 'ok  ' : 'FAIL'} ${c.name} · phase=${earlyState.phase} consentTicked=${earlyState.consentTicked} Preeya=${hasPreeya} cons=${hasConsequence} | list=${finalHasDictionaryList} prompts=${finalHasPromptsLine} example=${finalHasCounterexample} jsonl=${finalHasJsonl} manifest=${finalHasManifest} noOld=${finalHasRejectedOldWording} · +${added.length}`);
  } catch (e) {
    failures++;
    results.push({ combo: c.name, error: e.message, ok: false });
    console.log(`FAIL ${c.name} · ${e.message}`);
  } finally {
    await page.close();
  }
}

browser.close();
const report = { base, at: new Date().toISOString(), failures, results };
writeFileSync(join(outDir, 'result.json'), JSON.stringify(report, null, 2));
console.log(`\n${results.length} combo(s) · ${failures} failure(s) · ${outDir}`);
process.exitCode = failures ? 1 : 0;
