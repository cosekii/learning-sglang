import { mkdirSync, writeFileSync } from 'node:fs';
import { launch, sleep } from './lib/browser.mjs';

const BASE = process.env.BASE || 'http://localhost:5137/learning-sglang/omni/ch/36-ming-omni-streaming/';
const NEGATIVE = process.env.NEGATIVE === '1';
const OUT = `${(process.env.OUT || new URL(`../.bot/out/${NEGATIVE ? 'omni36-step1-track-negative' : 'omni36-step1-bar-audit'}/`, import.meta.url).pathname).replace(/\/$/, '')}/`;
mkdirSync(OUT, { recursive: true });
const browser = await launch({ port: 0 });
const failures = [], entries = [];
const fail = (scope, message) => failures.push(`${scope}: ${message}`);

async function waitFor(page, expression, timeout = 25000) {
  const start = Date.now();
  while (Date.now() - start < timeout) {
    if (await page.evaluate(expression)) return;
    await sleep(80);
  }
  throw new Error(`Timed out: ${expression}`);
}

const stateExpression = `(() => {
  const fig = document.querySelector('figure.viz'), svg = fig?.querySelector('svg');
  if (!fig || !svg) return null;
  const shown = (el) => {
    for (let node = el; node; node = node.parentElement) {
      const style = getComputedStyle(node);
      if (style.display === 'none' || style.visibility === 'hidden' || +style.opacity < 0.05) return false;
      if (node === svg) break;
    }
    return true;
  };
  const sr = svg.getBoundingClientRect();
  const texts = [...svg.querySelectorAll('text')].filter((el) => shown(el) && el.textContent.trim()).map((el) => {
    const r = el.getBoundingClientRect(), ctm = el.getScreenCTM();
    return { text: el.textContent.trim(), left: r.left, right: r.right, top: r.top, bottom: r.bottom,
      size: parseFloat(getComputedStyle(el).fontSize) * (ctm ? Math.hypot(ctm.b, ctm.d) : 1) };
  });
  const barOverlaps = [];
  const barRects = [...svg.querySelectorAll('[data-stream-time-bar], [data-nonstream-time-bar], [data-stream-qps-bar], [data-nonstream-qps-bar], [data-stream-time-track], [data-nonstream-time-track], [data-stream-qps-track], [data-nonstream-qps-track]')]
    .filter((el) => shown(el) && el.getBoundingClientRect().width > 0);
  for (const bar of barRects) {
    const b = bar.getBoundingClientRect();
    for (const text of texts) {
      const x = Math.min(b.right, text.right) - Math.max(b.left, text.left);
      const y = Math.min(b.bottom, text.bottom) - Math.max(b.top, text.top);
      if (x > 1 && y > 1) barOverlaps.push({ bar: bar.getAttributeNames().find((name) => name.startsWith('data-')), text: text.text, x, y });
    }
  }
  const overlaps = [];
  for (let i = 0; i < texts.length; i++) for (let j = i + 1; j < texts.length; j++) {
    const a = texts[i], b = texts[j];
    const x = Math.min(a.right, b.right) - Math.max(a.left, b.left), y = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
    if (x > 1 && y > 1) overlaps.push([a.text, b.text, x, y]);
  }
  const caption = document.querySelector('.caption');
  return {
    step: +fig.dataset.animationStep, phase: +fig.dataset.animationPhase, finalPhase: +fig.dataset.animationFinalPhase,
    scene: svg.dataset.scene, visibleText: texts.map((r) => r.text).join(' | '), barOverlaps, overlaps,
    overflow: texts.filter((r) => r.left < sr.left - 1 || r.right > sr.right + 1 || r.top < sr.top - 1 || r.bottom > sr.bottom + 1).map((r) => r.text),
    minFont: texts.length ? Math.min(...texts.map((r) => r.size)) : null,
    counter: document.querySelector('.counter')?.textContent.replace(/\\s+/g, ' ').trim(),
    aria: svg.getAttribute('aria-label'), captionText: caption?.textContent.replace(/\\s+/g, ' ').trim(),
    captionOverflow: caption ? caption.scrollHeight - caption.clientHeight : null,
    documentOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
  };
})()`;
new Function(stateExpression);

const configs = [
  { lang: 'en', width: 1440, height: 900 }, { lang: 'zh', width: 1440, height: 900 },
  { lang: 'en', width: 360, height: 844 }, { lang: 'en', width: 390, height: 844 }, { lang: 'en', width: 430, height: 844 },
  { lang: 'zh', width: 360, height: 844 }, { lang: 'zh', width: 390, height: 844 }, { lang: 'zh', width: 430, height: 844 },
  { lang: 'en', width: 1440, height: 900, reduced: true }, { lang: 'zh', width: 390, height: 844, reduced: true },
];
const runConfigs = NEGATIVE ? [{ ...configs[0], reduced: true }] : configs;
for (const config of runConfigs) {
  const { lang, width, height, reduced = false } = config;
  const scope = `${lang}-${width}-direct${reduced ? '-reduced' : ''}`;
  const page = await browser.tab({ width, height, mobile: width < 600, reducedMotion: reduced });
  const states = [];
  try {
    await page.goto(`${BASE}?step=1`);
    await page.evaluate(`localStorage.setItem('lang','${lang}'); localStorage.setItem('deep','0')`);
    await page.goto(`${BASE}?step=1`);
    const phases = reduced ? [4] : [0, 1, 2, 3, 4];
    for (const targetPhase of phases) {
      await waitFor(page, `(() => { const f = document.querySelector('figure.viz'); return f?.dataset.animationStep === '0' && f.dataset.animationPhase === '${targetPhase}'; })()`, 35000);
      await sleep(900);
      if (NEGATIVE) await page.evaluate(`(() => {
        const label = [...document.querySelectorAll('svg text')].find((el) => el.textContent.trim() === '0.509 s');
        if (!label) throw new Error('negative-control label missing');
        label.setAttribute('x', '620');
      })()`);
      const state = await page.evaluate(stateExpression);
      if (state.step !== 0 || state.phase !== targetPhase || state.finalPhase !== 4 || state.scene !== 'opening') fail(scope, `wrong state ${JSON.stringify({ step: state.step, phase: state.phase, finalPhase: state.finalPhase, scene: state.scene })}`);
      if (state.counter !== '01 / 07') fail(scope, `counter ${state.counter}`);
      if (state.aria !== state.captionText) fail(scope, 'ARIA/caption mismatch');
      for (const item of state.barOverlaps) fail(scope, `phase ${targetPhase} bar/track overlap ${JSON.stringify(item)}`);
      for (const item of state.overlaps) fail(scope, `phase ${targetPhase} text overlap ${JSON.stringify(item)}`);
      for (const item of state.overflow) fail(scope, `phase ${targetPhase} SVG overflow ${item}`);
      if (state.minFont < 10) fail(scope, `font ${state.minFont}`);
      if (state.documentOverflow > 1 || state.captionOverflow > 1) fail(scope, `page=${state.documentOverflow} caption=${state.captionOverflow}`);
      if (targetPhase === 4) for (const text of ['0.236', '0.509', '0.273', '1.206', '1.956', '38.34%', '2.16×']) {
        if (!state.visibleText.includes(text)) fail(scope, `final missing ${text}`);
      }
      states.push(state);
      writeFileSync(`${OUT}s1-${scope}-p${targetPhase}.json`, JSON.stringify(state, null, 2));
      if (!reduced && ((lang === 'en' && width === 1440) || (lang === 'zh' && width === 390))) writeFileSync(`${OUT}s1-${scope}-p${targetPhase}.png`, await page.screenshot());
    }
  } catch (error) {
    fail(scope, error.stack || error.message);
  } finally {
    entries.push({ scope, lang, width, reduced, states });
    await page.close();
  }
}
await browser.close();
const report = { step: 1, totalSteps: 7, negative: NEGATIVE, entryCount: entries.length, stateCount: entries.reduce((sum, entry) => sum + entry.states.length, 0), entries, failures };
writeFileSync(`${OUT}report-s1.json`, JSON.stringify(report, null, 2));
console.log(JSON.stringify({ step: 1, entries: entries.length, states: report.stateCount, failures }, null, 2));
if (failures.length) process.exitCode = 1;
