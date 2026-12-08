// Omni-73: verify StreamQueue endings, unknown-id reads and state round trips.
import { writeFileSync, mkdirSync } from 'node:fs';
import { launch, sleep } from '../../scripts/lib/browser.mjs';

const base = (process.env.BASE || 'http://localhost:4355/learning-sglang').replace(/\/$/, '');
const chapter = `${base}/omni/ch/04-readiness-contracts/`;
const outDir = process.env.OUT || '.bot/out/omni25-full-matrix';
const FINAL_PHASE = { 7: 4, 8: 2, 9: 3, 10: 3 };
const STEPS = (process.env.STEPS || '9,10').split(',').map(Number);
mkdirSync(outDir, { recursive: true });

const STATE = `(() => {
  const root = document.querySelector('[data-animation-step]');
  const svg = document.querySelector('.canvas svg');
  const sr = svg.getBoundingClientRect();
  const visible = (el) => {
    const r = el.getBoundingClientRect();
    if (!r.width || !r.height || getComputedStyle(el).visibility === 'hidden') return false;
    for (let n = el; n && n !== svg; n = n.parentElement) {
      if (Number(getComputedStyle(n).opacity) <= 0.05 || getComputedStyle(n).display === 'none') return false;
    }
    return true;
  };
  const texts = [...svg.querySelectorAll('text')].filter((el) => el.textContent.trim() && visible(el));
  const boxes = texts.map((el) => {
    const r = el.getBoundingClientRect();
    return { text: el.textContent.trim(), x0: r.x, y0: r.y, x1: r.right, y1: r.bottom,
      font: parseFloat(getComputedStyle(el).fontSize) * sr.width / svg.viewBox.baseVal.width };
  });
  const overlaps = [];
  for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) {
    const a = boxes[i], b = boxes[j];
    if (Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0) > 2 && Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0) > 2) {
      overlaps.push(a.text + ' <> ' + b.text);
    }
  }
  const rects = [...svg.querySelectorAll('rect')].filter(visible).map((el) => {
    const cs = getComputedStyle(el);
    return [el.getAttribute('x'), el.getAttribute('y'), el.getAttribute('width'), cs.fill, cs.stroke, cs.strokeDasharray].join(':');
  });
  return {
    step: root.getAttribute('data-animation-step'), phase: root.getAttribute('data-animation-phase'),
    final: root.getAttribute('data-animation-final-phase'), counter: document.querySelector('.counter')?.textContent.replace(/\\s+/g, ' ').trim(),
    aria: svg.getAttribute('aria-label') || '',
    text: texts.map((el) => el.textContent.trim()).join('|'), signature: texts.map((el) => el.textContent.trim()).concat(rects).join('|'),
    closePaint: [...svg.querySelectorAll('[data-terminal-swatch="close"], [data-terminal-panel="close"], [data-terminal-signal="close"]')].map((el) => ({ kind: el.hasAttribute('data-terminal-swatch') ? 'swatch' : el.hasAttribute('data-terminal-panel') ? 'panel' : 'signal', attribute: el.getAttribute('stroke'), computed: getComputedStyle(el).stroke })),
    stateFields: ['source', 'payload', 'restored'].map((key) => ({ key, values: [...svg.querySelectorAll('[data-state-field="' + key + '"]')].map((el) => el.textContent.trim()) })),
    stateChecks: [...svg.querySelectorAll('[data-state-check]')].filter(visible).length,
    pendingLegend: svg.querySelector('[data-state-legend="pending"]') ? visible(svg.querySelector('[data-state-legend="pending"]')) : false,
    emptyCards: ['source', 'payload', 'restored'].map((key) => {
      const card = svg.querySelector('[data-empty-state-card="' + key + '"]');
      const value = svg.querySelector('[data-empty-state-value="' + key + '"]');
      return { key, present: Boolean(card), fill: card ? getComputedStyle(card).fill : '', stroke: card ? getComputedStyle(card).stroke : '', value: value?.textContent.trim() || '', omission: svg.querySelector('[data-empty-state-omission="' + key + '"]')?.textContent.trim() || '' };
    }),
    emptyPending: svg.querySelector('[data-empty-state-legend="pending"]') ? visible(svg.querySelector('[data-empty-state-legend="pending"]')) : false,
    emptyComparison: [...svg.querySelectorAll('[data-empty-state-compare]')].filter(visible).map((el) => el.textContent.trim()),
    lookupPending: svg.querySelector('[data-lookup-legend="pending"]') ? visible(svg.querySelector('[data-lookup-legend="pending"]')) : false,
    lookupPanelCount: svg.querySelectorAll('[data-lookup-panel]').length,
    controlsBottom: document.querySelector('.controls')?.getBoundingClientRect().bottom || 0,
    viewportHeight: innerHeight, documentHeight: document.documentElement.scrollHeight,
    late: svg.querySelector('[data-terminal-late]')?.textContent || '',
    minFont: Math.min(...boxes.map((b) => b.font)),
    outOfSvg: boxes.filter((b) => b.x0 < sr.x - 1 || b.x1 > sr.right + 1 || b.y0 < sr.y - 1 || b.y1 > sr.bottom + 1),
    overlaps, pageOverflow: document.documentElement.scrollWidth - innerWidth,
  };
})()`;

async function waitFor(page, expression, timeout = 24000) {
  const start = Date.now();
  while (Date.now() - start < timeout) {
    if (await page.evaluate(expression)) return true;
    await sleep(60);
  }
  return false;
}
const waitPhase = (page, phase) => waitFor(page, `document.querySelector('[data-animation-step]')?.getAttribute('data-animation-phase') === '${phase}'`);
const setLang = async (page, lang) => {
  const error = await page.evaluate(`(() => { try { localStorage.setItem('lang', '${lang}'); document.documentElement.dataset.lang = '${lang}'; window.dispatchEvent(new CustomEvent('langchange', { detail: '${lang}' })); return null; } catch (e) { return e.stack; } })()`);
  if (error) throw new Error(error);
};

async function openEntry(page, step, entry, lang) {
  if (entry === 'direct') {
    await page.goto(`${chapter}?step=${step}`);
  } else {
    await page.goto(`${chapter}?step=${step - 1}`);
    await setLang(page, lang);
    await waitFor(page, `document.querySelector('[data-animation-step]')?.getAttribute('data-animation-step') === '${step - 2}'`);
    await sleep(750);
    await page.press('ArrowRight');
  }
  await setLang(page, lang);
  return waitFor(page, `document.querySelector('[data-animation-step]')?.getAttribute('data-animation-step') === '${step - 1}' && document.querySelector('.counter')?.textContent.replace(/\s+/g, ' ').trim() === '${String(step).padStart(2, '0')} / 10'`);
}

function checkState(result, state, phase) {
  const failures = [];
  if (!result.entered || state.counter !== `${String(result.step).padStart(2, '0')} / 10` || state.step !== String(result.step - 1) || state.final !== String(FINAL_PHASE[result.step]) || state.phase !== String(phase)) failures.push('identity');
  if (result.step === 7) {
    if (state.text.includes('StreamSignal(is_done=true)') !== (phase >= 1)) failures.push('done signal timing');
    if (state.text.includes('StreamSignal(error=E)') !== (phase >= 2)) failures.push('error signal timing');
    if (state.text.includes('queues[A] removed') !== (phase >= 3)) failures.push('close timing');
    if (state.late.includes('chunk 1') !== (phase >= 4)) failures.push('late chunk timing');
    if (state.closePaint.length !== 3 || state.closePaint.some((paint) => (paint.kind === 'swatch' || phase >= 3) && (paint.attribute !== 'var(--fg)' || paint.computed === 'none'))) failures.push(`close paint: ${JSON.stringify(state.closePaint)}`);
    if (phase >= 1 && !state.text.includes('get(A) → None')) failures.push('done did not return None');
    if (phase >= 2 && !state.text.includes('get(A) raises E')) failures.push('error was not raised');
    if (!state.aria.includes('StreamQueue')) failures.push('step 7 aria');
  } else if (result.step === 8) {
    if (!state.text.includes('queues = {}') || !state.text.includes('closed = {A}')) failures.push('shared lookup inputs');
    if (state.text.includes('None') !== (phase >= 1)) failures.push('closed result timing');
    if (state.text.includes('raises RuntimeError') !== (phase >= 2)) failures.push('unknown result timing');
    if (state.text.includes('No queue for X') !== (phase >= 2)) failures.push('unknown error timing');
    if (!state.aria.includes('No queue for X')) failures.push('step 8 aria');
    if (state.lookupPanelCount !== 2) failures.push(`lookup panel count: ${state.lookupPanelCount}`);
    if (state.lookupPending !== (phase < 2)) failures.push('pending legend has no matching unresolved result');
    if ((result.combo === 'zh-390' || result.combo === 'en-390') && state.controlsBottom > state.viewportHeight) failures.push(`phone controls below viewport: ${state.controlsBottom} > ${state.viewportHeight}`);
  } else if (result.step === 9) {
    const expected = { source: 3, payload: phase >= 1 ? 3 : 0, restored: phase >= 2 ? 3 : 0 };
    for (const card of state.stateFields) {
      if (card.values.length !== expected[card.key]) failures.push(`${card.key} field count: ${card.values.length}`);
      if (card.values.some((text, index) => text !== ['token_ids = [7, 11]', 'text = "Hi"', 'emitted_text = "H"'][index])) failures.push(`${card.key} field values: ${JSON.stringify(card.values)}`);
    }
    if (state.stateChecks !== (phase >= 3 ? 3 : 0)) failures.push(`restored check count: ${state.stateChecks}`);
    if (state.pendingLegend !== state.stateFields.some((card) => card.values.length < 3)) failures.push('pending legend has no matching unfilled card');
    if (((state.text.includes('3 / 3 fields match')) || (state.text.includes('3 / 3 个字段一致'))) !== (phase >= 3)) failures.push('field comparison timing');
    if (!state.aria.includes('Qwen3OmniPipelineState')) failures.push('step 9 aria');
  } else {
    for (const card of state.emptyCards) {
      if (!card.present) failures.push(`${card.key} empty-state card missing`);
      const shouldFill = card.key === 'source' || (card.key === 'payload' ? phase >= 1 : phase >= 2);
      if ((card.fill === 'rgb(255, 255, 255)') === shouldFill) failures.push(`${card.key} empty-state fill timing: ${card.fill}`);
      if (card.key === 'source' && card.value !== 'stream_state = {}') failures.push(`source empty value: ${card.value}`);
      if (card.key === 'payload') {
        if (card.value !== (phase >= 1 ? '{}' : '')) failures.push(`payload empty value: ${card.value}`);
        if ((card.omission.length > 0) !== (phase >= 1)) failures.push('payload omission timing');
      }
      if (card.key === 'restored' && card.value !== (phase >= 2 ? 'stream_state = {}' : '')) failures.push(`restored empty value: ${card.value}`);
    }
    if (!state.text.includes('store_state → to_dict · load_state → from_dict')) failures.push('store/load operation map missing');
    if (phase === 1 && !(state.text.includes('assigns state.to_dict()') || state.text.includes('no stream_state field') || state.text.includes('不写 stream_state 字段'))) failures.push('store_state assignment explanation missing');
    if (phase === 2 && !state.text.includes('load_state → Qwen3OmniPipelineState.from_dict')) failures.push('load_state/from_dict operation missing');
    if (state.emptyPending !== (phase < 2)) failures.push('empty-state pending legend timing');
    if (state.emptyComparison.length !== (phase >= 3 ? 2 : 0)) failures.push(`empty comparison count: ${state.emptyComparison.length}`);
    if (phase >= 3 && !state.emptyComparison.some((text) => text.includes('Step 9') || text.includes('第 9 步'))) failures.push('missing non-empty comparison');
    if (!state.aria.includes('stream_state') || !(state.aria.includes('empty') || state.aria.includes('空'))) failures.push('step 10 aria');
    if ((result.combo === 'zh-390' || result.combo === 'en-390') && state.controlsBottom > state.viewportHeight) failures.push(`phone controls below viewport: ${state.controlsBottom} > ${state.viewportHeight}`);
  }
  if (state.outOfSvg.length) failures.push(`outOfSvg: ${JSON.stringify(state.outOfSvg)}`);
  if (state.overlaps.length) failures.push(`overlaps: ${JSON.stringify(state.overlaps)}`);
  if (state.pageOverflow) failures.push(`pageOverflow: ${state.pageOverflow}`);
  if (state.minFont < 10) failures.push(`minFont: ${state.minFont}`);
  return failures;
}

const browser = await launch({ port: 0 });
const results = [];
const directFinals = new Map();
try {
  for (const step of STEPS) for (const combo of [
    { name: 'en-desktop', lang: 'en', vp: {} },
    { name: 'zh-desktop', lang: 'zh', vp: {} },
    { name: 'zh-390', lang: 'zh', vp: { width: 390, height: 844, mobile: true } },
    { name: 'en-390', lang: 'en', vp: { width: 390, height: 844, mobile: true } },
  ]) {
    for (const entry of ['direct', 'previous']) {
      const page = await browser.tab(combo.vp);
      const result = { kind: 'stage', step, combo: combo.name, entry, states: [], failures: [] };
      result.entered = await openEntry(page, step, entry, combo.lang);
      for (const phase of entry === 'direct' ? Array.from({ length: FINAL_PHASE[step] + 1 }, (_, index) => index) : [0, FINAL_PHASE[step]]) {
        if (!await waitPhase(page, phase)) result.failures.push(`phase ${phase} timeout`);
        await sleep(450);
        const state = await page.evaluate(STATE);
        const record = { phase, ...state, failures: checkState(result, state, phase) };
        result.failures.push(...record.failures);
        result.states.push(record);
        writeFileSync(`${outDir}/s${step}-${combo.name}-${entry}-p${phase}.png`, await page.screenshot());
      }
      if (entry === 'direct') {
        for (let i = 1; i < result.states.length; i++) {
          if (result.states[i].signature === result.states[i - 1].signature) result.failures.push(`static mechanism ${i - 1}→${i}`);
        }
        directFinals.set(`${step}-${combo.name}`, result.states.at(-1).signature);
        if (step === 8 && combo.name === 'en-desktop') {
          await page.evaluate(`document.querySelector('[data-lookup-result="unknown"]')?.remove()`);
          const broken = await page.evaluate(STATE);
          result.negativeControlDetected = checkState(result, broken, FINAL_PHASE[step]).some((failure) => failure.includes('unknown result timing'));
          if (!result.negativeControlDetected) result.failures.push('negative control was not detected');
        }
        if (step === 10 && combo.name === 'en-desktop') {
          await page.evaluate(`document.querySelector('[data-empty-state-value="restored"]')?.remove()`);
          const broken = await page.evaluate(STATE);
          result.negativeControlDetected = checkState(result, broken, FINAL_PHASE[step]).some((failure) => failure.includes('restored empty value'));
          if (!result.negativeControlDetected) result.failures.push('negative control was not detected');
        }
      } else if (directFinals.get(`${step}-${combo.name}`) !== result.states.at(-1).signature) {
        result.failures.push('direct/previous final mismatch');
      }
      results.push(result);
      await page.close();
    }
  }

  for (const step of STEPS) for (const lang of ['en', 'zh']) {
    for (const width of [1440, 360, 390, 430]) {
      const page = await browser.tab(width === 1440 ? {} : { width, height: 844, mobile: true });
      const result = { kind: 'deep', step, combo: `${lang}-${width}`, states: [], failures: [] };
      result.entered = await openEntry(page, step, 'direct', lang);
      await waitPhase(page, FINAL_PHASE[step]);
      await sleep(450);
      await page.evaluate(`if (!document.querySelector('#deep-panel').open) document.querySelector('.deep').click()`);
      if (!await waitFor(page, `document.querySelector('#deep-panel')?.open === true`)) result.failures.push('deep did not open');
      await sleep(250);
      const expectedDeep = step === 7 ? ['put_done()', 'put_error()', 'close()'] : step === 8 ? ['RuntimeError', 'get()', 'StreamQueue'] : step === 9 ? ['store_state()', 'load_state()', 'Qwen3OmniPipelineState'] : ['store_state()', 'load_state()', 'to_dict()', 'from_dict()', 'default_factory=dict'];
      const deep = await page.evaluate(`(() => {
        const panel = document.querySelector('#deep-panel'), body = document.querySelector('.deep-body');
        return { expanded: document.querySelector('.deep').getAttribute('aria-expanded'), open: panel.open,
          focusInside: panel.contains(document.activeElement), deepOverflow: body.scrollWidth - body.clientWidth,
          pageOverflow: document.documentElement.scrollWidth - innerWidth, katexErrors: body.querySelectorAll('.katex-error').length,
          katexOverflow: [...body.querySelectorAll('.katex-display')].filter((el) => el.scrollWidth > el.clientWidth + 1).map((el) => ({ client: el.clientWidth, scroll: el.scrollWidth, text: el.textContent.replace(/\s+/g, ' ').trim().slice(0, 160) })),
          hasSemantics: ${JSON.stringify(expectedDeep)}.every((text) => body.textContent.includes(text)),
          wide: [...body.querySelectorAll('*')].filter((el) => {
            const r = el.getBoundingClientRect(), b = body.getBoundingClientRect();
            return r.right > b.right + 1 || r.left < b.left - 1;
          }).slice(0, 8).map((el) => ({ tag: el.tagName, className: String(el.className), text: el.textContent.replace(/\\s+/g, ' ').trim().slice(0, 160) })),
          scrollWide: [...body.querySelectorAll('*')].filter((el) => el.scrollWidth > el.clientWidth + 1).slice(0, 12).map((el) => ({ tag: el.tagName, className: String(el.className), client: el.clientWidth, scroll: el.scrollWidth, text: el.textContent.replace(/\\s+/g, ' ').trim().slice(0, 160) })),
          children: [...body.children].map((el) => { const r = el.getBoundingClientRect(); return { tag: el.tagName, client: el.clientWidth, scroll: el.scrollWidth, left: r.left, right: r.right, text: el.textContent.replace(/\\s+/g, ' ').trim().slice(0, 120) }; }) };
      })()`);
      if (deep.expanded !== 'true' || !deep.open || !deep.focusInside || deep.deepOverflow || deep.pageOverflow || deep.katexErrors || deep.katexOverflow.length || !deep.hasSemantics) result.failures.push(`deep: ${JSON.stringify(deep)}`);
      const stage = await page.evaluate(STATE);
      if (stage.minFont < 10 || stage.outOfSvg.length || stage.overlaps.length) result.failures.push(`drawer stage: minFont=${stage.minFont}, out=${JSON.stringify(stage.outOfSvg)}, overlaps=${JSON.stringify(stage.overlaps)}`);
      for (let i = 0; i < 6; i++) {
        await page.press('Tab');
        if (!await page.evaluate(`document.querySelector('#deep-panel').contains(document.activeElement)`)) result.failures.push(`Tab ${i + 1} escaped`);
      }
      writeFileSync(`${outDir}/s${step}-${lang}-${width}-deep.png`, await page.screenshot());
      await page.press('Escape');
      await sleep(150);
      const closed = await page.evaluate(`!document.querySelector('#deep-panel').open && document.activeElement === document.querySelector('.deep')`);
      if (!closed) result.failures.push('Escape/focus return');
      result.states.push({ ...deep, minFont: stage.minFont, closed });
      results.push(result);
      await page.close();
    }
  }
} finally {
  await browser.close();
}

const summary = {
  entries: results.length,
  stageEntries: results.filter((r) => r.kind === 'stage').length,
  stageStates: results.filter((r) => r.kind === 'stage').reduce((n, r) => n + r.states.length, 0),
  deepStates: results.filter((r) => r.kind === 'deep').length,
  negativeControlDetected: results.some((r) => r.negativeControlDetected),
  minFont: Math.min(...results.filter((r) => r.kind === 'stage').flatMap((r) => r.states.map((s) => s.minFont))),
  failures: results.flatMap((r) => r.failures.map((f) => ({ kind: r.kind, step: r.step, combo: r.combo, entry: r.entry, failure: f }))),
};
writeFileSync(`${outDir}/report.json`, JSON.stringify({ summary, results }, null, 2));
console.log(JSON.stringify(summary, null, 2));
process.exit(summary.failures.length ? 1 : 0);
