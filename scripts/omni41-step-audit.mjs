import { mkdirSync, writeFileSync } from 'node:fs';
import { launch, sleep } from './lib/browser.mjs';

const STEP = Number(process.env.STEP || 1);
const TOTAL = Number(process.env.TOTAL || STEP);
const BASE = process.env.BASE || 'http://localhost:5144/learning-sglang/omni/ch/41-llada2-uni-image-editing/';
const PREV_BASE = process.env.PREV_BASE || 'http://localhost:5144/learning-sglang/omni/ch/40-llada2-uni-interleaved/';
const OUT = (process.env.OUT || new URL(`../.bot/out/omni41-step${STEP}/audit/`, import.meta.url).pathname).replace(/\/?$/, '/');
const NEGATIVE = process.env.NEGATIVE === '1';
const SEAM = process.env.SEAM === '1';
const COUNTER = `${String(STEP).padStart(2, '0')} / ${String(TOTAL).padStart(2, '0')}`;
const PAGE = `${BASE}?step=${STEP}`;
const failures = [];
const stageEntries = [];
const deepEntries = [];
const seamEntries = [];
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
  const controls = document.querySelector('.controls')?.getBoundingClientRect();
  const counter = document.querySelector('.counter')?.getBoundingClientRect();
  const captionEl = document.querySelector('.caption');
  const vars = new Set();
  for (const el of svg.querySelectorAll('*')) for (const name of ['fill', 'stroke']) {
    const match = (el.getAttribute(name) || '').match(/var\\((--[^,)]+)\\)/);
    if (match) vars.add(match[1]);
  }
  return {
    scene: svg.dataset.scene,
    phase: +fig.dataset.animationPhase, finalPhase: +fig.dataset.animationFinalPhase,
    counter: document.querySelector('.counter')?.textContent.replace(/\\s+/g, ' ').trim(),
    aria: svg.getAttribute('aria-label'), captionText: captionEl?.textContent.replace(/\\s+/g, ' ').trim(),
    captionOverflow: captionEl ? captionEl.scrollHeight - captionEl.clientHeight : null,
    visibleText: texts.map((r) => r.text).join(' | '), minFont: texts.length ? Math.min(...texts.map((r) => r.size)) : null,
    overflow, overlaps, undefinedVars: [...vars].filter((name) => !getComputedStyle(svg).getPropertyValue(name).trim()),
    requestState: fig.querySelector('[data-request-record]')?.getAttribute('data-state'),
    sourceCount: fig.querySelector('[data-request-record]')?.getAttribute('data-source-count'),
    dimensions: fig.querySelector('[data-request-record]')?.getAttribute('data-dimensions'),
    normalized: fig.querySelector('[data-route-normalized]')?.getAttribute('data-state'),
    loopVisible: texts.some((el) => /^(loops|循环)$/.test(el.text)),
    reducedMotion: matchMedia('(prefers-reduced-motion: reduce)').matches,
    documentOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    controlsBottom: controls?.bottom, counterBottom: counter?.bottom,
  };
})()`;
new Function(stateExpression);

const finalNeedles = {
  request: {
    en: ['Next:', 'candidate does 8:1 select before resize and center crop?', 'accepted · output grid = source-derived ?'],
    zh: ['下一问：', '原图先选哪个 ≤4:1 候选网格，再缩放和中心裁切？', '已接受 · 输出网格 = 由原图推导？'],
  },
};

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
  if (state.scene === 'request') {
    const requestState = state.phase >= 3 ? 'accepted' : 'checking';
    const sourceCount = state.phase >= 1 ? '1' : 'unchecked';
    const dimensions = state.phase >= 2 ? 'absent' : 'unchecked';
    if (state.requestState !== requestState) fail(scope, `phase ${state.phase} request=${state.requestState}, expected ${requestState}`);
    if (state.sourceCount !== sourceCount) fail(scope, `phase ${state.phase} sources=${state.sourceCount}, expected ${sourceCount}`);
    if (state.dimensions !== dimensions) fail(scope, `phase ${state.phase} dimensions=${state.dimensions}, expected ${dimensions}`);
    if (!state.visibleText.includes('image = source.png') || !state.visibleText.includes('1600×200') || !state.visibleText.includes('1600÷200 = 8:1') || !state.visibleText.includes('≤ 4:1') || !state.visibleText.includes(lang === 'zh' ? '长短边比' : 'long:short')) fail(scope, 'source identity, arithmetic or named candidate-grid rule missing');
    if (state.phase < 1 && state.visibleText.includes('exactly one source ✓')) fail(scope, 'source check leaked early');
    if (state.phase >= 1 && !state.visibleText.includes(lang === 'zh' ? '恰好一张原图 ✓' : 'exactly one source ✓')) fail(scope, 'source check missing');
    if (state.phase < 2 && state.visibleText.includes('size, width, height = absent ✓')) fail(scope, 'dimension check leaked early');
    if (state.phase === 2 && !state.visibleText.includes('size, width, height = absent ✓')) fail(scope, 'dimension check missing');
    if (width >= 600 && state.phase > 2 && !state.visibleText.includes('size, width, height = absent ✓')) fail(scope, 'desktop dimension check missing');
    if (width < 600 && state.phase >= 3 && !state.visibleText.includes(lang === 'zh' ? '已接受 · 尺寸缺失 ✓ · 网格 = ?' : 'accepted · size absent ✓ · grid = ?')) fail(scope, 'phone accepted dimension state missing');
    if (state.phase < 4 && (state.visibleText.includes('B · constructed:') || state.visibleText.includes('B · 构造：'))) fail(scope, 'dimension counterexample leaked early');
    if (state.phase < 5 && (state.visibleText.includes('C · constructed:') || state.visibleText.includes('C · 构造：'))) fail(scope, 'source counterexample leaked early');
    const caseB = lang === 'zh' ? 'B · 构造：A + size=1024×1024' : 'B · constructed: A + size=1024×1024';
    const caseC = lang === 'zh' ? 'C · 构造：A + 第二张原图' : 'C · constructed: A + second source';
    if (state.phase >= 4 && !state.visibleText.includes(caseB)) fail(scope, 'dimension rejection case missing');
    if (state.phase >= 5 && (!state.visibleText.includes(caseC) || state.visibleText.split('HTTP 400 =').length !== 3)) fail(scope, 'independent rejection cases incomplete');
  }
  if (state.phase === state.finalPhase) {
    const phoneNeedles = state.scene === 'request'
      ? lang === 'zh'
        ? ['下一问：', '裁切前选哪个 ≤4:1 候选网格？', '已接受 · 尺寸缺失 ✓ · 网格 = ?']
        : ['Next:', 'which ≤4:1 candidate before crop?', 'accepted · size absent ✓ · grid = ?']
      : null;
    const needles = width < 600 && phoneNeedles ? phoneNeedles : finalNeedles[state.scene]?.[lang] || [];
    for (const needle of needles) {
      if (!state.visibleText.includes(needle)) fail(scope, `missing final text ${needle}`);
    }
  }
}

const browser = await launch({ port: 0 });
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
      await waitFor(page, `document.querySelector('figure.viz')?.dataset.animationStep === '${STEP - 2}' && document.querySelector('.counter')?.textContent.includes('${String(STEP - 1).padStart(2, '0')} / ${String(TOTAL).padStart(2, '0')}')`);
      await waitFor(page, `(() => { const f=document.querySelector('figure.viz'); return f && f.dataset.animationPhase===f.dataset.animationFinalPhase; })()`);
      await page.press('ArrowRight');
    }
    await waitFor(page, `document.querySelector('figure.viz')?.dataset.animationStep === '${STEP - 1}' && document.querySelector('.counter')?.textContent.includes('${COUNTER}')${width < 600 ? " && document.querySelector('figure.viz svg')?.getAttribute('viewBox')?.startsWith('0 0 300 ')" : ''}`);
    if (reduced) await waitFor(page, `(() => { const f=document.querySelector('figure.viz'); return f && f.dataset.animationPhase===f.dataset.animationFinalPhase; })()`);
    const start = Date.now();
    while (Date.now() - start < 30000) {
      let state = await page.evaluate(stateExpression);
      if (!state) throw new Error('stage missing');
      if (!seen.has(state.phase)) await sleep(500);
      state = await page.evaluate(stateExpression);
      if (NEGATIVE && state.phase === state.finalPhase) {
        const needle = state.scene === 'request' && width < 600
          ? lang === 'zh' ? '裁切前选哪个 ≤4:1 候选网格？' : 'which ≤4:1 candidate before crop?'
          : finalNeedles[state.scene]?.[lang]?.[1];
        if (needle) state.visibleText = state.visibleText.replaceAll(needle, '[removed]');
      }
      if (!seen.has(state.phase)) {
        seen.add(state.phase);
        states.push(state);
        signatures.add([state.requestState, state.sourceCount, state.dimensions, state.normalized, state.visibleText].join('::'));
        checkState(scope, state, lang, width);
        if (!NEGATIVE && entry === 'direct' && !reduced && ((lang === 'en' && width === 1440) || (lang === 'zh' && width === 390))) {
          writeFileSync(`${OUT}s${STEP}-${scope}-p${state.phase}.png`, await page.screenshot());
        }
      }
      if (reduced ? seen.has(state.finalPhase) : seen.size === state.finalPhase + 1) break;
      await sleep(100);
    }
    const finalPhase = states.at(-1)?.finalPhase ?? 0;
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
    await page.setReducedMotion(true);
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
        mathCount:body.querySelectorAll('.katex').length, rawMath:visibleBody.textContent.includes('$$'), rawMarkdown:visibleBody.textContent.includes('**'), katexErrors:body.querySelectorAll('.katex-error').length,
        minStageFont:Math.min(...figures), captionOverflow:document.querySelector('.caption').scrollHeight-document.querySelector('.caption').clientHeight,
        heading:body.querySelector('h2')?.textContent, counter:document.querySelector('.counter')?.textContent.replace(/\\s+/g,' ').trim(),
        text:visibleBody.textContent.replace(/\\s+/g,' ').trim(),
      };
    })()`);
    if (record.expanded !== 'true' || !record.open || !record.focusInside) fail(scope, 'drawer identity or focus failed');
    if (record.counter !== COUNTER || !record.heading?.includes(lang === 'zh' ? `第 ${STEP} 步` : `Step ${STEP}`)) fail(scope, `wrong drawer: ${record.counter} ${record.heading}`);
    if (record.bodyOverflow > 1 || record.documentOverflow > 1 || record.captionOverflow > 1) fail(scope, `drawer overflow body=${record.bodyOverflow} page=${record.documentOverflow} caption=${record.captionOverflow}`);
    if (!record.mathCount || record.formulaOverflow.some((n) => n > 1) || record.mathOverflow.some((n) => n > 1) || record.tableOverflow.some((n) => n > 1)) fail(scope, 'formula or table overflow');
    if (record.rawMath || record.rawMarkdown || record.katexErrors || record.minStageFont < 10) fail(scope, `math=${record.rawMath}/${record.katexErrors} markdown=${record.rawMarkdown} font=${record.minStageFont}`);
    if (!record.text.includes('57ee4bc02f7374133b087ce653362c378c68421e') || !record.text.includes(lang === 'zh' ? '构造' : 'constructed')) fail(scope, 'drawer source or constructed-case boundary missing');
    const focusStart = await page.evaluate(`(() => {
      const panel=document.querySelector('#deep-panel'), items=[...panel.querySelectorAll('button:not(:disabled), a[href], [tabindex="0"]')];
      const r=panel.getBoundingClientRect();
      document.querySelector('.seg')?.focus();
      const backgroundContained=panel.contains(document.activeElement);
      items.at(-1)?.focus();
      return { backgroundContained, panelInsideViewport:r.left>=0 && r.top>=0 && r.right<=innerWidth+1 && r.bottom<=innerHeight+1,
        drawerWidth:r.width, drawerHeight:r.height, itemCount:items.length };
    })()`);
    await page.press('Tab');
    const forwardWrapped = await page.evaluate(`document.activeElement === document.querySelector('#deep-panel button.close')`);
    await page.press('Shift+Tab');
    const backwardWrapped = await page.evaluate(`(() => { const p=document.querySelector('#deep-panel'), items=[...p.querySelectorAll('button:not(:disabled), a[href], [tabindex="0"]')]; return document.activeElement===items.at(-1); })()`);
    writeFileSync(`${OUT}s${STEP}-${scope}.png`, await page.screenshot());
    await page.press('Escape');
    await waitFor(page, `document.querySelector('#deep-panel')?.open === false`);
    const closeRecord = await page.evaluate(`({ expanded:document.querySelector('button.deep')?.getAttribute('aria-expanded'), focusReturned:document.activeElement===document.querySelector('button.deep') })`);
    if (!focusStart.backgroundContained || !focusStart.panelInsideViewport || !forwardWrapped || !backwardWrapped || closeRecord.expanded !== 'false' || !closeRecord.focusReturned) {
      fail(scope, `drawer focus/modal failure ${JSON.stringify({ focusStart, forwardWrapped, backwardWrapped, closeRecord })}`);
    }
    deepEntries.push({ scope, ...record, focusStart, forwardWrapped, backwardWrapped, closeRecord });
  } catch (error) {
    fail(scope, error.stack || error.message);
  } finally {
    await page.close();
  }
}

async function seamEntry(lang, width, height) {
  const scope = `seam-${lang}-${width}`;
  const page = await browser.tab({ width, height, mobile: width < 600 });
  const states = [];
  try {
    await page.setReducedMotion(true);
    await page.goto(PREV_BASE);
    await page.evaluate(`localStorage.setItem('lang','${lang}'); localStorage.setItem('deep','0')`);
    await page.goto(`${PREV_BASE}?step=7`);
    await waitFor(page, `(() => { const f=document.querySelector('figure.viz'); return f && f.dataset.animationStep==='6' && f.dataset.animationPhase===f.dataset.animationFinalPhase && document.querySelector('.counter')?.textContent.includes('07 / 07'); })()`);
    const question = await page.evaluate(`document.querySelector('[data-response-next]')?.textContent || ''`);
    const recap = await page.evaluate(`document.querySelector('[data-response-recap]')?.textContent || ''`);
    const expectedQuestion = lang === 'zh'
      ? width < 600 ? '下一问：编辑路由不收尺寸，网格由谁决定？' : '下一问：/v1/images/edits 不收输出尺寸，网格由谁决定？'
      : width < 600 ? 'Next: /v1/images/edits · no size · grid?' : 'Next: /v1/images/edits rejects output dimensions. What sets its grid?';
    const expectedRecap = lang === 'zh' ? '3F+2 → ID → 有序输出 → 响应字段' : '3F+2 → IDs → ordered outputs → response fields';
    if (question !== expectedQuestion) fail(scope, `wrong Ch.40 question: ${question}, expected ${expectedQuestion}`);
    if (recap !== expectedRecap) fail(scope, `Ch.40 recap missing: ${recap}`);
    await page.setReducedMotion(false);
    await page.evaluate(`document.querySelector('a.chapter.next').click()`);
    await waitFor(page, `document.querySelector('figure.viz')?.dataset.animationStep === '0' && document.querySelector('.counter')?.textContent.includes('01 / 01')`);
    await waitFor(page, `(() => { const f=document.querySelector('figure.viz'), svg=f?.querySelector('svg'); return f && svg${width < 600 ? " && svg.getAttribute('viewBox')?.startsWith('0 0 300 ')" : ''} && [...svg.querySelectorAll('text')].some((el)=>/^(loops|循环)$/.test(el.textContent.trim())); })()`);
    await sleep(500);
    const first = await page.evaluate(stateExpression);
    states.push(first);
    checkState(`${scope}-entry`, first, lang, width);
    await waitFor(page, `(() => { const f=document.querySelector('figure.viz'); return f && f.dataset.animationPhase===f.dataset.animationFinalPhase; })()`);
    const last = await page.evaluate(stateExpression);
    states.push(last);
    checkState(`${scope}-final`, last, lang, width);
    if (first.phase === last.phase) fail(scope, `only one mechanism state: ${first.phase}`);
    seamEntries.push({ scope, question, recap, states });
    writeFileSync(`${OUT}${scope}.png`, await page.screenshot());
  } catch (error) {
    fail(scope, error.stack || error.message);
  } finally {
    await page.close();
  }
}

try {
  for (const lang of ['en', 'zh']) for (const width of [1440, 390]) {
    await stageEntry(lang, width, width < 600 ? 844 : 900);
    if (STEP > 1) await stageEntry(lang, width, width < 600 ? 844 : 900, false, 'previous');
  }
  for (const width of [360, 430]) {
    await stageEntry('zh', width, 844);
    if (STEP > 1) await stageEntry('zh', width, 844, false, 'previous');
  }
  await stageEntry('zh', 390, 844, true);
  for (const lang of ['en', 'zh']) for (const width of [1440, 360, 390, 430]) await deepEntry(lang, width, width < 600 ? 844 : 900);
  if (SEAM && STEP === 1) {
    await seamEntry('en', 1440, 900);
    await seamEntry('zh', 1440, 900);
    await seamEntry('zh', 390, 844);
  }
} finally {
  await browser.close();
}
const report = { step: STEP, total: TOTAL, counter: COUNTER, stageEntries, deepEntries, seamEntries, failures };
writeFileSync(`${OUT}report.json`, JSON.stringify(report, null, 2));
console.log(JSON.stringify({ step: STEP, entries: stageEntries.length + deepEntries.length + seamEntries.length,
  stageStates: stageEntries.reduce((sum, entry) => sum + entry.states.length, 0), deepStates: deepEntries.length,
  seamStates: seamEntries.reduce((sum, entry) => sum + entry.states.length, 0), failures }, null, 2));
if (NEGATIVE ? failures.length === 0 : failures.length > 0) process.exit(1);
