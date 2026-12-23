import { mkdirSync, writeFileSync } from 'node:fs';
import { launch, sleep } from './lib/browser.mjs';

const BASE = process.env.BASE || 'http://localhost:5139/learning-sglang/omni/ch/39-llada2-uni-masked-image/';
const OUT = (process.env.OUT || new URL('../.bot/out/llada39-step6/audit/', import.meta.url).pathname).replace(/\/?$/, '/');
const NEGATIVE = process.env.NEGATIVE === '1';
const STEP = 6;
const TOTAL = 6;
const COUNTER = '06 / 06';
const PAGE = `${BASE}?step=${STEP}`;
const failures = [];
const stageEntries = [];
const deepEntries = [];
const fail = (scope, message) => failures.push(`${scope}: ${message}`);
mkdirSync(OUT, { recursive: true });

async function waitFor(page, expression, timeout = 20000) {
  const start = Date.now();
  while (Date.now() - start < timeout) {
    if (await page.evaluate(expression)) return;
    await sleep(80);
  }
  throw new Error(`Timed out: ${expression}`);
}

const stateExpression = `(() => {
  const fig = document.querySelector('figure.viz');
  const svg = fig?.querySelector('svg');
  if (!fig || !svg) return null;
  const shown = (el) => {
    for (let node = el, opacity = 1; node; node = node.parentElement) {
      const style = getComputedStyle(node);
      if (style.display === 'none' || style.visibility === 'hidden') return false;
      opacity *= Number(style.opacity);
      if (opacity < 0.05) return false;
      if (node === svg) break;
    }
    return true;
  };
  const sr = svg.getBoundingClientRect();
  const texts = [...svg.querySelectorAll('text')].filter(shown).map((el) => {
    const r = el.getBoundingClientRect();
    const ctm = el.getScreenCTM();
    return { text: el.textContent.trim(), left: r.left, right: r.right, top: r.top, bottom: r.bottom,
      size: parseFloat(getComputedStyle(el).fontSize) * (ctm ? Math.hypot(ctm.b, ctm.d) : 1) };
  });
  const overflow = texts.filter((r) => r.left < sr.left - 1 || r.right > sr.right + 1 || r.top < sr.top - 1 || r.bottom > sr.bottom + 1)
    .map((r) => ({ text: r.text, left: r.left - sr.left, right: r.right - sr.right }));
  const overlaps = [];
  for (let i = 0; i < texts.length; i++) for (let j = i + 1; j < texts.length; j++) {
    const a = texts[i], b = texts[j];
    const x = Math.min(a.right, b.right) - Math.max(a.left, b.left);
    const y = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
    if (x > 1 && y > 1) overlaps.push([a.text, b.text, x, y]);
  }
  const features = [...fig.querySelectorAll('[data-sigvq-cell]')].map((el) => ({
    id: el.getAttribute('data-sigvq-cell'), state: el.getAttribute('data-state'), dim: el.getAttribute('data-feature-dim'),
    text: [...el.querySelectorAll('text')].filter(shown).map((node) => node.textContent.trim()).join(' '),
  }));
  const realEl = fig.querySelector('[data-real-sigvq]');
  const consumerEl = fig.querySelector('[data-feature-consumer]');
  const questionEl = fig.querySelector('[data-feature-question]');
  const loopVisible = texts.some((el) => /^(loops|循环)$/.test(el.text));
  const controls = document.querySelector('.controls')?.getBoundingClientRect();
  const counter = document.querySelector('.counter')?.getBoundingClientRect();
  const captionEl = document.querySelector('.caption');
  const vars = new Set();
  for (const el of svg.querySelectorAll('*')) for (const name of ['fill', 'stroke']) {
    const match = (el.getAttribute(name) || '').match(/var\\((--[^,)]+)\\)/);
    if (match) vars.add(match[1]);
  }
  return {
    phase: +fig.dataset.animationPhase, finalPhase: +fig.dataset.animationFinalPhase,
    counter: document.querySelector('.counter')?.textContent.replace(/\\s+/g, ' ').trim(),
    aria: svg.getAttribute('aria-label'), captionText: captionEl?.textContent.replace(/\\s+/g, ' ').trim(),
    captionOverflow: captionEl ? captionEl.scrollHeight - captionEl.clientHeight : null,
    visibleText: texts.map((r) => r.text).join(' | '), minFont: texts.length ? Math.min(...texts.map((r) => r.size)) : null,
    overflow, overlaps, undefinedVars: [...vars].filter((name) => !getComputedStyle(svg).getPropertyValue(name).trim()),
    features,
    real: { visible: realEl ? shown(realEl) : false, dim: realEl?.getAttribute('data-feature-dim'), text: realEl?.textContent.replace(/\\s+/g, ' ').trim() },
    consumer: { visible: consumerEl ? shown(consumerEl) : false, text: consumerEl?.textContent.replace(/\\s+/g, ' ').trim() },
    questionVisible: questionEl ? shown(questionEl) : false,
    loopVisible, reducedMotion: matchMedia('(prefers-reduced-motion: reduce)').matches,
    documentOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    controlsBottom: controls?.bottom, counterBottom: counter?.bottom,
  };
})()`;
new Function(stateExpression);

function checkState(scope, state, lang, width) {
  if (state.counter !== COUNTER) fail(scope, `counter=${state.counter}, expected ${COUNTER}`);
  if (state.aria !== state.captionText) fail(scope, `ARIA/caption mismatch: ${state.aria} vs ${state.captionText}`);
  for (const item of state.overflow) fail(scope, `phase ${state.phase} overflow ${JSON.stringify(item)}`);
  for (const item of state.overlaps) fail(scope, `phase ${state.phase} overlap ${JSON.stringify(item)}`);
  for (const name of state.undefinedVars) fail(scope, `undefined colour ${name}`);
  if (state.documentOverflow > 1 || state.captionOverflow > 1) fail(scope, `page=${state.documentOverflow} caption=${state.captionOverflow}`);
  if (state.minFont < 10) fail(scope, `phase ${state.phase} font=${state.minFont}`);
  if (state.reducedMotion && state.loopVisible) fail(scope, 'reduced motion shows loops');
  if (!state.reducedMotion && !state.loopVisible) fail(scope, 'animated entry has no loops');
  if (width < 600 && (state.controlsBottom > 845 || state.counterBottom > 845)) fail(scope, `controls below viewport: ${state.controlsBottom}/${state.counterBottom}`);

  if (state.features.length !== 8) fail(scope, `feature cells=${state.features.length}, expected 8`);
  for (const cell of state.features) {
    const expected = state.phase >= 1 ? 'features' : 'ids';
    if (cell.state !== expected) fail(scope, `feature ${cell.id} state=${cell.state}, expected ${expected}`);
    const expectedDim = state.phase >= 1 ? '16' : 'pending';
    if (cell.dim !== expectedDim) fail(scope, `feature ${cell.id} dim=${cell.dim}, expected ${expectedDim}`);
    if (state.phase >= 1 && !cell.text.includes('→[')) fail(scope, `feature ${cell.id} did not change into a feature row`);
  }
  if (state.real.visible !== (state.phase >= 2)) fail(scope, `real SigVQ visible=${state.real.visible}`);
  if (state.real.visible && state.real.dim !== '4096') fail(scope, `real feature dim=${state.real.dim}`);
  if (state.consumer.visible !== (state.phase >= 3)) fail(scope, `consumer visible=${state.consumer.visible}`);
  if (state.consumer.visible && !state.consumer.text.includes('positive_caption_features')) fail(scope, 'consumer input missing');
  if (state.questionVisible !== (state.phase >= 4)) fail(scope, `question visible=${state.questionVisible}`);
  if (state.phase === 0 && (state.visibleText.includes('BLUE = produced feature values') || state.visibleText.includes('蓝色 = 产生的特征值'))) fail(scope, 'legend has no produced object in phase 0');

  if (state.phase === state.finalPhase) {
    const required = lang === 'zh'
      ? ['同样 8 个 ID', '公开 stub', '不是真实模型特征', '真实 SIGVQ', '不是重复 ID', '4,096', '需要权重', 'positive_caption_features', '未运行模型', '下一问：这些特征怎样引导 decoder 采样？']
      : ['SAME 8 IDs', 'PUBLIC STUB', 'not real model features', 'REAL SIGVQ', 'not repeated IDs', '4,096', 'weights needed', 'positive_caption_features', 'no model run', 'Next: how do features guide sampling?'];
    required.push('ID → E(ID) → P(E(ID)) → f', '16');
    for (const text of required) if (!state.visibleText.includes(text)) fail(scope, `missing final text ${text}`);
    if (!state.real.text.includes('ID → E(ID) → P(E(ID)) → f')) fail(scope, 'real mapping missing from its panel');
    if (!state.consumer.text.includes('8')) fail(scope, 'consumer count missing');
  }
}

let browser = await launch({ port: 0 });
async function stageEntry(lang, width, height, reduced = false, entry = 'direct') {
  const scope = `${entry}-${lang}-${width}${reduced ? '-reduced' : ''}`;
  const page = await browser.tab({ width, height, mobile: width < 600 });
  const states = [];
  const seen = new Set();
  const signatures = new Set();
  try {
    if (reduced) await page.setReducedMotion(true);
    await page.goto(BASE);
    await page.evaluate(`localStorage.setItem('lang','${lang}'); localStorage.setItem('deep','0')`);
    await page.goto(entry === 'direct' ? PAGE : `${BASE}?step=${STEP - 1}`);
    if (entry === 'previous') {
      await waitFor(page, `document.querySelector('figure.viz')?.dataset.animationStep === '${STEP - 2}' && document.querySelector('.counter')?.textContent.includes('05 / 06')`);
      const stubDefinition = lang === 'zh' ? '测试替身' : 'stub = small test replacement';
      await waitFor(page, `document.querySelector('figure.viz svg')?.textContent.includes('${stubDefinition}')`);
      const previousText = await page.evaluate(`document.querySelector('figure.viz svg')?.textContent.replace(/\\s+/g, ' ').trim() || ''`);
      if (!previousText.includes(stubDefinition)) fail(scope, `Step 5 first-use stub definition missing: ${stubDefinition}`);
      await sleep(400);
      await page.press('ArrowRight');
    }
    await waitFor(page, `document.querySelector('figure.viz')?.dataset.animationStep === '${STEP - 1}' && document.querySelector('.counter')?.textContent.includes('${COUNTER}')${width < 600 ? " && document.querySelector('figure.viz svg')?.getAttribute('viewBox')?.startsWith('0 0 300 ')" : ''}`);
    if (reduced) await waitFor(page, `(() => { const f=document.querySelector('figure.viz'); return f && f.dataset.animationPhase===f.dataset.animationFinalPhase; })()`);
    const start = Date.now();
    while (Date.now() - start < 30000) {
      let state = await page.evaluate(stateExpression);
      if (!state) throw new Error('stage missing');
      if (!seen.has(state.phase)) await sleep(700);
      state = await page.evaluate(stateExpression);
      if (!seen.has(state.phase) && state.phase >= 2) {
        const settlingPhase = state.phase;
        await waitFor(page, `(() => {
          const fig = document.querySelector('figure.viz');
          const real = document.querySelector('[data-real-sigvq]');
          const consumer = document.querySelector('[data-feature-consumer]');
          return fig && +fig.dataset.animationPhase === ${settlingPhase}
            && real && +getComputedStyle(real).opacity >= 0.95
            && (${settlingPhase} < 3 || (consumer && +getComputedStyle(consumer).opacity >= 0.95));
        })()`);
        state = await page.evaluate(stateExpression);
      }
      if (NEGATIVE && state.phase === state.finalPhase) {
        state.features[0].state = 'ids';
        state.features[0].dim = 'pending';
        state.real.dim = '16';
        state.visibleText = state.visibleText.replace('REAL SIGVQ', 'mapping removed').replace('positive_caption_features', 'consumer removed').replace('no model run', 'scope removed');
      }
      if (!seen.has(state.phase)) {
        seen.add(state.phase);
        states.push(state);
        signatures.add([state.features.map((cell) => `${cell.id}:${cell.state}:${cell.text}`).join('|'), state.real.visible, state.real.text, state.consumer.visible, state.questionVisible].join('::'));
        checkState(scope, state, lang, width);
        if (!NEGATIVE && entry === 'direct' && ((lang === 'en' && width === 1440 && !reduced) || (lang === 'zh' && width === 390 && !reduced))) {
          writeFileSync(`${OUT}s6-${scope}-p${state.phase}.png`, await page.screenshot());
        }
      }
      if (reduced ? seen.has(state.finalPhase) : seen.size === state.finalPhase + 1) break;
      await sleep(100);
    }
    const finalPhase = states.at(-1)?.finalPhase ?? 6;
    if (!seen.has(finalPhase)) fail(scope, `saw ${[...seen]}, missing final ${finalPhase}`);
    if (reduced && states.length !== 1) fail(scope, `reduced states=${states.length}`);
    if (!reduced && signatures.size !== finalPhase + 1) fail(scope, `mechanism changes=${signatures.size}, expected ${finalPhase + 1}`);
    stageEntries.push({ scope, entry, lang, width, height, reduced, states, mechanismChanges: signatures.size });
  } catch (error) {
    fail(scope, error.stack || error.message);
  } finally {
    await page.close();
  }
}

async function deepEntry(lang, width, height) {
  const scope = `deep-${lang}-${width}`;
  const page = await browser.tab({ width, height, mobile: width < 600 });
  try {
    await page.goto(BASE);
    await page.evaluate(`localStorage.setItem('lang','${lang}'); localStorage.setItem('deep','0')`);
    await page.goto(PAGE);
    await waitFor(page, `(() => { const f=document.querySelector('figure.viz'); return f && f.dataset.animationStep==='${STEP - 1}' && f.dataset.animationPhase===f.dataset.animationFinalPhase && document.querySelector('.counter')?.textContent.includes('${COUNTER}'); })()`);
    await page.press('D');
    await waitFor(page, `document.querySelector('#deep-panel')?.open === true`);
    await sleep(300);
    const record = await page.evaluate(`(() => {
      const panel=document.querySelector('#deep-panel'), body=document.querySelector('.deep-body'), br=body.getBoundingClientRect();
      const figures=[...document.querySelectorAll('figure.viz svg text')].filter((el)=>getComputedStyle(el).display!=='none').map((el)=>{
        const ctm=el.getScreenCTM(); return parseFloat(getComputedStyle(el).fontSize)*(ctm?Math.hypot(ctm.b,ctm.d):1);
      });
      const visibleBody=body.cloneNode(true); visibleBody.querySelectorAll('.katex-mathml').forEach((el)=>el.remove());
      return {
        expanded:document.querySelector('button.deep')?.getAttribute('aria-expanded'), open:panel.open,
        focusInside:panel.contains(document.activeElement), bodyOverflow:body.scrollWidth-body.clientWidth,
        documentOverflow:document.documentElement.scrollWidth-document.documentElement.clientWidth,
        formulaOverflow:[...body.querySelectorAll('.katex-display')].map((el)=>el.scrollWidth-el.clientWidth),
        mathOverflow:[...body.querySelectorAll('.katex')].map((el)=>{const r=el.getBoundingClientRect();return Math.max(br.left-r.left,r.right-br.right,0);}),
        tableOverflow:[...body.querySelectorAll('table')].map((el)=>{const r=el.getBoundingClientRect();return Math.max(br.left-r.left,r.right-br.right,0);}),
        mathCount:body.querySelectorAll('.katex').length, rawMath:visibleBody.textContent.includes('$$'), katexErrors:body.querySelectorAll('.katex-error').length,
        minStageFont:Math.min(...figures), captionOverflow:document.querySelector('.caption').scrollHeight-document.querySelector('.caption').clientHeight,
        heading:body.querySelector('h2')?.textContent, counter:document.querySelector('.counter')?.textContent.replace(/\\s+/g,' ').trim(),
        text:visibleBody.textContent.replace(/\\s+/g,' ').trim(),
      };
    })()`);
    if (record.expanded !== 'true' || !record.open || !record.focusInside) fail(scope, 'drawer identity or focus failed');
    if (record.counter !== COUNTER || !record.heading?.includes(lang === 'zh' ? '第 6 步' : 'Step 6')) fail(scope, `wrong drawer: ${record.counter} ${record.heading}`);
    if (record.bodyOverflow > 1 || record.documentOverflow > 1 || record.captionOverflow > 1) fail(scope, `drawer overflow body=${record.bodyOverflow} page=${record.documentOverflow} caption=${record.captionOverflow}`);
    if (!record.mathCount || record.formulaOverflow.some((n) => n > 1) || record.mathOverflow.some((n) => n > 1) || record.tableOverflow.some((n) => n > 1)) fail(scope, 'formula or table overflow');
    if (record.rawMath || record.katexErrors) fail(scope, 'raw math or KaTeX error');
    if (record.minStageFont < 10) fail(scope, `drawer-open stage font=${record.minStageFont}`);
    const required = lang === 'zh'
      ? ['sigvq.py:33-44', 'image_decoder.py:206-220,323-367', 'positive_caption_features', '4,096', '不在本步深入展开']
      : ['sigvq.py:33-44', 'image_decoder.py:206-220,323-367', 'positive_caption_features', '4,096', 'Not expanded in this deep dive'];
    for (const text of required) if (!record.text.includes(text)) fail(scope, `deep missing ${text}`);
    await page.press('Tab');
    const tabInside = await page.evaluate(`document.querySelector('#deep-panel').contains(document.activeElement)`);
    if (!tabInside) fail(scope, 'Tab escaped drawer');
    writeFileSync(`${OUT}s6-${scope}.png`, await page.screenshot());
    await page.press('Escape');
    await waitFor(page, `!document.querySelector('#deep-panel')?.open && document.activeElement?.classList.contains('deep')`);
    deepEntries.push({ scope, lang, width, height, ...record, tabInside });
  } catch (error) {
    fail(scope, error.stack || error.message);
  } finally {
    await page.close();
  }
}

try {
  const configs = NEGATIVE ? [{ lang: 'en', width: 1440, height: 900 }] : [
    { lang: 'en', width: 1440, height: 900 }, { lang: 'zh', width: 1440, height: 900 },
    { lang: 'zh', width: 360, height: 844 }, { lang: 'zh', width: 390, height: 844 }, { lang: 'zh', width: 430, height: 844 },
    { lang: 'en', width: 360, height: 844 }, { lang: 'en', width: 390, height: 844 }, { lang: 'en', width: 430, height: 844 },
    { lang: 'en', width: 1440, height: 900, reduced: true }, { lang: 'zh', width: 390, height: 844, reduced: true },
  ];
  for (const config of configs) await stageEntry(config.lang, config.width, config.height, !!config.reduced);
  if (!NEGATIVE) {
    for (const config of configs.filter((item) => !item.reduced && (item.width === 1440 || (item.lang === 'zh' && item.width === 390)))) {
      await stageEntry(config.lang, config.width, config.height, false, 'previous');
    }
    for (const lang of ['en', 'zh']) for (const width of [1440, 360, 390, 430]) await deepEntry(lang, width, width === 1440 ? 900 : 844);
  }
} finally {
  await browser.close();
}

const stageStateCount = stageEntries.reduce((sum, entry) => sum + entry.states.length, 0);
const report = {
  base: BASE, capturedAt: new Date().toISOString(), step: STEP, totalSteps: TOTAL, negativeControl: NEGATIVE,
  stageEntryCount: stageEntries.length, stageStateCount,
  reducedStates: stageEntries.filter((entry) => entry.reduced).reduce((sum, entry) => sum + entry.states.length, 0),
  deepEntryCount: deepEntries.length,
  census: { M: NEGATIVE ? 0 : 1, S: 0, F: 0, X: 0, H: NEGATIVE ? 0 : 1 },
  minDesktopFont: Math.min(...stageEntries.filter((entry) => entry.width === 1440).flatMap((entry) => entry.states.map((state) => state.minFont))),
  minPhoneFont: Math.min(...stageEntries.filter((entry) => entry.width < 600).flatMap((entry) => entry.states.map((state) => state.minFont))),
  maxPhoneControlsBottom: Math.max(...stageEntries.filter((entry) => entry.width < 600).flatMap((entry) => entry.states.map((state) => state.controlsBottom))),
  stageEntries, deepEntries, failures,
};
writeFileSync(`${OUT}report.json`, JSON.stringify(report, null, 2));
console.log(JSON.stringify({ stageEntries: stageEntries.length, stageStateCount, reducedStates: report.reducedStates,
  deepEntries: deepEntries.length, census: report.census, minDesktopFont: report.minDesktopFont,
  minPhoneFont: report.minPhoneFont, maxPhoneControlsBottom: report.maxPhoneControlsBottom, failures }, null, 2));
if (NEGATIVE) {
  if (!failures.length) process.exitCode = 1;
  else console.log(`negative control detected ${failures.length} expected failures`);
} else if (failures.length) process.exitCode = 1;
