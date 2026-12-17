import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { launch, sleep } from './lib/browser.mjs';

const CHAPTER = Number(process.env.CHAPTER || 19);
const SLUG = process.env.SLUG || '19-chunk-scan-gae';
const BASE = process.env.BASE || `http://localhost:4321/learning-sglang/ml-sys/ch/${SLUG}/`;
const STEP = Number(process.env.STEP || 4);
const AUDIT = process.env.AUDIT || 'ml238-audit';
const OUT = fileURLToPath(new URL(`../.bot/out/${AUDIT}/`, import.meta.url));
mkdirSync(OUT, { recursive: true });
const browser = await launch({ port: 0 });
const failures = [];
const stageEntries = [];
const deepEntries = [];
const fail = (scope, message) => failures.push(`${scope}: ${message}`);
const urlFor = (step) => `${BASE}?step=${step}`;

async function waitFor(page, expression, timeout = 15000) {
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
    for (let node = el; node && node !== svg; node = node.parentElement) {
      const s = getComputedStyle(node);
      if (s.display === 'none' || s.visibility === 'hidden' || +s.opacity < 0.05) return false;
    }
    const s = getComputedStyle(svg);
    return s.display !== 'none' && s.visibility !== 'hidden' && +s.opacity >= 0.05;
  };
  const sr = svg.getBoundingClientRect();
  const texts = [...svg.querySelectorAll('text')].filter((el) => shown(el) && !el.classList.contains('loops')).map((el) => {
    const r = el.getBoundingClientRect();
    const ctm = el.getScreenCTM();
    return { text: el.textContent.trim(), left: r.left, right: r.right, top: r.top, bottom: r.bottom,
      size: parseFloat(getComputedStyle(el).fontSize) * (ctm ? Math.hypot(ctm.b, ctm.d) : 1) };
  });
  const overflow = texts.filter((r) => r.left < sr.left - 1 || r.right > sr.right + 1 || r.top < sr.top - 1 || r.bottom > sr.bottom + 1)
    .map((r) => ({ text: r.text, left: r.left - sr.left, right: r.right - sr.right, top: r.top - sr.top, bottom: r.bottom - sr.bottom }));
  const overlaps = [];
  for (let i = 0; i < texts.length; i++) for (let j = i + 1; j < texts.length; j++) {
    const a = texts[i], b = texts[j];
    const x = Math.min(a.right, b.right) - Math.max(a.left, b.left);
    const y = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
    if (x > 1 && y > 1) overlaps.push([a.text, b.text, x, y]);
  }
  const cells = [...fig.querySelectorAll('[data-shared-w], [data-chunk-input], [data-chunk-output]')].filter(shown).map((el) => ({
    kind: el.hasAttribute('data-shared-w') ? 'w' : el.hasAttribute('data-chunk-input') ? 'input' : 'output',
    key: el.getAttribute('data-shared-w') || el.getAttribute('data-chunk-input') || el.getAttribute('data-chunk-output'),
    value: Number(el.tagName.toLowerCase() === 'text' ? el.textContent : el.parentElement?.querySelector('text')?.textContent),
  }));
  const swatches = [...fig.querySelectorAll('[data-colour-swatch]')].filter(shown).map((el) => el.getAttribute('data-colour-swatch'));
  const costCards = [...fig.querySelectorAll('[data-cost-card]')].filter(shown).map((el) => el.getAttribute('data-cost-card'));
  const visibleAttribute = (selector, name) => {
    const el = fig.querySelector(selector);
    return el && shown(el) ? el.getAttribute(name) : null;
  };
  const finalBars = [...fig.querySelectorAll('[data-final-bar]')].filter(shown).map((el) => ({
    kind: el.getAttribute('data-final-bar'),
    width: el.getBoundingClientRect().width,
    trackWidth: el.previousElementSibling?.getBoundingClientRect().width || 0,
  }));
  const vars = new Set();
  for (const el of svg.querySelectorAll('*')) for (const name of ['fill', 'stroke']) {
    const match = (el.getAttribute(name) || '').match(/var\\((--[^,)]+)/);
    if (match) vars.add(match[1]);
  }
  const undefinedVars = [...vars].filter((name) => !getComputedStyle(svg).getPropertyValue(name).trim());
  const captionEl = document.querySelector('.caption');
  const controls = document.querySelector('.controls')?.getBoundingClientRect();
  return {
    step: +fig.dataset.animationStep + 1,
    phase: +fig.dataset.animationPhase,
    finalPhase: +fig.dataset.animationFinalPhase,
    counter: document.querySelector('.counter')?.textContent.replace(/\\s+/g, ' ').trim(),
    aria: svg.getAttribute('aria-label'),
    captionText: captionEl?.textContent.replace(/\\s+/g, ' ').trim(),
    captionOverflow: captionEl ? captionEl.scrollHeight - captionEl.clientHeight : null,
    visibleText: texts.map((r) => r.text).join(' | '),
    minFont: texts.length ? Math.min(...texts.map((r) => r.size)) : null,
    smallFonts: texts.filter((r) => r.size < 10).map((r) => ({ text: r.text, size: r.size })),
    overflow, overlaps, undefinedVars, cells, swatches, costCards, finalBars,
    localScans: fig.querySelector('[data-local-scans]')?.getAttribute('data-local-scans') || null,
    nextMechanism: visibleAttribute('[data-next-chapter-mechanism]', 'data-next-chapter-mechanism'),
    nextQuestion: visibleAttribute('[data-next-chapter-question]', 'data-next-chapter-question'),
    actorLossConsumer: visibleAttribute('[data-actor-loss-consumer]', 'data-actor-loss-consumer'),
    defaultMatch: visibleAttribute('[data-default-match]', 'data-default-match'),
    shapePanels: [...fig.querySelectorAll('[data-shape-panel]')].filter(shown).map((el) => el.getAttribute('data-shape-panel')),
    documentOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    controlsBottom: controls?.bottom,
    svgHeight: sr.height,
    documentHeight: document.documentElement.scrollHeight,
    viewportHeight: innerHeight,
  };
})()`;
new Function(stateExpression);

function checkState(scope, state, width, height) {
  const expectedCounter = `${String(STEP).padStart(2, '0')} / ${String(CHAPTER === 20 ? 8 : 6).padStart(2, '0')}`;
  if (state.counter !== expectedCounter) fail(scope, `counter ${state.counter}, expected ${expectedCounter}`);
  if (state.aria !== state.captionText) fail(scope, `ARIA/caption mismatch in phase ${state.phase}`);
  for (const item of state.overflow) fail(scope, `phase ${state.phase} SVG overflow ${JSON.stringify(item)}`);
  for (const item of state.overlaps) fail(scope, `phase ${state.phase} text overlap ${JSON.stringify(item)}`);
  for (const name of state.undefinedVars) fail(scope, `undefined colour ${name}`);
  if (state.documentOverflow > 1 || state.captionOverflow > 1) fail(scope, `page=${state.documentOverflow} caption=${state.captionOverflow}`);
  if (state.minFont < 10) fail(scope, `phase ${state.phase} font ${JSON.stringify(state.smallFonts)}`);
  if (width < 600 && state.controlsBottom > height + 1) fail(scope, `controls below viewport ${state.controlsBottom}>${height}`);
}

const W = [[1, 0.5, 0.25, 0.125], [0, 1, 0.5, 0.25], [0, 0, 1, 0.5], [0, 0, 0, 1]];
const INPUT = [[1, 2, 3, 4], [5, 6, 7, 8]];
const OUTPUT = INPUT.map((row) => W.map((weights) => weights.reduce((sum, weight, k) => sum + row[k] * weight, 0)));
if (JSON.stringify(OUTPUT) !== JSON.stringify([[3.25, 4.5, 5, 4], [10.75, 11.5, 11, 8]])) throw new Error('Audit matrix arithmetic drifted');

function checkStep4(scope, state, width) {
  const count = (kind) => state.cells.filter((cell) => cell.kind === kind).length;
  const expectedW = state.phase >= 1 ? 16 : 0;
  if (count('w') !== expectedW) fail(scope, `phase ${state.phase}: ${count('w')} shared-W cells, expected ${expectedW}`);
  if (width < 600) {
    const first = '[1,2,3,4] @ Wᵀ → [3.25,4.5,5,4]';
    const second = '[5,6,7,8] @ Wᵀ → [10.75,11.5,11,8]';
    if (state.phase >= 2 && !state.visibleText.includes('[1,2,3,4] @ Wᵀ →')) fail(scope, 'chunk 0 phone input/equation missing');
    if (state.phase >= 2 && !state.visibleText.includes('[5,6,7,8] @ Wᵀ →')) fail(scope, 'chunk 1 phone input/equation missing');
    if (state.phase < 3 && state.visibleText.includes('[3.25,4.5,5,4]')) fail(scope, 'negative control: chunk 0 phone output appeared early');
    if (state.phase < 4 && state.visibleText.includes('[10.75,11.5,11,8]')) fail(scope, 'negative control: chunk 1 phone output appeared early');
    if (state.phase >= 3 && !state.visibleText.includes(first)) fail(scope, 'chunk 0 phone matrix result missing');
    if (state.phase >= 4 && !state.visibleText.includes(second)) fail(scope, 'chunk 1 phone matrix result missing');
  } else {
    const expectedInput = state.phase >= 2 ? 8 : 0;
    const expectedOutput = state.phase >= 4 ? 8 : state.phase >= 3 ? 4 : 0;
    if (count('input') !== expectedInput) fail(scope, `phase ${state.phase}: ${count('input')} input cells, expected ${expectedInput}`);
    if (count('output') !== expectedOutput) fail(scope, `phase ${state.phase}: ${count('output')} output cells, expected ${expectedOutput}`);
    if (state.phase === 0 && count('output')) fail(scope, 'negative control: local output appeared before W and inputs');
  }
  if (state.phase >= 1) for (const cell of state.cells.filter((cell) => cell.kind === 'w')) {
    const [r, c] = cell.key.split(',').map(Number);
    if (cell.value !== W[r][c]) fail(scope, `W[${r},${c}]=${cell.value}, expected ${W[r][c]}`);
  }
  if (state.phase >= 2) for (const cell of state.cells.filter((cell) => cell.kind === 'input')) {
    const [r, c] = cell.key.split(',').map(Number);
    if (cell.value !== INPUT[r][c]) fail(scope, `input[${r},${c}]=${cell.value}, expected ${INPUT[r][c]}`);
  }
  for (const cell of state.cells.filter((cell) => cell.kind === 'output')) {
    const [r, c] = cell.key.split(',').map(Number);
    if (cell.value !== OUTPUT[r][c]) fail(scope, `output[${r},${c}]=${cell.value}, expected ${OUTPUT[r][c]}`);
  }
  if (state.phase === state.finalPhase) {
    for (const text of ['[1,2,3,4] @ Wᵀ → [3.25,4.5,5,4]', '[5,6,7,8] @ Wᵀ → [10.75,11.5,11,8]']) {
      if (!state.visibleText.includes(text)) fail(scope, `missing matrix equation ${text}`);
    }
    if (!/4 × 4, not 8 × 8|4×4，不是 8×8/.test(state.visibleText)) fail(scope, 'shared C×C / not-8×8 boundary missing');
    if (!/no second copy|没有第二份/.test(state.visibleText)) fail(scope, 'no-per-chunk-copy boundary missing');
    if (state.localScans !== '2') fail(scope, `local scan count ${state.localScans}, expected 2`);
    for (const swatch of ['w', 'local']) if (!state.swatches.includes(swatch)) fail(scope, `missing ${swatch} colour swatch`);
    if (!/orange = local L|橙 = 局部 L/.test(state.visibleText)) fail(scope, 'local-output colour legend missing');
  }
}

function checkStep6(scope, state) {
  const expectedCards = state.phase >= 2 ? 3 : state.phase >= 1 ? 2 : state.phase >= 0 ? 1 : 0;
  if (state.costCards.length !== expectedCards) fail(scope, `phase ${state.phase}: ${state.costCards.length} cost cards, expected ${expectedCards}`);
  if (state.phase < 2 && state.costCards.includes('CHUNK-SCAN')) fail(scope, 'negative control: Chunk-Scan costs appeared before phase 2');
  if (state.phase >= 2) {
    if (!state.costCards.includes('CHUNK-SCAN')) fail(scope, 'Chunk-Scan cost card missing');
    if (!/time O\(TC\)|时间 O\(TC\)/.test(state.visibleText)) fail(scope, 'O(TC) time missing');
    if (!/space O\(T\+C²\)|空间 O\(T\+C²\)/.test(state.visibleText)) fail(scope, 'O(T+C²) space missing');
    if (!state.visibleText.includes('196,608')) fail(scope, 'evaluated space terms missing');
    if (!/512 − 1 = 511|511 carries|511 次传递/.test(state.visibleText)) fail(scope, '511 boundary carries missing');
  }
  if (state.phase < 4 && state.nextMechanism) fail(scope, 'negative control: next-chapter matrix link appeared early');
  if (state.phase === 3) for (const bar of state.finalBars) {
    const expected = bar.kind === 'serial' ? 5.935994 / 6 : 0.018390 / 6;
    if (!bar.trackWidth || Math.abs(bar.width / bar.trackWidth - expected) > 0.002) fail(scope, `${bar.kind} bar scale ${bar.width}/${bar.trackWidth}, expected ${expected}`);
  }
  if (state.phase === state.finalPhase) {
    if (state.nextMechanism !== 'deltas_flat @ M') fail(scope, `next-chapter mechanism ${state.nextMechanism}`);
    if (!state.visibleText.includes('Ch. 20 Step 6')) fail(scope, 'Ch. 20 Step 6 locator missing');
    if (!/same local-matrix mechanism|same local matrix|同一局部矩阵/.test(state.visibleText)) fail(scope, 'local-matrix mechanism wording missing');
    if (state.actorLossConsumer !== '8/8') fail(scope, `actor-loss consumer ${state.actorLossConsumer}, expected 8/8`);
    if (!/actor loss/.test(state.visibleText) || !state.visibleText.includes('Ch. 8 Step 4')) fail(scope, 'same-type actor-loss interface missing');
    if (!/NEW CONSUMER SKETCH|new interface sketch|新增(消费者|接口)示意/.test(state.visibleText)) fail(scope, 'new consumer sketch label missing');
    if (!/no Ch\. 8 records|不写入 Ch\. 8/.test(state.visibleText)) fail(scope, 'Ch. 8 record-isolation boundary missing');
    if (!/same GAE ≠ same (full )?training|GAE 相同不等于(完整)?训练/.test(state.visibleText)) fail(scope, 'GAE versus full-training boundary missing');
    if (!/T\/C = 131,072\/256 = 512/.test(state.visibleText)) fail(scope, '512 chunk-count derivation missing');
    if (!/cost growth|成本增长/.test(state.visibleText) || !/512.*C².*TC/.test(state.visibleText)) fail(scope, 'plain Big-O explanation or TC derivation missing');
    if (state.nextQuestion !== 'variable-length-gae') fail(scope, `next-chapter question ${state.nextQuestion}`);
    if (!/O\(TC\)/.test(state.captionText) || !/O\(T\+C²\)/.test(state.captionText)) fail(scope, 'caption does not close both complexity terms');
  }
}

function checkStep8(scope, state) {
  const expectedPanels = state.phase >= 2 ? ['direct', 'default'] : state.phase >= 1 ? ['direct'] : [];
  if (JSON.stringify(state.shapePanels) !== JSON.stringify(expectedPanels)) fail(scope, `phase ${state.phase}: shape panels ${JSON.stringify(state.shapePanels)}, expected ${JSON.stringify(expectedPanels)}`);
  if (state.phase < 3 && state.defaultMatch) fail(scope, 'negative control: matching advantages appeared before phase 3');
  if (state.phase >= 3 && state.defaultMatch !== '9') fail(scope, `default match ${state.defaultMatch}, expected 9`);
  if (state.phase < 4 && state.actorLossConsumer) fail(scope, 'negative control: actor-loss consumer appeared before phase 4');
  if (state.phase !== state.finalPhase) return;
  if (state.actorLossConsumer !== '9') fail(scope, `actor-loss consumer ${state.actorLossConsumer}, expected 9`);
  for (const pattern of [/9 advantages → actor loss|9 个优势分 → actor loss/, /Ch\. 8 Step 4/, /→ gradient →/, /weight update|权重更新/]) {
    if (!pattern.test(state.visibleText)) fail(scope, `consumer chain missing ${pattern}`);
  }
  if (!/NEW CONSUMER SKETCH|new sketch|新增消费者示意|新增示意/.test(state.visibleText)) fail(scope, 'new consumer sketch label missing');
  if (!/no Ch\. 8 records|不写入 Ch\. 8/.test(state.visibleText)) fail(scope, 'Ch. 8 record-isolation boundary missing');
  if (!/same GAE ≠ same training|GAE 相同不等于训练相同/.test(state.visibleText)) fail(scope, 'GAE versus training boundary missing');
  if (!/same inputs \+ recurrence|输入和递推相同/.test(state.visibleText)) fail(scope, 'shared-input and recurrence account missing');
  if (!/gradient|梯度/.test(state.captionText) || !/weight update|更新权重/.test(state.captionText)) fail(scope, 'caption does not reach gradient and weight update');
}

async function stageEntry(lang, width, height, entry, reduced = false) {
  const scope = `s${STEP}-${lang}-${width}-${entry}${reduced ? '-reduced' : ''}`;
  const page = await browser.tab({ width, height, mobile: width < 600, reducedMotion: reduced });
  const states = [];
  try {
    const direct = entry === 'direct';
    const startStep = direct ? STEP : STEP - 1;
    const url = urlFor(startStep);
    await page.goto(url);
    await page.evaluate(`localStorage.setItem('lang','${lang}'); localStorage.setItem('deep','0')`);
    await page.goto(url);
    await waitFor(page, `document.querySelector('figure.viz')?.dataset.animationStep === '${startStep - 1}'`);
    if (!direct) {
      await sleep(250);
      await page.press('ArrowRight');
    }
    await waitFor(page, `document.querySelector('figure.viz')?.dataset.animationStep === '${STEP - 1}'`);
    const seen = new Set();
    const started = Date.now();
    while (Date.now() - started < 20000) {
      let state = await page.evaluate(stateExpression);
      if (!state) throw new Error('missing figure');
      if (state.step !== STEP) throw new Error(`wrong step ${state.step}`);
      if (!seen.has(state.phase)) {
        await sleep(450);
        state = await page.evaluate(stateExpression);
        seen.add(state.phase);
        states.push(state);
        checkState(scope, state, width, height);
        if (CHAPTER === 19 && STEP === 4) checkStep4(scope, state, width);
        if (CHAPTER === 19 && STEP === 6) checkStep6(scope, state);
        if (CHAPTER === 20 && STEP === 8) checkStep8(scope, state);
        if (state.phase === state.finalPhase) {
          if (lang === 'zh' && width === 390 && entry === 'direct' && !reduced) {
            writeFileSync(`${OUT}step${STEP}-zh-390-direct-final.png`, await page.screenshot());
          }
          break;
        }
      }
    }
    const expectedPhases = reduced ? [4] : [0, 1, 2, 3, 4];
    if ([4, 6, 8].includes(STEP) && JSON.stringify([...seen]) !== JSON.stringify(expectedPhases)) fail(scope, `phases ${JSON.stringify([...seen])}, expected ${expectedPhases}`);
    stageEntries.push({ scope, lang, width, entry, reduced, states });
  } catch (error) {
    fail(scope, error.stack || String(error));
  } finally {
    await page.close();
  }
}

async function deepEntry(lang, width) {
  const scope = `s${STEP}-${lang}-${width}-deep`;
  const height = width < 600 ? 844 : 900;
  const page = await browser.tab({ width, height, mobile: width < 600, reducedMotion: true });
  try {
    await page.goto(urlFor(STEP));
    await page.evaluate(`localStorage.setItem('lang','${lang}'); localStorage.setItem('deep','0')`);
    await page.goto(urlFor(STEP));
    await waitFor(page, `document.querySelector('figure.viz')?.dataset.animationStep === '${STEP - 1}'`);
    await page.evaluate(`document.querySelector('button.deep')?.click()`);
    await waitFor(page, `document.querySelector('button.deep')?.getAttribute('aria-expanded') === 'true'`);
    const state = await page.evaluate(`(() => {
      const body = document.querySelector('.deep-body');
      const panel = document.querySelector('#deep-panel');
      const bodyRect = body.getBoundingClientRect();
      const outside = [...body.querySelectorAll('.katex-display, table')].map((el) => {
        const r = el.getBoundingClientRect();
        return { kind: el.tagName, left: r.left - bodyRect.left, right: r.right - bodyRect.right };
      }).filter((r) => r.left < -1 || r.right > 1);
      return {
        expanded: document.querySelector('button.deep')?.getAttribute('aria-expanded'),
        panelOpen: !!panel,
        focusInside: panel?.contains(document.activeElement),
        bodyOverflow: body.scrollWidth - body.clientWidth,
        documentOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        outside,
        text: body.innerText.replace(/\\s+/g, ' ').trim(),
      };
    })()`);
    if (!state.expanded || !state.panelOpen || !state.focusInside) fail(scope, `drawer state ${JSON.stringify(state)}`);
    if (state.bodyOverflow > 1 || state.documentOverflow > 1 || state.outside.length) fail(scope, `drawer overflow ${JSON.stringify(state)}`);
    if (CHAPTER === 19 && STEP === 4) {
      for (const text of ['GAE_EXAMPLE_MATRIX_LOCAL', '8×8', 'W ⊤', '10.75']) {
        if (!state.text.includes(text)) fail(scope, `deep matrix fact missing ${text}`);
      }
    }
    if (CHAPTER === 19 && STEP === 6) {
      for (const text of ['O(TC)', 'deltas_flat @ M', 'Ch. 20 Step 6', '196,608', 'Ch. 8 Step 4']) {
        if (!state.text.includes(text)) fail(scope, `deep complexity or consumer fact missing ${text}`);
      }
      if (!/actor.loss/.test(state.text)) fail(scope, 'deep actor-loss interface missing');
    }
    if (CHAPTER === 20 && STEP === 8) {
      for (const text of ['actor loss', 'Ch. 8 Step 4']) {
        if (!state.text.includes(text)) fail(scope, `deep consumer fact missing ${text}`);
      }
      if (!/gradient|梯度/.test(state.text) || !/weight update|权重更新/.test(state.text)) fail(scope, 'deep gradient or weight-update consumer missing');
      if (!/same GAE|Matching GAE|GAE 输出相同|GAE 相同/.test(state.text) || !/training|训练/.test(state.text)) fail(scope, 'deep GAE versus training boundary missing');
    }
    deepEntries.push({ scope, lang, width, ...state });
  } catch (error) {
    fail(scope, error.stack || String(error));
  } finally {
    await page.close();
  }
}

for (const [lang, width, entry, reduced] of [
  ['en', 1440, 'direct', false], ['en', 1440, 'previous', false],
  ['zh', 1440, 'direct', false], ['zh', 1440, 'previous', false],
  ['zh', 360, 'direct', false], ['zh', 360, 'previous', false],
  ['zh', 390, 'direct', false], ['zh', 390, 'previous', false],
  ['zh', 430, 'direct', false], ['zh', 430, 'previous', false],
  ['en', 360, 'direct', false], ['en', 390, 'direct', false],
  ['en', 430, 'direct', false], ['en', 430, 'previous', false],
  ['en', 1440, 'direct', true], ['zh', 390, 'direct', true],
]) await stageEntry(lang, width, width < 600 ? 844 : 900, entry, reduced);
for (const lang of ['en', 'zh']) for (const width of [1440, 360, 390, 430]) await deepEntry(lang, width);

await browser.close();
const report = { chapter: CHAPTER, step: STEP, stageEntries, deepEntries, failures };
writeFileSync(`${OUT}step${STEP}.json`, JSON.stringify(report, null, 2));
console.log(JSON.stringify({ chapter: CHAPTER, step: STEP, stageEntries: stageEntries.length, stageStates: stageEntries.reduce((n, entry) => n + entry.states.length, 0), deepStates: deepEntries.length, failures }, null, 2));
if (failures.length) process.exit(1);
