import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { launch, sleep } from './lib/browser.mjs';

const BASE = process.env.BASE || 'http://localhost:4321/learning-sglang/ml-sys/ch/35-duoattention/';
const OUT = fileURLToPath(new URL('../.bot/out/ml35-audit/', import.meta.url));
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

const stateExpression = `(() => { try {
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
  const texts = [...svg.querySelectorAll('text')].filter(shown).map((el) => {
    const r = el.getBoundingClientRect();
    const ctm = el.getScreenCTM();
    return { text: el.textContent.replace(/\\s+/g, ' ').trim(), left: r.left, right: r.right, top: r.top, bottom: r.bottom,
      size: parseFloat(getComputedStyle(el).fontSize) * (ctm ? Math.hypot(ctm.b, ctm.d) : 1) };
  });
  const layoutTexts = texts.filter((r) => r.text !== 'loops' && r.text !== '循环');
  const overflow = layoutTexts.filter((r) => r.left < sr.left - 1 || r.right > sr.right + 1 || r.top < sr.top - 1 || r.bottom > sr.bottom + 1)
    .map((r) => ({ text: r.text, left: r.left - sr.left, right: r.right - sr.right, top: r.top - sr.top, bottom: r.bottom - sr.bottom }));
  const overlaps = [];
  for (let i = 0; i < layoutTexts.length; i++) for (let j = i + 1; j < layoutTexts.length; j++) {
    const a = layoutTexts[i], b = layoutTexts[j];
    const x = Math.min(a.right, b.right) - Math.max(a.left, b.left);
    const y = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
    if (x > 1 && y > 1) overlaps.push([a.text, b.text, x, y]);
  }
  const cells = [...fig.querySelectorAll('[data-step4-cell]')].map((el) => ({ id: el.dataset.step4Cell, state: el.dataset.step4State }));
  const chunks = [...fig.querySelectorAll('[data-step4-chunk]')].map((el) => ({
    id: el.dataset.step4Chunk,
    state: el.dataset.step4ChunkState,
    cache: [...fig.querySelectorAll('[data-step4-cache="' + el.dataset.step4Chunk + '"]')].filter((cell) => cell.dataset.cached === 'true').map((cell) => Number(cell.dataset.position)),
  }));
  const step5 = ['retrieval', 'streaming'].map((kind) => {
    const cells = [...fig.querySelectorAll('[data-step5-head="' + kind + '"]')];
    if (cells.length) return {
      kind,
      cache: cells.filter((cell) => ['read', 'cached'].includes(cell.dataset.step5State)).map((cell) => Number(cell.dataset.position)),
      read: cells.filter((cell) => cell.dataset.step5State === 'read').map((cell) => Number(cell.dataset.position)),
      pruned: cells.filter((cell) => cell.dataset.step5State === 'pruned').map((cell) => Number(cell.dataset.position)),
    };
    const panel = fig.querySelector('[data-step5-phone="' + kind + '"]');
    const list = (value) => value ? value.split(',').map(Number) : [];
    return panel ? { kind, cache: list(panel.dataset.cache), read: list(panel.dataset.read), pruned: list(panel.dataset.pruned) } : { kind, missing: true };
  });
  const step5Flows = [...fig.querySelectorAll('[data-step5-flow]')].map((el) => ({ name: el.dataset.step5Flow, state: el.dataset.state }));
  const vars = new Set();
  for (const el of svg.querySelectorAll('*')) for (const name of ['fill', 'stroke']) {
    const match = (el.getAttribute(name) || '').match(/var\\((--[^,)]+)/);
    if (match) vars.add(match[1]);
  }
  const undefinedVars = [...vars].filter((name) => !getComputedStyle(svg).getPropertyValue(name).trim());
  const controls = document.querySelector('.controls')?.getBoundingClientRect();
  const buttonRow = document.querySelector('.controls .buttons');
  const controlGap = buttonRow ? parseFloat(getComputedStyle(buttonRow).columnGap) || 0 : 0;
  const controlItems = buttonRow ? [...buttonRow.querySelectorAll('button, a')].filter((el) => el.getBoundingClientRect().width).map((el) => {
    const r = el.getBoundingClientRect();
    return { text: el.textContent.replace(/\\s+/g, ' ').trim(), width: r.width, left: r.left, right: r.right, top: r.top, bottom: r.bottom };
  }) : [];
  const controlRows = [...new Set(controlItems.map((item) => item.top))].sort((a, b) => a - b).map((top) => {
    const items = controlItems.filter((item) => item.top === top);
    return { top, items, width: items.reduce((sum, item) => sum + item.width, 0) + controlGap * Math.max(0, items.length - 1) };
  });
  const controlRowWidth = controlItems.reduce((sum, item) => sum + item.width, 0) + controlGap * Math.max(0, controlItems.length - 1);
  const controlFirstRowWidth = controlRows[0]?.width ?? 0;
  const captionEl = document.querySelector('.caption');
  const caption = captionEl?.getBoundingClientRect();
  return {
    step: +fig.dataset.animationStep + 1,
    phase: +fig.dataset.animationPhase,
    finalPhase: +fig.dataset.animationFinalPhase,
    counter: document.querySelector('.counter')?.textContent.replace(/\\s+/g, ' ').trim(),
    aria: svg.getAttribute('aria-label'),
    captionText: captionEl?.textContent.replace(/\\s+/g, ' ').trim(),
    captionOverflow: captionEl ? captionEl.scrollHeight - captionEl.clientHeight : null,
    visibleText: texts.map((r) => r.text).join(' | '),
    summaryVisible: (() => { const el = svg.querySelector('[data-step4-summary]'); return el ? shown(el) : false; })(),
    step5SummaryVisible: (() => { const el = svg.querySelector('[data-step5-summary]'); return el ? shown(el) : false; })(),
    minFont: texts.length ? Math.min(...texts.map((r) => r.size)) : null,
    overflow, overlaps, undefinedVars, cells, chunks, step5, step5Flows,
    documentOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    controlsBottom: controls?.bottom,
    controlItems, controlGap, controlRowWidth, controlFirstRowWidth, controlRows,
    captionBottom: caption?.bottom,
    svgHeight: sr.height,
    documentHeight: document.documentElement.scrollHeight,
    viewportHeight: innerHeight,
  };
} catch (error) { return { debugError: String(error.stack) }; } })()`;
new Function(stateExpression);

const expectedCells = {
  0: [0, 0, 45, 36],
  1: [6, 0, 39, 36],
  2: [20, 1, 24, 36],
  3: [20, 1, 24, 36],
  4: [35, 10, 0, 36],
  5: [35, 10, 0, 36],
};
const phoneExpectedCells = {
  0: [0, 0, 30, 6],
  1: [0, 0, 30, 6],
  2: [5, 1, 24, 6],
  3: [5, 1, 24, 6],
  4: [20, 10, 0, 6],
  5: [20, 10, 0, 6],
};
const expectedChunks = {
  0: [['waiting', []], ['waiting', []], ['waiting', []]],
  1: [['after', [0, 1, 2]], ['waiting', []], ['waiting', []]],
  2: [['after', [0, 1, 2]], ['during', [0, 1, 2, 3, 4, 5]], ['waiting', []]],
  3: [['after', [0, 1, 2]], ['after', [0, 1, 3, 4, 5]], ['waiting', []]],
  4: [['after', [0, 1, 2]], ['after', [0, 1, 3, 4, 5]], ['during', [0, 1, 3, 4, 5, 6, 7, 8]]],
  5: [['after', [0, 1, 2]], ['after', [0, 1, 3, 4, 5]], ['after', [0, 1, 6, 7, 8]]],
};
const retrievalBefore = Array.from({ length: 9 }, (_, position) => position);
const retrievalAfter = Array.from({ length: 10 }, (_, position) => position);
const streamBefore = [0, 1, 6, 7, 8];
const streamDuring = [0, 1, 6, 7, 8, 9];
const streamAfter = [0, 1, 7, 8, 9];
const expectedStep5 = [
  { retrieval: [retrievalBefore, [], []], streaming: [streamBefore, [], []] },
  { retrieval: [retrievalBefore, [], []], streaming: [streamBefore, [], []] },
  { retrieval: [retrievalAfter, [], []], streaming: [streamDuring, [], []] },
  { retrieval: [retrievalAfter, retrievalAfter, []], streaming: [streamDuring, streamAfter, []] },
  { retrieval: [retrievalAfter, retrievalAfter, []], streaming: [streamAfter, streamAfter, [6]] },
  { retrieval: [retrievalAfter, retrievalAfter, []], streaming: [streamAfter, streamAfter, [6]] },
  { retrieval: [retrievalAfter, retrievalAfter, []], streaming: [streamAfter, streamAfter, [6]] },
  { retrieval: [retrievalAfter, retrievalAfter, []], streaming: [streamAfter, streamAfter, [6]] },
];

async function stageEntry(lang, width, height, entry, reduced = false, stepNo = 4) {
  const scope = `s${stepNo}-${lang}-${width}-${entry}${reduced ? '-reduced' : ''}`;
  console.log(`stage ${scope}`);
  const page = await browser.tab({ width, height, mobile: width < 600, reducedMotion: reduced });
  const states = [];
  try {
    const startStep = entry === 'direct' ? stepNo : stepNo - 1;
    const url = `${BASE}?step=${startStep}`;
    await page.goto(url);
    await page.evaluate(`localStorage.setItem('lang','${lang}'); localStorage.setItem('deep','0')`);
    await page.goto(url);
    await waitFor(page, `document.querySelector('figure.viz')?.dataset.animationStep === '${startStep - 1}'`);
    if (entry === 'previous') {
      await sleep(250);
      await page.press('ArrowRight');
    }
    await waitFor(page, `document.querySelector('figure.viz')?.dataset.animationStep === '${stepNo - 1}'`);
    const seen = new Set();
    const started = Date.now();
    while (Date.now() - started < 20000) {
      let state = await page.evaluate(stateExpression);
      if (!state) throw new Error('missing figure');
      if (state.debugError) throw new Error(state.debugError);
      if (!seen.has(state.phase)) {
        await sleep(320);
        state = await page.evaluate(stateExpression);
        seen.add(state.phase);
        states.push(state);
        const expectedCounter = `${String(stepNo).padStart(2, '0')} / 05`;
        if (state.step !== stepNo || state.counter !== expectedCounter) fail(scope, `wrong identity ${state.step} ${state.counter}, expected ${stepNo} ${expectedCounter}`);
        if (state.aria !== state.captionText) fail(scope, `ARIA/caption mismatch phase ${state.phase}`);
        for (const item of state.overflow) fail(scope, `phase ${state.phase} SVG overflow ${JSON.stringify(item)}`);
        for (const item of state.overlaps) fail(scope, `phase ${state.phase} text overlap ${JSON.stringify(item)}`);
        for (const name of state.undefinedVars) fail(scope, `undefined colour ${name}`);
        if (state.documentOverflow > 1 || state.captionOverflow > 1) fail(scope, `page=${state.documentOverflow} caption=${state.captionOverflow}`);
        if (state.minFont < 10) fail(scope, `phase ${state.phase} font ${state.minFont}`);
        if (width < 600 && state.controlsBottom > height + 1) fail(scope, `controls below viewport ${state.controlsBottom}>${height}`);
        if (width < 600 && state.controlFirstRowWidth > width - 24 + 1) fail(scope, `first control row ${state.controlFirstRowWidth}>${width - 24}`);
        if (stepNo === 5 && width < 600 && state.phase === state.finalPhase && !state.controlItems.some((item) => item.text.includes('Staleness'))) fail(scope, 'chapter-boundary link missing from control-row evidence');
        if (stepNo === 4) {
          const counts = ['allowed', 'skipped', 'waiting', 'future'].map((kind) => state.cells.filter((cell) => cell.state === kind).length);
          const expected = width < 600 ? phoneExpectedCells[state.phase] : expectedCells[state.phase];
          if (JSON.stringify(counts) !== JSON.stringify(expected)) fail(scope, `phase ${state.phase} cells ${counts}, expected ${expected}`);
          const chunkState = state.chunks.map((chunk) => [chunk.state, chunk.cache]);
          if (JSON.stringify(chunkState) !== JSON.stringify(expectedChunks[state.phase])) fail(scope, `phase ${state.phase} chunks ${JSON.stringify(chunkState)}, expected ${JSON.stringify(expectedChunks[state.phase])}`);
          if (state.phase < 5 && state.summaryVisible) fail(scope, 'negative control: summary appeared before final pruning');
        } else {
          const actual = Object.fromEntries(state.step5.map((record) => [record.kind, [record.cache, record.read, record.pruned]]));
          if (JSON.stringify(actual) !== JSON.stringify(expectedStep5[state.phase])) fail(scope, `phase ${state.phase} decode records ${JSON.stringify(actual)}, expected ${JSON.stringify(expectedStep5[state.phase])}`);
          const flowStarts = { split: 1, outputs: 5, concat: 6, projection: 7 };
          for (const flow of state.step5Flows) {
            const expected = state.phase >= flowStarts[flow.name] ? 'complete' : 'waiting';
            if (flow.state !== expected) fail(scope, `phase ${state.phase} ${flow.name}=${flow.state}, expected ${expected}`);
          }
          if (state.phase < 6 && state.step5Flows.some((flow) => flow.name === 'concat' && flow.state === 'complete')) fail(scope, 'negative control: concat completed before both attention outputs');
          if (state.phase < 7 && state.step5Flows.some((flow) => flow.name === 'projection' && flow.state === 'complete')) fail(scope, 'negative control: projection completed before concat');
          if (state.phase < 7 && state.step5SummaryVisible) fail(scope, 'negative control: final decode summary appeared before projection');
        }
        if (state.phase === 0 || state.phase === state.finalPhase) writeFileSync(`${OUT}${scope}-p${state.phase}.png`, await page.screenshot());
      }
      if (state.phase === state.finalPhase) break;
      await sleep(90);
    }
    const first = states[0], last = states.at(-1);
    const finalPhase = stepNo === 4 ? 5 : 7;
    if (!first || !last || last.phase !== finalPhase) fail(scope, 'did not reach final phase');
    const expectedStates = reduced ? 1 : finalPhase + 1;
    if (seen.size !== expectedStates) fail(scope, `phase coverage ${seen.size}/${expectedStates}`);
    const changed = reduced
      ? stepNo === 4 ? last?.cells.some((cell) => cell.state === 'allowed') : last?.step5.some((record) => record.read.length && record.pruned.length)
      : stepNo === 4 ? JSON.stringify(first?.cells) !== JSON.stringify(last?.cells) || JSON.stringify(first?.chunks) !== JSON.stringify(last?.chunks) : JSON.stringify(first?.step5) !== JSON.stringify(last?.step5);
    if (!changed) fail(scope, 'static mechanism');
    const compact = last?.visibleText.replace(/\s/g, '') ?? '';
    if (stepNo === 4) {
      for (const value of ['6/6', '14/15', '15/24']) {
        if (!compact.includes(value)) fail(scope, `missing final pair count ${value}`);
      }
      if (width < 600 && !compact.includes('q0–4:15+q5–8:20=35')) fail(scope, 'phone total does not include the earlier 15 allowed pairs');
      if (width >= 600 && !compact.includes('45causal=35allowed+10masked') && !compact.includes('45因果=35保留+10遮住')) fail(scope, 'desktop final causal arithmetic missing');
    } else {
      for (const value of ['y_R', 'y_S', 'Oprojection', 'layeroutput9']) {
        if (!compact.includes(value)) fail(scope, `missing final decode object ${value}`);
      }
      if (!compact.includes('0,1,6,7,8') && !compact.includes('0、1、6、7、8')) fail(scope, 'streaming before-cache record missing');
      if (!compact.includes('0,1,7,8,9') && !compact.includes('0、1、7、8、9')) fail(scope, 'streaming read-set record missing');
      if (!compact.includes('dropposition6') && !compact.includes('丢掉位置6')) fail(scope, 'streaming position-6 pruning record missing');
    }
    stageEntries.push({ scope, lang, width, height, entry, reduced, changed, states });
  } catch (error) {
    fail(scope, error.stack || error.message);
  } finally {
    await page.close();
  }
}

async function deepEntry(lang, width, height, stepNo = 4) {
  const scope = `deep-s${stepNo}-${lang}-${width}`;
  console.log(`deep ${scope}`);
  const page = await browser.tab({ width, height, mobile: width < 600 });
  try {
    const url = `${BASE}?step=${stepNo}`;
    await page.goto(url);
    await page.evaluate(`localStorage.setItem('lang','${lang}'); localStorage.setItem('deep','0')`);
    await page.goto(url);
    await waitFor(page, `document.querySelector('figure.viz')?.dataset.animationStep === '${stepNo - 1}'`);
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
        nativeModal: panel.matches(':modal'),
        focusInside: panel.contains(document.activeElement),
        bodyOverflow: body.scrollWidth - body.clientWidth,
        documentOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        formulaOverflow, mathOverflow, mathCount: body.querySelectorAll('.katex').length, tableOverflow,
        rawMath: /\\$\\$|\\\\\\[|\\\\\\]/.test(body.textContent),
        katexErrors: body.querySelectorAll('.katex-error').length,
        minStageFont: Math.min(...figures),
        captionOverflow: caption.scrollHeight - caption.clientHeight,
        heading: body.querySelector('h2')?.textContent,
        text: body.textContent.replace(/\\s+/g, ' ').trim(),
        counter: document.querySelector('.counter')?.textContent.replace(/\\s+/g, ' ').trim(),
      };
    })()`);
    const expectedCounter = `${String(stepNo).padStart(2, '0')} / 05`;
    if (record.expanded !== 'true' || !record.open || !record.focusInside || record.counter !== expectedCounter) fail(scope, `drawer identity or focus failed: ${record.counter}`);
    if (record.bodyOverflow > 1 || record.documentOverflow > 1 || record.captionOverflow > 1) fail(scope, `drawer overflow body=${record.bodyOverflow} page=${record.documentOverflow} caption=${record.captionOverflow}`);
    if (!record.mathCount || record.formulaOverflow.some((n) => n > 1) || record.mathOverflow.some((n) => n > 1) || record.tableOverflow.some((n) => n > 1)) fail(scope, `formula/table overflow display=${record.formulaOverflow} math=${record.mathOverflow} table=${record.tableOverflow}`);
    if (record.rawMath || record.katexErrors) fail(scope, 'raw math or KaTeX error');
    if (record.minStageFont < 10) fail(scope, `drawer-open stage font ${record.minStageFont}`);
    const expectedText = stepNo === 4 ? ['45', '35', '10', 'position_ids'] : ['10', '5', 'repeat_interleave', '128', '256'];
    for (const value of expectedText) if (!record.text.includes(value)) fail(scope, `deep missing ${value}`);
    const focusState = () => page.evaluate(`(() => {
      const panel = document.querySelector('#deep-panel');
      const items = [...panel.querySelectorAll('button:not(:disabled), a[href], [tabindex="0"]')];
      return { inside: panel.contains(document.activeElement), atFirst: document.activeElement === items[0], atLast: document.activeElement === items.at(-1), nativeModal: panel.matches(':modal') };
    })()`);
    const focusSequence = [];
    await page.evaluate(`document.querySelector('#deep-panel').dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', shiftKey: true, bubbles: true, cancelable: true }))`);
    focusSequence.push({ key: 'Shift+Tab', ...(await focusState()) });
    await page.press('Tab');
    focusSequence.push({ key: 'Tab', ...(await focusState()) });
    await page.evaluate(`document.querySelector('#deep-panel').dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', shiftKey: true, bubbles: true, cancelable: true }))`);
    focusSequence.push({ key: 'Shift+Tab', ...(await focusState()) });
    const expectedFocus = ['atLast', 'atFirst', 'atLast'];
    focusSequence.forEach((state, index) => {
      if (!state.inside || !state[expectedFocus[index]] || !state.nativeModal) fail(scope, `focus trap failed at ${state.key} ${JSON.stringify(state)}`);
    });
    const background = await page.evaluate(`(() => {
      const panel = document.querySelector('#deep-panel');
      document.querySelector('button.deep')?.focus();
      return { nativeModal: panel.matches(':modal'), focusBlocked: panel.contains(document.activeElement) };
    })()`);
    if (!background.nativeModal || !background.focusBlocked) fail(scope, `native modal or background inert failed ${JSON.stringify(background)}`);
    writeFileSync(`${OUT}${scope}.png`, await page.screenshot());
    await page.press('Escape');
    await waitFor(page, `!document.querySelector('#deep-panel')?.open && document.activeElement?.classList.contains('deep')`);
    const closed = await page.evaluate(`(() => ({ open: document.querySelector('#deep-panel')?.open, focus: document.activeElement?.classList.contains('deep') }))()`);
    if (closed.open || !closed.focus) fail(scope, 'Escape or focus return failed');
    deepEntries.push({ scope, lang, width, height, ...record, focusSequence, background, closed });
  } catch (error) {
    fail(scope, error.stack || error.message);
  } finally {
    await page.close();
  }
}

try {
  for (const stepNo of (process.env.STEPS ?? '4,5').split(',').map(Number)) {
    for (const config of [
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
      { lang: 'en', width: 1440, height: 900, entry: 'direct', reduced: true },
      { lang: 'zh', width: 390, height: 844, entry: 'direct', reduced: true },
    ]) await stageEntry(config.lang, config.width, config.height, config.entry, !!config.reduced, stepNo);
    for (const lang of ['en', 'zh']) for (const width of [1440, 360, 390, 430]) await deepEntry(lang, width, width === 1440 ? 900 : 844, stepNo);
  }
} finally {
  await browser.close();
}
const report = { stageEntries, deepEntries, failures };
writeFileSync(`${OUT}report.json`, JSON.stringify(report, null, 2));
console.log(JSON.stringify({ stageEntries: stageEntries.length, stageStates: stageEntries.reduce((sum, entry) => sum + entry.states.length, 0), deepEntries: deepEntries.length, failures }, null, 2));
if (failures.length) process.exit(1);
