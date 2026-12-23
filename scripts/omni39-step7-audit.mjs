import { mkdirSync, writeFileSync } from 'node:fs';
import { launch, sleep } from './lib/browser.mjs';

const BASE = process.env.BASE || 'http://localhost:5139/learning-sglang/omni/ch/39-llada2-uni-masked-image/';
const OUT = (process.env.OUT || new URL('../.bot/out/llada39-step7/audit/', import.meta.url).pathname).replace(/\/?$/, '/');
const NEGATIVE = process.env.NEGATIVE === '1';
const STEP = 7;
const TOTAL = 7;
const COUNTER = '07 / 07';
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
  const updates = [...fig.querySelectorAll('[data-sampler-update]')].map((el) => ({
    id: el.getAttribute('data-sampler-update'),
    point: el.querySelector('text')?.textContent.replace(/\\s+/g, ' ').trim(),
    call: el.querySelector('[data-sampler-call]')?.textContent.replace(/\\s+/g, ' ').trim(),
    callState: el.querySelector('[data-sampler-call]')?.getAttribute('data-state'),
    result: el.querySelector('[data-sampler-result]')?.textContent.replace(/\\s+/g, ' ').trim(),
    resultState: el.querySelector('[data-sampler-result]')?.getAttribute('data-state'),
  }));
  const finalPointEl = fig.querySelector('[data-sampler-final-point]');
  const defaultEl = fig.querySelector('[data-sampler-default]');
  const questionEl = fig.querySelector('[data-sampler-question]');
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
    updates,
    finalPoint: { visible: finalPointEl ? shown(finalPointEl) : false, text: finalPointEl?.textContent.replace(/\\s+/g, ' ').trim() },
    default: { visible: defaultEl ? shown(defaultEl) : false, text: defaultEl?.textContent.replace(/\\s+/g, ' ').trim() },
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

  if (state.updates.length !== 2) fail(scope, `updates=${state.updates.length}, expected 2`);
  for (let i = 0; i < 2; i++) {
    const update = state.updates[i];
    const callPhase = i * 2 + 1;
    const resultPhase = i * 2 + 2;
    if (update.callState !== (state.phase >= callPhase ? 'calculated' : 'pending')) fail(scope, `call ${i} state=${update.callState} at phase ${state.phase}`);
    if (update.resultState !== (state.phase >= resultPhase ? 'calculated' : 'pending')) fail(scope, `result ${i} state=${update.resultState} at phase ${state.phase}`);
    const expectedFrom = i === 0 || state.phase >= resultPhase - 2 ? (i === 0 ? '0' : '1') : '?';
    const expectedVelocity = state.phase >= callPhase ? '7' : '?';
    const expectedNext = state.phase >= resultPhase ? (i === 0 ? '1' : '7') : '?';
    if (!update.point.endsWith(`z${i}=${expectedFrom}`)) fail(scope, `point ${i} has wrong producer state: ${update.point}`);
    const expectedResult = `z${i + 1} = ${expectedFrom} + (${i === 0 ? '1/7' : '6/7'}) × ${expectedVelocity} = ${expectedNext}`;
    if (update.result !== expectedResult) fail(scope, `result ${i}: ${update.result}, expected ${expectedResult}`);
  }
  if (state.finalPoint.visible !== (state.phase >= 4)) fail(scope, `final point visible=${state.finalPoint.visible}`);
  if (state.default.visible !== (state.phase >= 5)) fail(scope, `default visible=${state.default.visible}`);
  if (state.questionVisible !== (state.phase >= 6)) fail(scope, `question visible=${state.questionVisible}`);
  if (state.phase === 0 && (state.visibleText.includes('BLUE = calculated values') || state.visibleText.includes('蓝色 = 已算出的值'))) fail(scope, 'legend has no calculated object in phase 0');
  if (state.phase >= 1 && !state.visibleText.includes(lang === 'zh' ? '蓝色 = 已算出的值' : 'BLUE = calculated values')) fail(scope, 'calculated-value legend missing');

  if (state.phase === state.finalPhase) {
    const required = lang === 'zh'
      ? ['构造例', 'sampler = 反复更新 z', 't=r/(r+6−6r)', '8 特征行 + z + t → decoder model', 'v = 每个时间单位预计改变多少', 'point 0', 'model call 1', 'z1 = 0 + (1/7) × 7 = 1', 'model call 2', 'z2 = 1 + (6/7) × 7 = 7', 'point 2', '默认 · 50 个时间点 − 1 = 49 次更新', '下一问：什么把 z2 变成像素？', '蓝色 = 已算出的值']
      : ['CONSTRUCTED', 'sampler = repeatedly updates z', 't=r/(r+6−6r)', '8 feature rows + z + t → decoder model', 'v = predicted change per time unit', 'point 0', 'model call 1', 'z1 = 0 + (1/7) × 7 = 1', 'model call 2', 'z2 = 1 + (6/7) × 7 = 7', 'point 2', 'DEFAULT · 50 points − 1 = 49 updates', 'Next: what turns z2 into pixels?', 'BLUE = calculated values'];
    if (width >= 600) required.push(lang === 'zh' ? '固定实现的时间映射' : 'pinned time map');
    for (const text of required) if (!state.visibleText.includes(text)) fail(scope, `missing final text ${text}`);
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
      await waitFor(page, `document.querySelector('figure.viz')?.dataset.animationStep === '${STEP - 2}' && document.querySelector('.counter')?.textContent.includes('06 / 07')`);
      await waitFor(page, `(() => { const f=document.querySelector('figure.viz'); return f && f.dataset.animationPhase===f.dataset.animationFinalPhase; })()`);
      const previousText = await page.evaluate(`document.querySelector('figure.viz svg')?.textContent.replace(/\\s+/g, ' ').trim() || ''`);
      if (!previousText.includes('positive_caption_features')) fail(scope, 'Step 6 feature consumer missing before the seam');
      await page.press('ArrowRight');
    }
    await waitFor(page, `document.querySelector('figure.viz')?.dataset.animationStep === '${STEP - 1}' && document.querySelector('.counter')?.textContent.includes('${COUNTER}')${width < 600 ? " && document.querySelector('figure.viz svg')?.getAttribute('viewBox')?.startsWith('0 0 300 ')" : ''}`);
    if (reduced) await waitFor(page, `(() => { const f=document.querySelector('figure.viz'); return f && f.dataset.animationPhase===f.dataset.animationFinalPhase; })()`);
    const start = Date.now();
    while (Date.now() - start < 30000) {
      let state = await page.evaluate(stateExpression);
      if (!state) throw new Error('stage missing');
      if (!seen.has(state.phase)) {
        if (state.phase >= 5) {
          await waitFor(page, `(() => { const el=document.querySelector('[data-sampler-default]'); return el && +getComputedStyle(el).opacity >= 0.95; })()`);
        } else {
          await sleep(50);
        }
      }
      state = await page.evaluate(stateExpression);
      if (!seen.has(state.phase) && state.phase >= 5) {
        await waitFor(page, `(() => { const el=document.querySelector('[data-sampler-default]'); return el && +getComputedStyle(el).opacity >= 0.95; })()`);
        state = await page.evaluate(stateExpression);
      }
      if (NEGATIVE && state.phase === state.finalPhase) {
        state.updates[0].callState = 'pending';
        state.updates[0].result = 'z1 = 0 + (1/7) × ? = ?';
        state.visibleText = state.visibleText.replace('model call 1', 'producer removed').replace('DEFAULT · 50 points − 1 = 49 updates', 'count removed').replace('BLUE = calculated values', 'legend removed');
      }
      if (!seen.has(state.phase)) {
        seen.add(state.phase);
        states.push(state);
        signatures.add([state.updates.map((item) => `${item.point}|${item.call}|${item.result}`).join('|'), state.finalPoint.visible, state.default.visible, state.questionVisible].join('::'));
        checkState(scope, state, lang, width);
        if (!NEGATIVE && entry === 'direct' && ((lang === 'en' && width === 1440 && !reduced) || (lang === 'zh' && width === 390 && !reduced))) {
          writeFileSync(`${OUT}s7-${scope}-p${state.phase}.png`, await page.screenshot());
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
    if (record.counter !== COUNTER || !record.heading?.includes(lang === 'zh' ? '第 7 步' : 'Step 7')) fail(scope, `wrong drawer: ${record.counter} ${record.heading}`);
    if (record.bodyOverflow > 1 || record.documentOverflow > 1 || record.captionOverflow > 1) fail(scope, `drawer overflow body=${record.bodyOverflow} page=${record.documentOverflow} caption=${record.captionOverflow}`);
    if (!record.mathCount || record.formulaOverflow.some((n) => n > 1) || record.mathOverflow.some((n) => n > 1) || record.tableOverflow.some((n) => n > 1)) fail(scope, 'formula or table overflow');
    if (record.rawMath || record.katexErrors) fail(scope, 'raw math or KaTeX error');
    if (record.minStageFont < 10) fail(scope, `drawer-open stage font=${record.minStageFont}`);
    const required = lang === 'zh'
      ? ['transport.py:25-54', 'image_decoder.py:35-111,323-367', '两个系数 6 由固定实现给定', 'Euler 更新', '不在本步深入展开']
      : ['transport.py:25-54', 'image_decoder.py:35-111,323-367', 'two coefficients 6', 'Euler update', 'Not expanded in this deep dive'];
    for (const text of required) if (!record.text.includes(text)) fail(scope, `deep missing ${text}`);
    await page.press('Tab');
    const tabInside = await page.evaluate(`document.querySelector('#deep-panel').contains(document.activeElement)`);
    if (!tabInside) fail(scope, 'Tab escaped drawer');
    writeFileSync(`${OUT}s7-${scope}.png`, await page.screenshot());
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
