import { mkdirSync, writeFileSync } from 'node:fs';
import { launch, sleep } from './lib/browser.mjs';

const BASE = process.env.BASE || 'http://localhost:4889/learning-sglang/ml-sys/ch/33-block-diffusion/';
const OUT = process.env.OUT || new URL('../.bot/out/ml193-audit/', import.meta.url).pathname;
const STEPS = (process.env.STEPS || '1,2,3,4,5,6,7,8').split(',').map(Number);
const FAST = process.env.FAST === '1';
const REQUEST = process.env.NEGATIVE === '1' ? 'missing-r0' : 'r0';
const FINAL = { 1: 8, 2: 8, 3: 11, 4: 10, 5: 4, 6: 12, 7: 5, 8: 5 };
mkdirSync(OUT, { recursive: true });
const browser = await launch({ port: 0 });
const failures = [];
const stageEntries = [];
const deepEntries = [];
const fail = (scope, message) => failures.push(`${scope}: ${message}`);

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
    for (let node = el; node; node = node.parentElement) {
      const style = getComputedStyle(node);
      if (style.display === 'none' || style.visibility === 'hidden' || +style.opacity < 0.05) return false;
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
  const overflow = texts.filter((r) => r.text !== 'loops' && r.text !== '循环').filter((r) => r.left < sr.left - 1 || r.right > sr.right + 1 || r.top < sr.top - 1 || r.bottom > sr.bottom + 1)
    .map((r) => ({ text: r.text, left: r.left - sr.left, right: r.right - sr.right, top: r.top - sr.top, bottom: r.bottom - sr.bottom }));
  const overlaps = [];
  for (let i = 0; i < texts.length; i++) for (let j = i + 1; j < texts.length; j++) {
    const a = texts[i], b = texts[j];
    const x = Math.min(a.right, b.right) - Math.max(a.left, b.left);
    const y = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
    if (x > 1 && y > 1) overlaps.push([a.text, b.text, x, y]);
  }
  const cardOverflow = [];
  for (const group of fig.querySelectorAll('[data-map-token], [data-logits-row], [data-unmask-position], [data-kv-slot], [data-commit-token]')) {
    if (!shown(group)) continue;
    const card = group.querySelector('rect')?.getBoundingClientRect();
    if (!card) continue;
    for (const el of group.querySelectorAll('text')) {
      if (!shown(el)) continue;
      const r = el.getBoundingClientRect();
      const outside = Math.max(card.left - r.left, r.right - card.right, card.top - r.top, r.bottom - card.bottom);
      if (outside > 1) cardOverflow.push({ text: el.textContent.trim(), outside });
    }
  }
  const footnoteCollisions = [];
  const shapes = [...svg.querySelectorAll('rect, path, line, circle, polygon, polyline, ellipse')].filter(shown).map((el) => el.getBoundingClientRect());
  for (const el of [...svg.querySelectorAll('text.footnote')].filter(shown)) {
    const a = el.getBoundingClientRect();
    for (const b of shapes) {
      const x = Math.min(a.right, b.right) - Math.max(a.left, b.left);
      const y = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
      if (x > 1 && y > 1) footnoteCollisions.push({ text: el.textContent.trim(), x, y });
    }
  }
  const mechanism = [...fig.querySelectorAll('[data-map-stage], [data-map-token], [data-map-output], [data-dllm-module], [data-mask-input], [data-attention-row], [data-cache-read], [data-request-record], [data-forward-batch], [data-logits-row], [data-selection-card], [data-kv-slot], [data-commit-token], [data-request-output]')].filter(shown).map((el) => ({
    kind: el.attributes[0]?.name,
    mapStage: el.getAttribute('data-map-stage'),
    mapState: el.getAttribute('data-map-state'),
    mapToken: el.getAttribute('data-map-token'),
    mapValue: el.getAttribute('data-map-value'),
    mapOutput: el.getAttribute('data-map-output'),
    fill: el.querySelector('rect') ? getComputedStyle(el.querySelector('rect')).fill : null,
    stroke: el.querySelector('rect') ? getComputedStyle(el.querySelector('rect')).stroke : null,
    maskInput: el.getAttribute('data-mask-input'),
    attentionRow: el.getAttribute('data-attention-row'),
    requestOutput: el.getAttribute('data-request-output'),
    request: el.getAttribute('data-request-record'),
    forward: el.getAttribute('data-forward-batch'),
    selection: el.getAttribute('data-selection-state'),
    commit: el.querySelector('[data-commit-state]')?.getAttribute('data-commit-state'),
    kv: el.querySelector('[data-kv-value]')?.textContent,
    text: el.textContent.replace(/\\s+/g, ' ').trim(),
  }));
  const vars = new Set();
  for (const el of svg.querySelectorAll('*')) for (const name of ['fill', 'stroke']) {
    const match = (el.getAttribute(name) || '').match(/var\\((--[^,)]+)\\)/);
    if (match) vars.add(match[1]);
  }
  const undefinedVars = [...vars].filter((name) => !getComputedStyle(svg).getPropertyValue(name).trim());
  const controls = document.querySelector('.controls')?.getBoundingClientRect();
  const captionEl = document.querySelector('.caption');
  const caption = captionEl?.getBoundingClientRect();
  return {
    phase: +fig.dataset.animationPhase,
    finalPhase: +fig.dataset.animationFinalPhase,
    counter: document.querySelector('.counter')?.textContent.replace(/\\s+/g, ' ').trim(),
    aria: svg.getAttribute('aria-label')?.replace(/\\s+/g, ' ').trim(),
    captionText: captionEl?.textContent.replace(/\\s+/g, ' ').trim(),
    captionOverflow: captionEl ? captionEl.scrollHeight - captionEl.clientHeight : null,
    visibleText: texts.map((r) => r.text).join(' | '),
    minFont: texts.length ? Math.min(...texts.map((r) => r.size)) : null,
    overflow, overlaps, cardOverflow, footnoteCollisions, undefinedVars, mechanism,
    documentOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    controlsBottom: controls?.bottom,
    captionTop: caption?.top,
    captionBottom: caption?.bottom,
    svgHeight: sr.height,
    documentHeight: document.documentElement.scrollHeight,
    viewportHeight: innerHeight,
  };
})()`;
new Function(stateExpression);
if (!stateExpression.includes('replace(/\\s+/g')) throw new Error('mechanism whitespace guard drifted');

function checkMechanism(step, state, scope) {
  const text = state.visibleText;
  if (text.includes('check_finished = true')) fail(scope, 'false check_finished return value remains');
  if (step === 1) {
    for (const value of ['block =', 'bN =', 'mask =', 'forward =', 'EOS =', 'decode =']) {
      if (!text.includes(value)) fail(scope, `plain map definition missing: ${value}`);
    }
    const stages = state.mechanism.filter((m) => m.mapStage);
    if (stages.map((m) => m.mapStage).join(',') !== 'SETUP,SCHEDULE,DECODE,OUTPUT') fail(scope, 'chapter map order drifted');
    const expectedStage = state.phase === 0 ? null : state.phase === 1 ? 'SETUP' : state.phase === 2 ? 'SCHEDULE' : state.phase < 8 ? 'DECODE' : 'OUTPUT';
    const current = stages.filter((m) => m.mapState === 'current').map((m) => m.mapStage);
    if (current.join(',') !== (expectedStage || '')) fail(scope, `wrong current map stage ${current} at phase ${state.phase}`);
    const tokens = state.mechanism.filter((m) => m.mapToken !== null);
    if (state.phase === 0 && tokens.length !== 0) fail(scope, 'block exists before setup');
    if (state.phase > 0 && tokens.length !== 4) fail(scope, `expected four map tokens at phase ${state.phase}`);
    const order = [1, 3, 0, 2];
    const candidates = ['A', 'EOS', 'B', 'C'];
    const revealed = state.phase < 3 ? [] : order.slice(0, Math.min(4, state.phase - 2));
    for (const token of tokens) {
      const index = Number(token.mapToken);
      const expected = revealed.includes(index) ? candidates[index] : 'mask_id';
      if (token.mapValue !== expected) fail(scope, `map token b${index}=${token.mapValue}, expected ${expected}`);
    }
    if (state.phase >= 2 && !(text.includes('p0, p1 = saved prompt work') || text.includes('p0、p1 = 已存 prompt 工作') || text.includes('p0,p1 · reread') || text.includes('p0,p1 · 重读'))) fail(scope, 'schedule prompt identity missing');
    if (state.phase === 7 && !(text.includes('5 forwards') || text.includes('5 次前向'))) fail(scope, 'five-forward map total missing');
    if (state.phase === state.finalPhase) {
      if (!state.mechanism.some((m) => m.mapOutput === 'complete') || !text.includes('r0.output_ids = [A, EOS]')) fail(scope, 'final map output missing');
      if (!(text.includes('B and C not appended') || text.includes('B 和 C 未加入'))) fail(scope, 'map skipped-output boundary missing');
      const outputStage = stages.find((m) => m.mapStage === 'OUTPUT');
      const revealedToken = tokens.find((m) => m.mapValue !== 'mask_id');
      if (outputStage?.stroke === revealedToken?.stroke) fail(scope, 'current-job and revealed-token colours are not distinct');
    }
  } else if (step === 2) {
    if (state.phase === state.finalPhase) {
      if (!text.includes('forward_batch.input_ids = [mask_id × 4]')) fail(scope, 'setup current input missing');
      if (state.mechanism.filter((m) => m.maskInput !== null).length !== 4) fail(scope, 'setup did not produce four mask inputs');
      for (const value of ['b0', 'b1', 'b2', 'b3']) if (!text.includes(value)) fail(scope, `setup lost ${value} from the opening map`);
      for (const value of ['config.py', 'scheduler.py', 'schedule_batch.py', 'forward_batch_info.py', 'flashinfer_backend.py', 'algorithm/low_confidence.py']) {
        if (!text.includes(value)) fail(scope, `setup module missing ${value}`);
      }
    }
  } else if (step === 3) {
    if (state.phase === state.finalPhase) {
      if (!text.includes('4 × (2 + 4) = 24')) fail(scope, 'schedule attention account missing');
      if (!(text.includes('CACHED KV') || text.includes('缓存 KV')) || !(text.includes('CURRENT BLOCK') || text.includes('当前块'))) fail(scope, 'schedule cached/current identities missing');
      if (state.mechanism.filter((m) => m.attentionRow !== null).length !== 4) fail(scope, 'schedule did not rebuild four query rows');
    }
  } else if (step === 4) {
    if (!text.includes('r0')) fail(scope, 'decode overview lost request r0');
    if (state.phase === state.finalPhase) {
      if (!text.includes('4 + 1 = 5')) fail(scope, 'decode overview forward count missing');
      if (state.mechanism.filter((m) => m.selection).length !== 4) fail(scope, 'decode overview does not retain four cards');
      if (!text.includes('b1') || !text.includes('b3')) fail(scope, 'decode overview uses inconsistent position IDs');
    }
  } else if (step === 5) {
    if (!text.includes(`${REQUEST} · prefix_len = 2`) || !(text.includes('current input = 4') || text.includes('当前输入 = 4')) || !text.includes('output_ids = []')) {
      fail(scope, `phase ${state.phase} request continuity row missing`);
    }
    for (const value of ['b0', 'b1', 'b2', 'b3']) if (!text.includes(value)) fail(scope, `missing ${value}`);
    if (!(text.includes('vocabulary scores') || text.includes('词表分数'))) fail(scope, 'plain logits definition missing');
    if (state.phase >= 1 && !text.includes('EOS =')) fail(scope, `EOS definition missing at phase ${state.phase}`);
    if (state.phase === state.finalPhase) {
      for (const value of ['A', 'EOS', 'B', 'C', '0.72', '0.91', '0.63', '0.84']) {
        if (!text.includes(value)) fail(scope, `final candidate value ${value} missing`);
      }
    }
  } else if (step === 6) {
    if (!text.includes(`${REQUEST} · prefix_len = 2`) || !(text.includes('current input = 4') || text.includes('当前输入 = 4')) || !text.includes('output_ids = []')) {
      fail(scope, `phase ${state.phase} request continuity row missing`);
    }
    if (!text.includes('ForwardBatch')) fail(scope, 'ForwardBatch / output ownership missing');
    const cards = state.mechanism.filter((m) => m.selection);
    if (state.phase === state.finalPhase) {
      if (cards.length !== 4 || cards.some((m) => m.selection !== 'revealed')) fail(scope, 'not every card revealed in final phase');
      if (!text.includes('b1 → b3 → b0 → b2') || !/A[,、]\s*EOS[,、]\s*B[,、]\s*C/.test(text)) fail(scope, 'final order or completed block missing');
    }
  } else if (step === 7) {
    if (!text.includes(`${REQUEST} · prefix_len = 2`) || !(text.includes('current input = 4') || text.includes('当前输入 = 4')) || !text.includes('output_ids = []')) {
      fail(scope, `phase ${state.phase} request continuity row missing`);
    }
    if (state.phase === 0 && !(text.includes('not written by r0') || text.includes('r0 尚未写入'))) fail(scope, 'unwritten initial slot state missing');
    const slots = state.mechanism.filter((m) => m.kv);
    if (slots.length !== 4) fail(scope, `expected four KV slots, got ${slots.length}`);
    if (state.phase === state.finalPhase) {
      if (slots.some((m) => m.kv !== 'v5')) fail(scope, 'final KV values are not v5');
      if (!text.includes('5 × 4 = 20')) fail(scope, '20-update account missing');
    }
  } else if (step === 8) {
    if (!text.includes('batch.reqs[0] = r0') || !text.includes('prefix_len = 2') || !text.includes('current input = 4')) {
      fail(scope, `phase ${state.phase} output-processor request identity missing`);
    }
    const output = state.mechanism.find((m) => m.requestOutput !== null)?.text || '';
    if (state.phase < 2 && output) fail(scope, 'request output committed too early');
    if (state.phase === 2 && !output.includes('r0.output_ids = [A]')) fail(scope, 'A did not append to r0');
    if ((state.phase === 3 || state.phase === state.finalPhase) && !output.includes('r0.output_ids = [A, EOS]')) fail(scope, 'EOS did not append to r0');
    if (state.phase === 4 && !text.includes('release_kv_cache(r0)')) fail(scope, 'release did not target r0');
    if (state.phase === state.finalPhase) {
      for (const value of ['finished_len = 2', 'FINISH_MATCHED_TOKEN', 'stream_output([r0])', 'max_new_tokens = 4']) {
        if (!text.includes(value)) fail(scope, `final streamed result missing ${value}`);
      }
      if (!(text.includes('2 committed') || text.includes('2 个已提交')) || !(text.includes('2 skipped') || text.includes('2 个跳过'))) {
        fail(scope, 'final committed or skipped count missing');
      }
    }
  }
}

async function stageEntry(step, lang, width, height, entry, reduced = false) {
  const scope = `s${step}-${lang}-${width}-${entry}${reduced ? '-reduced' : ''}`;
  const page = await browser.tab({ width, height, mobile: width < 600, reducedMotion: reduced });
  const states = [];
  const signatures = new Set();
  try {
    const startStep = entry === 'previous' ? step - 1 : step;
    const url = `${BASE}?step=${startStep}`;
    await page.goto(url);
    await page.evaluate(`localStorage.setItem('lang','${lang}'); localStorage.setItem('deep','0')`);
    await page.goto(url);
    await waitFor(page, `document.querySelector('figure.viz')?.dataset.animationStep === '${startStep - 1}'`);
    if (entry === 'previous') {
      if (step === 4) {
        const previous = await page.evaluate(stateExpression);
        if (!previous.visibleText.includes('r0')) fail(scope, 'Step 3 lost r0 before the Step 4 seam');
      }
      await sleep(250);
      await page.press('ArrowRight');
    }
    await waitFor(page, `document.querySelector('figure.viz')?.dataset.animationStep === '${step - 1}'`);
    const seen = new Set();
    const started = Date.now();
    while (Date.now() - started < 22000) {
      let state = await page.evaluate(stateExpression);
      if (!state) throw new Error('missing figure');
      if (!seen.has(state.phase)) {
        await sleep(180);
        state = await page.evaluate(stateExpression);
        seen.add(state.phase);
        states.push(state);
        signatures.add(JSON.stringify(state.mechanism));
        const expectedCounter = `${String(step).padStart(2, '0')} / 08`;
        if (state.counter !== expectedCounter) fail(scope, `counter ${state.counter}, expected ${expectedCounter}`);
        if (state.aria !== state.captionText) fail(scope, `ARIA/caption mismatch phase ${state.phase}`);
        for (const item of state.overflow) fail(scope, `phase ${state.phase} SVG overflow ${JSON.stringify(item)}`);
        for (const item of state.overlaps) fail(scope, `phase ${state.phase} text overlap ${JSON.stringify(item)}`);
        for (const item of state.cardOverflow) fail(scope, `phase ${state.phase} card text overflow ${JSON.stringify(item)}`);
        for (const item of state.footnoteCollisions) fail(scope, `phase ${state.phase} footnote collision ${JSON.stringify(item)}`);
        for (const name of state.undefinedVars) fail(scope, `undefined colour ${name}`);
        if (state.documentOverflow > 1 || state.captionOverflow > 1) fail(scope, `page=${state.documentOverflow} caption=${state.captionOverflow}`);
        if (state.minFont < 10) fail(scope, `phase ${state.phase} font ${state.minFont}`);
        if (width < 600 && state.controlsBottom > height) fail(scope, `controls below viewport ${state.controlsBottom}>${height}`);
        checkMechanism(step, state, scope);
        if ((lang === 'en' && (width === 1440 || width === 390) && entry === 'direct') || (lang === 'zh' && width === 390 && entry === 'direct')) {
          writeFileSync(`${OUT}${scope}-p${state.phase}.png`, await page.screenshot());
        }
      }
      if (state.phase === state.finalPhase) break;
      await sleep(90);
    }
    const expectedStates = reduced ? 1 : FINAL[step] + 1;
    if (seen.size !== expectedStates || !seen.has(FINAL[step])) fail(scope, `phase coverage ${[...seen]}, expected ${expectedStates}`);
    if (!reduced && signatures.size < 2) fail(scope, 'static mechanism');
    if (reduced && !states[0]?.mechanism.length) fail(scope, 'reduced final mechanism missing');
    stageEntries.push({ scope, step, lang, width, height, entry, reduced, mechanismChanges: signatures.size, states });
  } catch (error) {
    fail(scope, error.stack || error.message);
  } finally {
    await page.close();
  }
}

async function deepEntry(step, lang, width, height) {
  const scope = `deep-s${step}-${lang}-${width}`;
  const page = await browser.tab({ width, height, mobile: width < 600, reducedMotion: true });
  try {
    const url = `${BASE}?step=${step}`;
    await page.goto(url);
    await page.evaluate(`localStorage.setItem('lang','${lang}'); localStorage.setItem('deep','0')`);
    await page.goto(url);
    await waitFor(page, `(() => { const f = document.querySelector('figure.viz'); return f?.dataset.animationStep === '${step - 1}' && f.dataset.animationPhase === f.dataset.animationFinalPhase; })()`);
    await page.press('D');
    await waitFor(page, `document.querySelector('#deep-panel')?.open === true`);
    const record = await page.evaluate(`(() => {
      const panel = document.querySelector('#deep-panel');
      const body = document.querySelector('.deep-body');
      const br = body.getBoundingClientRect();
      const figures = [...document.querySelectorAll('figure.viz svg text')].filter((el) => getComputedStyle(el).display !== 'none').map((el) => {
        const ctm = el.getScreenCTM();
        return parseFloat(getComputedStyle(el).fontSize) * (ctm ? Math.hypot(ctm.b, ctm.d) : 1);
      });
      const formulaOverflow = [...body.querySelectorAll('.katex-display')].map((el) => el.scrollWidth - el.clientWidth);
      const mathOverflow = [...body.querySelectorAll('.katex')].map((el) => {
        const r = el.getBoundingClientRect();
        return Math.max(br.left - r.left, r.right - br.right, 0);
      });
      const tableOverflow = [...body.querySelectorAll('table')].map((el) => {
        const r = el.getBoundingClientRect();
        return Math.max(br.left - r.left, r.right - br.right, 0);
      });
      const caption = document.querySelector('.caption');
      return {
        expanded: document.querySelector('button.deep')?.getAttribute('aria-expanded'),
        open: panel.open,
        focusInside: panel.contains(document.activeElement),
        bodyOverflow: body.scrollWidth - body.clientWidth,
        documentOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        formulaOverflow, mathOverflow, mathCount: body.querySelectorAll('.katex').length, tableOverflow,
        rawMath: body.textContent.includes('$$') || body.textContent.includes(String.fromCharCode(92, 91)) || body.textContent.includes(String.fromCharCode(92, 93)),
        katexErrors: body.querySelectorAll('.katex-error').length,
        minStageFont: Math.min(...figures),
        captionOverflow: caption.scrollHeight - caption.clientHeight,
        heading: body.querySelector('h2')?.textContent,
        text: body.textContent.replace(/\\s+/g, ' ').trim(),
      };
    })()`);
    if (record.expanded !== 'true' || !record.open || !record.focusInside) fail(scope, 'drawer identity or focus failed');
    if (record.bodyOverflow > 1 || record.documentOverflow > 1 || record.captionOverflow > 1) fail(scope, `drawer overflow body=${record.bodyOverflow} page=${record.documentOverflow} caption=${record.captionOverflow}`);
    if (!record.mathCount || record.formulaOverflow.some((n) => n > 1) || record.mathOverflow.some((n) => n > 1) || record.tableOverflow.some((n) => n > 1)) fail(scope, 'formula or table overflow');
    if (record.rawMath || record.katexErrors) fail(scope, 'raw math or KaTeX error');
    if (record.minStageFont < 10) fail(scope, `drawer-open stage font ${record.minStageFont}`);
    if (!record.heading.includes(String(step)) || !record.text.includes('r0')) fail(scope, 'wrong deep section or missing r0');
    writeFileSync(`${OUT}${scope}.png`, await page.screenshot());
    await page.press('Escape');
    await waitFor(page, `!document.querySelector('#deep-panel')?.open && document.activeElement?.classList.contains('deep')`);
    deepEntries.push({ scope, step, lang, width, height, ...record });
  } catch (error) {
    fail(scope, error.stack || error.message);
  } finally {
    await page.close();
  }
}

try {
  for (const step of STEPS) {
    const configs = FAST ? [
      { lang: 'en', width: 1440, height: 900, entry: 'direct' },
      { lang: 'en', width: 390, height: 844, entry: 'direct' },
      { lang: 'en', width: 390, height: 844, entry: 'direct', reduced: true },
      { lang: 'zh', width: 390, height: 844, entry: 'direct' },
      { lang: 'zh', width: 390, height: 844, entry: 'direct', reduced: true },
    ] : [
      { lang: 'en', width: 1440, height: 900, entry: 'direct' },
      { lang: 'en', width: 1440, height: 900, entry: 'previous' },
      { lang: 'zh', width: 1440, height: 900, entry: 'direct' },
      { lang: 'zh', width: 1440, height: 900, entry: 'previous' },
      { lang: 'zh', width: 360, height: 844, entry: 'direct' },
      { lang: 'zh', width: 360, height: 844, entry: 'previous' },
      { lang: 'zh', width: 390, height: 844, entry: 'direct' },
      { lang: 'zh', width: 390, height: 844, entry: 'previous' },
      { lang: 'zh', width: 430, height: 844, entry: 'direct' },
      { lang: 'zh', width: 430, height: 844, entry: 'previous' },
      { lang: 'en', width: 360, height: 844, entry: 'direct' },
      { lang: 'en', width: 390, height: 844, entry: 'direct' },
      { lang: 'en', width: 430, height: 844, entry: 'direct' },
      { lang: 'en', width: 390, height: 844, entry: 'direct', reduced: true },
      { lang: 'en', width: 1440, height: 900, entry: 'direct', reduced: true },
      { lang: 'zh', width: 390, height: 844, entry: 'direct', reduced: true },
    ];
    for (const config of configs) {
      if (step === 1 && config.entry === 'previous') continue;
      await stageEntry(step, config.lang, config.width, config.height, config.entry, !!config.reduced);
    }
    if (!FAST) for (const lang of ['en', 'zh']) for (const width of [1440, 360, 390, 430]) {
      await deepEntry(step, lang, width, width === 1440 ? 900 : 844);
    }
  }
} finally {
  await browser.close();
}

const stageStates = stageEntries.reduce((sum, entry) => sum + entry.states.length, 0);
const report = { steps: STEPS, stageEntries, deepEntries, stageStates, failures };
writeFileSync(`${OUT}report.json`, JSON.stringify(report, null, 2));
console.log(JSON.stringify({ steps: STEPS, stageEntries: stageEntries.length, stageStates, deepEntries: deepEntries.length, failures }, null, 2));
if (failures.length) process.exitCode = 1;
