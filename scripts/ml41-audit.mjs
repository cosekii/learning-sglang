import { mkdirSync, writeFileSync } from 'node:fs';
import { launch, sleep } from './lib/browser.mjs';

const BASE = process.env.BASE || 'http://localhost:4968/learning-sglang/ml-sys/ch/41-weight-loading/';
const STEP = Number(process.env.STEP || '1');
const TOTAL_STEPS = 4;
const FINAL_PHASE = [4, 4, 7, 7][STEP - 1];
const OUT = new URL('../.bot/out/ml41-audit/', import.meta.url).pathname;
mkdirSync(OUT, { recursive: true });
const browser = await launch({ port: 0 });
const failures = [];
const stageEntries = [];
const deepEntries = [];
const fail = (scope, message) => failures.push(`${scope}: ${message}`);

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
      const style = getComputedStyle(node);
      if (style.display === 'none' || style.visibility === 'hidden' || +style.opacity < 0.05) return false;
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
    .map((r) => ({ text: r.text, left: r.left - sr.left, right: r.right - sr.right, top: r.top - sr.top, bottom: r.bottom - sr.bottom }));
  const overlaps = [];
  for (let i = 0; i < texts.length; i++) for (let j = i + 1; j < texts.length; j++) {
    const a = texts[i], b = texts[j];
    const x = Math.min(a.right, b.right) - Math.max(a.left, b.left);
    const y = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
    if (x > 1 && y > 1) overlaps.push([a.text, b.text, x, y]);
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
  const mechanism = [...fig.querySelectorAll('[data-checkpoint-tensor], [data-qkv-slot], [data-weight-total], [data-name-map], [data-destination-band], [data-routing-summary], [data-copy-source], [data-copy-band], [data-shape-check], [data-copy-summary], [data-copy-ledger], [data-forward-input], [data-forward-call], [data-forward-output], [data-forward-segment], [data-forward-return], [data-forward-attention]')].map((el) => ({
    kind: el.hasAttribute('data-checkpoint-tensor') ? 'tensor'
      : el.hasAttribute('data-qkv-slot') ? 'qkv'
      : el.hasAttribute('data-weight-total') ? 'total'
      : el.hasAttribute('data-name-map') ? 'mapping'
      : el.hasAttribute('data-destination-band') ? 'band'
      : el.hasAttribute('data-copy-source') ? 'source'
      : el.hasAttribute('data-copy-band') ? 'copy-band'
      : el.hasAttribute('data-shape-check') ? 'shape-check'
      : el.hasAttribute('data-copy-ledger') ? 'ledger'
      : el.hasAttribute('data-copy-summary') ? 'copy-summary'
      : el.hasAttribute('data-forward-input') ? 'forward-input'
      : el.hasAttribute('data-forward-call') ? 'forward-call'
      : el.hasAttribute('data-forward-output') ? 'forward-output'
      : el.hasAttribute('data-forward-segment') ? 'forward-segment'
      : el.hasAttribute('data-forward-return') ? 'forward-return'
      : el.hasAttribute('data-forward-attention') ? 'forward-attention' : 'summary',
    id: el.getAttribute('data-checkpoint-tensor') || el.getAttribute('data-name-map') || el.getAttribute('data-destination-band') || el.getAttribute('data-copy-source') || el.getAttribute('data-copy-band') || el.getAttribute('data-copy-ledger') || el.getAttribute('data-forward-input') || el.getAttribute('data-forward-call') || el.getAttribute('data-forward-output') || el.getAttribute('data-forward-segment'),
    state: el.getAttribute('data-state'), text: el.textContent.replace(/\\s+/g, ' ').trim(),
  }));
  const vars = new Set();
  for (const el of svg.querySelectorAll('*')) for (const name of ['fill', 'stroke']) {
    const match = (el.getAttribute(name) || '').match(/var\((--[^,)]+)\)/);
    if (match) vars.add(match[1]);
  }
  const undefinedVars = [...vars].filter((name) => !getComputedStyle(svg).getPropertyValue(name).trim());
  const controls = document.querySelector('.controls')?.getBoundingClientRect();
  const counter = document.querySelector('.counter')?.getBoundingClientRect();
  const captionEl = document.querySelector('.caption');
  const rotaryTop = texts.find((r) => r.text.includes('rotary_emb(positions, q, k)'))?.top;
  const returnTop = texts.find((r) => r.text.includes('forward_prepare_native'))?.top;
  return {
    rotaryTop, returnTop,
    phase: +fig.dataset.animationPhase,
    finalPhase: +fig.dataset.animationFinalPhase,
    counter: document.querySelector('.counter')?.textContent.replace(/\\s+/g, ' ').trim(),
    aria: svg.getAttribute('aria-label'),
    captionText: captionEl?.textContent.replace(/\\s+/g, ' ').trim(),
    captionOverflow: captionEl ? captionEl.scrollHeight - captionEl.clientHeight : null,
    visibleText: texts.map((r) => r.text).join(' | '),
    minFont: texts.length ? Math.min(...texts.map((r) => r.size)) : null,
    overflow, overlaps, footnoteCollisions, undefinedVars, mechanism,
    documentOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    controlsBottom: controls?.bottom,
    counterBottom: counter?.bottom,
    svgHeight: sr.height,
    documentHeight: document.documentElement.scrollHeight,
    viewportHeight: innerHeight,
  };
})()`;
new Function(stateExpression);
if (!stateExpression.includes('replace(/\\s+/g')) throw new Error('mechanism text whitespace guard drifted');

async function stageEntry(lang, width, height, entry, reduced = false) {
  const scope = `${STEP === 1 ? '' : `s${STEP}-`}${lang}-${width}-${entry}${reduced ? '-reduced' : ''}`;
  const page = await browser.tab({ width, height, mobile: width < 600, reducedMotion: reduced });
  const states = [];
  const signatures = new Set();
  try {
    const url = entry === 'initial' ? (STEP === 1 ? BASE : `${BASE}?step=${STEP - 1}`) : `${BASE}?step=${STEP}`;
    await page.goto(url);
    await page.evaluate(`localStorage.setItem('lang','${lang}'); localStorage.setItem('deep','0')`);
    await page.goto(url);
    await waitFor(page, `document.querySelector('figure.viz')?.dataset.animationStep === '${entry === 'initial' && STEP > 1 ? STEP - 2 : STEP - 1}'`);
    if (entry === 'initial' && STEP > 1) {
      await sleep(700);
      await page.press('ArrowRight');
    }
    await waitFor(page, `document.querySelector('figure.viz')?.dataset.animationStep === '${STEP - 1}'`);
    const seen = new Set();
    const started = Date.now();
    while (Date.now() - started < 20000) {
      let state = await page.evaluate(stateExpression);
      if (!state) throw new Error('missing figure');
      if (!seen.has(state.phase)) {
        await sleep(450);
        state = await page.evaluate(stateExpression);
        seen.add(state.phase);
        states.push(state);
        signatures.add(state.mechanism.map((m) => `${m.kind}:${m.id}:${m.state}:${m.text}`).join('|'));
        if (state.counter !== `${String(STEP).padStart(2, '0')} / ${String(TOTAL_STEPS).padStart(2, '0')}`) fail(scope, `counter ${state.counter}`);
        if (state.aria !== state.captionText) fail(scope, `ARIA/caption mismatch phase ${state.phase}`);
        for (const item of state.overflow) fail(scope, `phase ${state.phase} overflow ${JSON.stringify(item)}`);
        for (const item of state.overlaps) fail(scope, `phase ${state.phase} overlap ${JSON.stringify(item)}`);
        for (const item of state.footnoteCollisions) fail(scope, `phase ${state.phase} footnote collision ${JSON.stringify(item)}`);
        for (const name of state.undefinedVars) fail(scope, `undefined colour ${name}`);
        if (state.documentOverflow > 1 || state.captionOverflow > 1) fail(scope, `page=${state.documentOverflow} caption=${state.captionOverflow}`);
        if (state.minFont < 10) fail(scope, `phase ${state.phase} font ${state.minFont}`);
        if (width < 600 && (state.controlsBottom > height + 1 || state.counterBottom > height + 1)) {
          fail(scope, `controls below viewport controls=${state.controlsBottom} counter=${state.counterBottom} height=${height}`);
        }
        if (STEP === 1) {
          const visible = state.mechanism.filter((m) => m.kind === 'tensor' && m.state === 'visible');
          const expectedVisible = reduced ? 3 : Math.min(state.phase + 1, 3);
          if (visible.length !== expectedVisible) fail(scope, `phase ${state.phase} expected ${expectedVisible} visible tensors, got ${visible.length}`);
          const qkv = state.mechanism.find((m) => m.kind === 'qkv');
          const total = state.mechanism.find((m) => m.kind === 'total');
          const expectedQkv = reduced || state.phase >= 3 ? 'capacity-known' : 'waiting';
          const expectedTotal = reduced || state.phase >= 4 ? 'matched' : 'waiting';
          if (qkv?.state !== expectedQkv) fail(scope, `phase ${state.phase} qkv=${qkv?.state}, expected ${expectedQkv}`);
          if (total?.state !== expectedTotal) fail(scope, `phase ${state.phase} total=${total?.state}, expected ${expectedTotal}`);
          if (state.phase === 0 && !reduced) {
            if (visible.some((m) => m.id !== 'q')) fail(scope, 'negative control: K or V appeared before its phase');
            if (qkv?.state === 'capacity-known' || total?.state === 'matched') fail(scope, 'negative control: fused capacity or total matched too early');
          }
          if (state.phase === state.finalPhase) {
            for (const required of ['Q = 4 × K = 4 × V', '12,582,912 B', '6,291,456', '3,072', lang === 'zh' ? '不拆到多张 GPU' : 'no GPU split']) {
              if (!state.visibleText.includes(required)) fail(scope, `final missing ${required}`);
            }
          }
        } else if (STEP === 2) {
          const routed = state.mechanism.filter((m) => m.kind === 'mapping' && m.state === 'routed');
          const bands = state.mechanism.filter((m) => m.kind === 'band' && m.state === 'selected');
          const expectedRouted = reduced ? 3 : Math.min(state.phase + 1, 3);
          if (routed.length !== expectedRouted || bands.length !== expectedRouted) {
            fail(scope, `phase ${state.phase} expected ${expectedRouted} routes and bands, got ${routed.length}/${bands.length}`);
          }
          const summary = state.mechanism.find((m) => m.kind === 'summary');
          const expectedSummary = reduced || state.phase >= 4 ? 'routing-complete' : state.phase >= 3 ? 'bands-closed' : 'waiting';
          if (summary?.state !== expectedSummary) fail(scope, `phase ${state.phase} summary=${summary?.state}, expected ${expectedSummary}`);
          if (state.phase === 0 && !reduced && routed.some((m) => m.id !== 'q')) fail(scope, 'negative control: K or V routed before its phase');
          if (state.phase === state.finalPhase) {
            for (const required of ['q_proj.weight', 'k_proj.weight', 'v_proj.weight', 'qkv_proj.weight', 'LEGACY', 'stacked_params_mapping', 'weight_loader', 'LlamaAttention.load_weights', 'STANDARD_QKV_MAPPING', 'StackedParamsDispatch.try_load', 'try_load', 'both paths', 'shard q', 'shard k', 'shard v', '0–2,047', '2,048–2,559', '2,560–3,071', '3,072 rows']) {
              if (!state.visibleText.includes(required)) fail(scope, `final missing ${required}`);
            }
          }
        } else if (STEP === 3) {
          const cases = [
            { id: 'q', start: '0', end: '2,047', size: '2,048', values: '[1, 2, 3]' },
            { id: 'k', start: '2,048', end: '2,559', size: '512', values: '[4, 5, 6]' },
            { id: 'v', start: '2,560', end: '3,071', size: '512', values: '[7, 8, 9]' },
          ];
          const expectedSelected = reduced || state.phase > 0 ? Math.min(Math.floor(Math.max(state.phase - 1, 0) / 2) + 1, 3) : 0;
          const expectedCopied = reduced ? 3 : Math.min(Math.floor(state.phase / 2), 3);
          const sources = state.mechanism.filter((m) => m.kind === 'source' && m.state !== 'waiting');
          const bands = state.mechanism.filter((m) => m.kind === 'copy-band' && m.state !== 'waiting');
          const copiedSources = state.mechanism.filter((m) => m.kind === 'source' && m.state === 'copied');
          const copiedBands = state.mechanism.filter((m) => m.kind === 'copy-band' && m.state === 'copied');
          const copiedLedger = state.mechanism.filter((m) => m.kind === 'ledger' && m.state === 'copied');
          if (sources.length !== expectedSelected || bands.length !== expectedSelected) fail(scope, `phase ${state.phase} selected ${sources.length}/${bands.length}, expected ${expectedSelected}`);
          if (copiedSources.length !== expectedCopied || copiedBands.length !== expectedCopied || copiedLedger.length !== expectedCopied) {
            fail(scope, `phase ${state.phase} copied ${copiedSources.length}/${copiedBands.length}/${copiedLedger.length}, expected ${expectedCopied}`);
          }
          const check = state.mechanism.find((m) => m.kind === 'shape-check');
          const expectedCheck = state.phase === 7 ? 'mismatch' : state.phase === 0 ? 'idle' : state.phase % 2 === 1 ? 'checking' : 'copying';
          if (check?.state !== expectedCheck) fail(scope, `phase ${state.phase} check=${check?.state}, expected ${expectedCheck}`);
          const summary = state.mechanism.find((m) => m.kind === 'copy-summary');
          const expectedSummary = state.phase >= 6 ? 'all-copied' : 'copying';
          if (summary?.state !== expectedSummary) fail(scope, `phase ${state.phase} copy summary=${summary?.state}`);
          if (state.phase < 7 && state.visibleText.includes('K_bad')) fail(scope, `phase ${state.phase} bad K entered the successful sequence`);
          if (state.phase === 0 && !reduced && (expectedSelected !== 0 || expectedCopied !== 0 || state.visibleText.includes('qkv[0,0:3] = [1, 2, 3]'))) {
            fail(scope, 'negative control: copy or destination marker appeared before its phase');
          }
          for (const [index, item] of cases.entries()) {
            if (state.phase === index * 2 + 1 && !state.visibleText.includes(`narrow(0, ${item.start}, ${item.size})`)) {
              fail(scope, `phase ${state.phase} missing ${item.id} narrow and shape check`);
            }
            if (state.phase === index * 2 + 2 && !state.visibleText.includes(`qkv[${item.start},0:3] = ${item.values}`)) {
              fail(scope, `phase ${state.phase} missing ${item.id} copied marker`);
            }
          }
          if (state.phase === state.finalPhase) {
            for (const required of ['[1, 2, 3]', '[4, 5, 6]', '[7, 8, 9]', 'qkv[0,0:3]', 'qkv[2,048,0:3]', 'qkv[2,560,0:3]', 'K_bad', '511', '512', 'AssertionError', 'copy_']) {
              if (!state.visibleText.includes(required)) fail(scope, `final missing ${required}`);
            }
          }
        } else {
          const output = state.mechanism.find((m) => m.kind === 'forward-output');
          const expectedOutput = reduced || state.phase >= 1 ? 'computed' : 'waiting';
          if (output?.state !== expectedOutput) fail(scope, `phase ${state.phase} forward output=${output?.state}, expected ${expectedOutput}`);
          const segments = state.mechanism.filter((m) => m.kind === 'forward-segment');
          const expectedCount = reduced ? 3 : Math.min(Math.max(state.phase - 1, 0), 3);
          if (segments.length !== expectedCount) fail(scope, `phase ${state.phase} forward segments=${segments.length}, expected ${expectedCount}`);
          for (const segment of segments) {
            const index = { q: 0, k: 1, v: 2 }[segment.id];
            const expectedState = reduced || state.phase >= 7 ? 'consumed'
              : state.phase >= 6 ? 'returned'
              : state.phase >= 5 ? (segment.id === 'v' ? 'unchanged' : 'rotated')
              : 'split';
            if (segment.state !== expectedState) fail(scope, `phase ${state.phase} ${segment.id}=${segment.state}, expected ${expectedState}`);
            if (index === undefined) fail(scope, `unknown forward segment ${segment.id}`);
          }
          const returned = state.mechanism.find((m) => m.kind === 'forward-return');
          const expectedReturn = reduced || state.phase >= 6 ? 'returned' : 'waiting';
          if (returned?.state !== expectedReturn) fail(scope, `phase ${state.phase} return=${returned?.state}, expected ${expectedReturn}`);
          const attention = state.mechanism.find((m) => m.kind === 'forward-attention');
          const expectedAttention = reduced || state.phase >= 7 ? 'consumed' : 'waiting';
          if (attention?.state !== expectedAttention) fail(scope, `phase ${state.phase} attention=${attention?.state}, expected ${expectedAttention}`);
          if (state.phase < 2 && segments.length) fail(scope, 'negative control: split outputs appeared before split');
          if (state.phase < 5 && segments.some((m) => m.state === 'rotated' || m.state === 'unchanged')) fail(scope, 'negative control: RoPE result appeared before its phase');
          if (state.phase < 5 && state.visibleText.includes('rotary_emb(positions, q, k)')) fail(scope, 'negative control: rotary call appeared before its phase');
          if (state.phase >= 5 && (state.rotaryTop === undefined || state.returnTop === undefined || state.rotaryTop >= state.returnTop)) {
            fail(scope, `phase ${state.phase} rotary/return order rotary=${state.rotaryTop} return=${state.returnTop}`);
          }
          if (state.phase < 7 && state.visibleText.includes('attention output')) fail(scope, 'negative control: attention output appeared before its consumer phase');
          if (state.phase === state.finalPhase) {
            for (const required of ['hidden_states', '[3,072×2,048]', lang === 'zh' ? 'feature = 一个数' : 'feature = one number', 'qkv_proj(hidden_states)', '3,072', 'q = qkv[0:2,048]', 'k = qkv[2,048:2,560]', 'v = qkv[2,560:3,072]', 'rotary_emb(positions, q, k)', 'return q', 'attn(q', 'forward_batch', 'attention output', lang === 'zh' ? '本章结束' : 'Chapter closes']) {
              if (!state.visibleText.includes(required)) fail(scope, `final missing ${required}`);
            }
            for (const id of ['q', 'k', 'v']) {
              const segment = segments.find((m) => m.id === id);
              if (segment?.state !== 'consumed') fail(scope, `final ${id} was not consumed by attention`);
            }
          }
        }
        if (state.phase === state.finalPhase) writeFileSync(`${OUT}${scope}-final.png`, await page.screenshot());
      }
      if (seen.has(FINAL_PHASE) || (reduced && seen.size)) break;
      await sleep(80);
    }
    if (!reduced && seen.size !== FINAL_PHASE + 1) fail(scope, `expected ${FINAL_PHASE + 1} phases, got ${[...seen]}`);
    if (reduced && (!seen.has(FINAL_PHASE) || states.length !== 1)) fail(scope, 'reduced motion did not land directly on final phase');
    const reducedRequired = STEP === 1 ? 'Q = 4 × K = 4 × V' : STEP === 2 ? '3,072 rows' : STEP === 3 ? 'K_bad' : 'attention output';
    if (signatures.size < (reduced ? 1 : FINAL_PHASE + 1) || (reduced && !states[0].visibleText.includes(reducedRequired))) {
      fail(scope, 'mechanism evidence did not change or reduced final lost records');
    }
    stageEntries.push({ scope, lang, width, height, entry, reduced, mechanismChanges: signatures.size, states });
  } catch (error) {
    fail(scope, error.stack || error.message);
  } finally {
    await page.close();
  }
}

async function deepEntry(lang, width, height) {
  const scope = `deep-${STEP === 1 ? '' : `s${STEP}-`}${lang}-${width}`;
  const page = await browser.tab({ width, height, mobile: width < 600 });
  try {
    await page.goto(`${BASE}?step=${STEP}`);
    await page.evaluate(`localStorage.setItem('lang','${lang}'); localStorage.setItem('deep','0')`);
    await page.goto(`${BASE}?step=${STEP}`);
    await waitFor(page, `(() => { const f = document.querySelector('figure.viz'); return f && f.dataset.animationPhase === f.dataset.animationFinalPhase; })()`);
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
      const mathNodes = [...body.querySelectorAll('.katex')];
      const mathOverflow = mathNodes.map((el) => {
        const r = el.getBoundingClientRect();
        return Math.max(br.left - r.left, r.right - br.right, 0);
      });
      const tableOverflow = [...body.querySelectorAll('table')].map((el) => {
        const r = el.getBoundingClientRect();
        return Math.max(br.left - r.left, r.right - br.right, 0);
      });
      const caption = document.querySelector('.caption');
      const visibleBody = body.cloneNode(true);
      visibleBody.querySelectorAll('.katex-mathml').forEach((el) => el.remove());
      return {
        expanded: document.querySelector('button.deep')?.getAttribute('aria-expanded'),
        open: panel.open,
        focusInside: panel.contains(document.activeElement),
        bodyOverflow: body.scrollWidth - body.clientWidth,
        documentOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        formulaOverflow, mathOverflow, mathCount: mathNodes.length, tableOverflow,
        rawMath: visibleBody.textContent.includes('$$') || visibleBody.textContent.includes(String.fromCharCode(92, 91)) || visibleBody.textContent.includes(String.fromCharCode(92, 93)),
        katexErrors: body.querySelectorAll('.katex-error').length,
        minStageFont: Math.min(...figures),
        captionOverflow: caption.scrollHeight - caption.clientHeight,
        heading: body.querySelector('h2')?.textContent,
        counter: document.querySelector('.counter')?.textContent.replace(/\\s+/g, ' ').trim(),
      };
    })()`);
    if (record.expanded !== 'true' || !record.open || !record.focusInside) fail(scope, 'drawer identity or focus failed');
    if (record.counter !== `${String(STEP).padStart(2, '0')} / ${String(TOTAL_STEPS).padStart(2, '0')}` || !record.heading?.includes(lang === 'zh' ? `第 ${STEP} 步` : `Step ${STEP}`)) fail(scope, `wrong drawer step: ${record.counter} ${record.heading}`);
    if (record.bodyOverflow > 1 || record.documentOverflow > 1 || record.captionOverflow > 1) fail(scope, `drawer overflow body=${record.bodyOverflow} page=${record.documentOverflow} caption=${record.captionOverflow}`);
    if (!record.mathCount || record.formulaOverflow.some((n) => n > 1) || record.mathOverflow.some((n) => n > 1) || record.tableOverflow.some((n) => n > 1)) fail(scope, 'formula or table overflow');
    if (record.rawMath || record.katexErrors) fail(scope, 'raw math or KaTeX error');
    if (record.minStageFont < 10) fail(scope, `drawer-open stage font ${record.minStageFont}`);
    await page.press('Tab');
    const tabInside = await page.evaluate(`document.querySelector('#deep-panel').contains(document.activeElement)`);
    if (!tabInside) fail(scope, 'Tab escaped drawer');
    writeFileSync(`${OUT}${scope}.png`, await page.screenshot());
    await page.press('Escape');
    await waitFor(page, `!document.querySelector('#deep-panel')?.open && document.activeElement?.classList.contains('deep')`);
    const closed = await page.evaluate(`(() => ({ open: document.querySelector('#deep-panel')?.open, focusReturned: document.activeElement?.classList.contains('deep') }))()`);
    if (closed.open || !closed.focusReturned) fail(scope, 'Escape or focus return failed');
    deepEntries.push({ scope, lang, width, height, ...record, tabInside, closed });
  } catch (error) {
    fail(scope, error.stack || error.message);
  } finally {
    await page.close();
  }
}

try {
  for (const config of [
    { lang: 'en', width: 1440, height: 900, entry: 'direct' },
    { lang: 'en', width: 1440, height: 900, entry: 'initial' },
    { lang: 'zh', width: 1440, height: 900, entry: 'direct' },
    { lang: 'zh', width: 1440, height: 900, entry: 'initial' },
    { lang: 'zh', width: 360, height: 844, entry: 'direct' },
    { lang: 'zh', width: 360, height: 844, entry: 'initial' },
    { lang: 'zh', width: 390, height: 844, entry: 'direct' },
    { lang: 'zh', width: 390, height: 844, entry: 'initial' },
    { lang: 'zh', width: 430, height: 844, entry: 'direct' },
    { lang: 'zh', width: 430, height: 844, entry: 'initial' },
    { lang: 'en', width: 360, height: 844, entry: 'direct' },
    { lang: 'en', width: 390, height: 844, entry: 'direct' },
    { lang: 'en', width: 430, height: 844, entry: 'direct' },
    { lang: 'en', width: 1440, height: 900, entry: 'direct', reduced: true },
    { lang: 'zh', width: 390, height: 844, entry: 'direct', reduced: true },
  ]) await stageEntry(config.lang, config.width, config.height, config.entry, !!config.reduced);
  for (const lang of ['en', 'zh']) for (const width of [1440, 360, 390, 430]) await deepEntry(lang, width, width === 1440 ? 900 : 844);
} finally {
  await browser.close();
}

const stageStateCount = stageEntries.reduce((sum, entry) => sum + entry.states.length, 0);
const report = {
  stageEntryCount: stageEntries.length,
  stageStateCount,
  reducedStates: stageEntries.filter((entry) => entry.reduced).reduce((sum, entry) => sum + entry.states.length, 0),
  deepEntryCount: deepEntries.length,
  census: { M: stageEntries.every((entry) => entry.reduced || entry.mechanismChanges === FINAL_PHASE + 1) ? 1 : 0, S: 0, F: 0, X: stageEntries.some((entry) => !entry.reduced && entry.mechanismChanges !== FINAL_PHASE + 1) ? 1 : 0 },
  minDesktopFont: Math.min(...stageEntries.filter((entry) => entry.width === 1440).flatMap((entry) => entry.states.map((state) => state.minFont))),
  minPhoneFont: Math.min(...stageEntries.filter((entry) => entry.width < 600).flatMap((entry) => entry.states.map((state) => state.minFont))),
  maxPhoneControlsBottom: Math.max(...stageEntries.filter((entry) => entry.width < 600).flatMap((entry) => entry.states.map((state) => state.controlsBottom))),
  stageEntries, deepEntries, failures,
};
writeFileSync(`${OUT}${STEP === 1 ? 'report.json' : `report-s${STEP}.json`}`, JSON.stringify(report, null, 2));
console.log(JSON.stringify({ ...report, stageEntries: stageEntries.length, deepEntries: deepEntries.length }, null, 2));
if (failures.length) process.exitCode = 1;
