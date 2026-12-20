import { mkdirSync, writeFileSync } from 'node:fs';
import { launch, sleep } from './lib/browser.mjs';

const BASE = process.env.BASE || 'http://localhost:4332/learning-sglang/omni/ch/28-higgs-tts-delay-streaming/';
const OUT = `${(process.env.OUT || new URL('../.bot/out/ch28-audit/', import.meta.url).pathname).replace(/\/$/, '')}/`;
const STEP = Number(process.env.STEP || 7);
const TOTAL = Number(process.env.TOTAL || 7);
const NEGATIVE = process.env.NEGATIVE === '1';
const FINAL_PHASE = [7, 9, 6, 13, 4, 10, 5][STEP - 1];
if (!Number.isInteger(FINAL_PHASE)) throw new Error(`No audit expectations for step ${STEP}`);
const COUNTER = `${String(STEP).padStart(2, '0')} / ${String(TOTAL).padStart(2, '0')}`;
mkdirSync(OUT, { recursive: true });
const browser = await launch({ port: 0 });
const failures = [], stageEntries = [], deepEntries = [];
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
  const overflow = texts.filter((r) => r.left < sr.left - 1 || r.right > sr.right + 1 || r.top < sr.top - 1 || r.bottom > sr.bottom + 1)
    .map((r) => ({ text: r.text, left: r.left - sr.left, right: r.right - sr.right }));
  const overlaps = [];
  for (let i = 0; i < texts.length; i++) for (let j = i + 1; j < texts.length; j++) {
    const a = texts[i], b = texts[j];
    const x = Math.min(a.right, b.right) - Math.max(a.left, b.left);
    const y = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
    if (x > 1 && y > 1) overlaps.push([a.text, b.text, x, y]);
  }
  const vars = new Set();
  for (const el of svg.querySelectorAll('*')) for (const name of ['fill', 'stroke']) {
    const match = (el.getAttribute(name) || '').match(/var\\((--[^,)]+)\\)/);
    if (match) vars.add(match[1]);
  }
  const undefinedVars = [...vars].filter((name) => !getComputedStyle(svg).getPropertyValue(name).trim());
  const caption = document.querySelector('.caption');
  const captionRect = caption?.getBoundingClientRect();
  const controls = document.querySelector('.controls')?.getBoundingClientRect();
  const counter = document.querySelector('.counter')?.getBoundingClientRect();
  const mechanismObjects = [...svg.querySelectorAll('[data-eoc-cell], [data-reverse-cell], [data-stream-row], [data-stream-audio]')].filter(shown).map((el) => {
    const r = el.getBoundingClientRect();
    return { id: el.getAttribute('data-eoc-cell') || el.getAttribute('data-reverse-cell') || el.getAttribute('data-stream-row') || 'stream-audio', top: r.top, bottom: r.bottom };
  });
  const firstScreenMechanism = mechanismObjects.find((r) => r.top >= 0 && r.bottom <= innerHeight) || null;
  const reverseSelected = [...svg.querySelectorAll('[data-reverse-selected="true"]')].map((el) => {
    const r = el.getBoundingClientRect();
    return { id: el.getAttribute('data-reverse-cell'), left: r.left, top: r.top };
  });
  const streamRows = [...svg.querySelectorAll('[data-stream-row]')].map((el) => ({
    id: el.getAttribute('data-stream-row'), arrived: el.getAttribute('data-stream-arrived'),
    text: el.textContent.replace(/\s+/g, ''),
  }));
  return {
    phase: +fig.dataset.animationPhase,
    counter: document.querySelector('.counter')?.textContent.replace(/\\s+/g, ' ').trim(),
    aria: svg.getAttribute('aria-label'), captionText: caption?.textContent.replace(/\\s+/g, ' ').trim(),
    captionOverflow: caption.scrollHeight - caption.clientHeight,
    visibleText: texts.map((r) => r.text).join(' | '),
    minFont: texts.length ? Math.min(...texts.map((r) => r.size)) : null,
    overflow, overlaps, undefinedVars,
    delayedRows: +svg.dataset.eocDelayedRows, outputRows: +svg.dataset.eocOutputRows,
    countdown: svg.dataset.eocCountdown, done: svg.dataset.generationDone,
    lastCodes: svg.dataset.eocLastCodes, finish: svg.dataset.eocFinish,
    reverseSlices: +svg.dataset.reverseSliceCount, restoredCells: +svg.dataset.reverseRestoredCells,
    matchedRows: +svg.dataset.reverseMatchedRows, reverseCodebook: +svg.dataset.reverseActiveCodebook,
    reverseTimeRow: +svg.dataset.reverseActiveTimeRow, reverseComplete: svg.dataset.reverseComplete,
    reverseSelected, streamRows,
    streamArrivedRows: +svg.dataset.streamArrivedRows, streamRawFrames: +svg.dataset.streamRawFrames,
    streamRestoreReady: svg.dataset.streamRestoreReady, streamEmittedSamples: +svg.dataset.streamEmittedSamples,
    streamGenerationDone: svg.dataset.streamGenerationDone,
    documentOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    controlsBottom: controls?.bottom, counterBottom: counter?.bottom,
    captionTop: captionRect?.top, svgBottom: sr.bottom,
    visibleMechanismCount: mechanismObjects.length, firstScreenMechanism,
    svgHeight: sr.height, documentHeight: document.documentElement.scrollHeight,
  };
})()`;
new Function(stateExpression);

const eocTrace = [
  { delayedRows: 6, outputRows: 6, countdown: 'none', done: 'false', lastCodes: '[16,14,12]', finish: 'pending' },
  { delayedRows: 7, outputRows: 7, countdown: '1', done: 'false', lastCodes: '[E,17,15]', finish: 'pending' },
  { delayedRows: 8, outputRows: 7, countdown: '0', done: 'true', lastCodes: '[E,17,15]', finish: 'pending' },
  { delayedRows: 8, outputRows: 8, countdown: '0', done: 'true', lastCodes: '[E,17,15]', finish: 'pending' },
  { delayedRows: 8, outputRows: 8, countdown: '0', done: 'true', lastCodes: '[E,17,15]', finish: 'matched_token(EOC)' },
];
const reverseSlices = [[1,4,7,10,13,16], [2,5,8,11,14,17], [3,6,9,12,15,18]];
const reverseRows = [[1,2,3], [4,5,6], [7,8,9], [10,11,12], [13,14,15], [16,17,18]];
const rowText = (row) => `[${row.join(',')}]`;
const mechanismSignature = (state) => STEP === 7
  ? [state.streamArrivedRows, state.streamRawFrames, state.streamRestoreReady, state.streamEmittedSamples, state.streamGenerationDone].join('|')
  : STEP === 6
    ? [state.reverseSlices, state.restoredCells, state.matchedRows, state.reverseCodebook, state.reverseTimeRow, state.reverseComplete].join('|')
    : [state.delayedRows, state.outputRows, state.countdown, state.done, state.lastCodes, state.finish].join('|');

function checkStep(scope, state, width) {
  const zh = scope.startsWith('zh');
  if (STEP === 5) {
    const expected = { ...eocTrace[state.phase] };
    if (NEGATIVE && state.phase === 1) expected.countdown = '2';
    const actual = {
      delayedRows: state.delayedRows, outputRows: state.outputRows, countdown: state.countdown,
      done: state.done, lastCodes: state.lastCodes, finish: state.finish,
    };
    if (JSON.stringify(actual) !== JSON.stringify(expected)) fail(scope, `phase ${state.phase} mechanism ${JSON.stringify({ actual, expected })}`);
    if (state.phase === FINAL_PHASE) {
      const required = width >= 600
        ? zh
          ? ['r6 · 返回 [E,17,15]', '剩余行=1 · done=false', 'r7 · 返回 [E,E,18]', '输出=8 行 · r7 已追加', '最后输入=[E,17,15]', '结束原因=EOC · 没有下一次输入']
          : ['r6 · returned [E,17,15]', 'rows left=1 · done=false', 'r7 · returned [E,E,18]', 'output=8 rows · r7 appended', 'last input=[E,17,15]', 'finish reason=EOC · no next input']
        : zh
          ? ['r6 [E,17,15] · 剩余=1 · done=false', 'r7 [E,E,18] · 剩余=0 · done=true', '输出=8 行 · 已追加', '最后输入=[E,17,15] · 没有下一次输入', '结束原因=EOC']
          : ['r6 [E,17,15] · left=1 · done=false', 'r7 [E,E,18] · left=0 · done=true', 'output=8 rows · appended', 'last input=[E,17,15] · no next input', 'finish reason=EOC'];
      for (const text of required) if (!state.visibleText.includes(text)) fail(scope, `final missing ${text}`);
      if (!state.visibleText.includes('18') || !state.visibleText.includes('done=true')) fail(scope, 'final causal chain missing');
    }
    return;
  }
  if (STEP === 7) {
    const phase = state.phase;
    const arrived = Math.min(phase, 3);
    const expected = {
      streamArrivedRows: arrived,
      streamRawFrames: Math.max(0, arrived - 2),
      streamRestoreReady: phase >= 4 ? 'true' : 'false',
      streamEmittedSamples: phase >= 5 ? 4 : 0,
      streamGenerationDone: 'false',
    };
    const actual = {
      streamArrivedRows: state.streamArrivedRows, streamRawFrames: state.streamRawFrames,
      streamRestoreReady: state.streamRestoreReady, streamEmittedSamples: state.streamEmittedSamples,
      streamGenerationDone: state.streamGenerationDone,
    };
    if (JSON.stringify(actual) !== JSON.stringify(expected)) fail(scope, `phase ${phase} mechanism ${JSON.stringify({ actual, expected })}`);
    const delayedRows = [['1','B','B'], ['4','2','B'], ['7','5','3']];
    for (let r = 0; r < delayedRows.length; r++) {
      const shouldArrive = r < arrived;
      const expectedText = `r${r}${shouldArrive ? delayedRows[r].join('') : '···'}`;
      const row = state.streamRows.find((item) => item.id === String(r));
      if (!row || row.arrived !== String(shouldArrive) || row.text !== expectedText) fail(scope, `phase ${phase} row ${r} ${JSON.stringify({ row, expectedText, shouldArrive })}`);
    }
    if (width >= 600) {
      const formula = `raw_total = max(0, ${arrived}−3+1) = ${expected.streamRawFrames}`;
      if (!state.visibleText.includes(formula)) fail(scope, `phase ${phase} visible raw formula missing ${formula}`);
    } else {
      const status = zh
        ? `raw=${expected.streamRawFrames} · 已发采样=${expected.streamEmittedSamples} · done=false`
        : `raw=${expected.streamRawFrames} · emitted=${expected.streamEmittedSamples} · done=false`;
      if (!state.visibleText.includes(status)) fail(scope, `phase ${phase} visible phone status missing ${status}`);
    }
    if (phase < 5 && state.visibleText.includes('[0,1,2,3]')) fail(scope, `phase ${phase} emits samples too early`);
    if (phase === FINAL_PHASE) {
      const expectedSamples = NEGATIVE ? '[0,1,2,99]' : '[0,1,2,3]';
      if (!state.visibleText.includes(expectedSamples)) fail(scope, `final samples missing ${expectedSamples}`);
      const required = width >= 600
        ? zh
          ? ['t0 = [r0c0,r1c1,r2c2] = [1,2,3]', '第一段流式声音 → 播放器', 'r3…r7', '5 行尚未生成', 'generation_done=false', '后面的解码重读 t0，播放器怎样避免播两次？']
          : ['t0 = [r0c0,r1c1,r2c2] = [1,2,3]', 'FIRST STREAM CHUNK → PLAYER', 'r3…r7', '5 rows not generated', 'generation_done=false', 'A later decode rereads t0. How does the player avoid hearing it twice?']
        : zh
          ? ['t0 = [r0c0,r1c1,r2c2]', '流式 · 4 个采样', 'r3…r7', '5 行尚未生成', 'raw=1 · 已发采样=4 · done=false', '重读 t0：会播两次吗？']
          : ['t0 = [r0c0,r1c1,r2c2]', 'STREAM · 4 samples', 'r3…r7', '5 rows not generated', 'raw=1 · emitted=4 · done=false', 'Reread t0: play it twice?'];
      for (const text of required) if (!state.visibleText.includes(text)) fail(scope, `final missing ${text}`);
    }
    return;
  }
  if (STEP !== 6) return;
  const phase = state.phase;
  const expected = {
    reverseSlices: Math.min(phase, 3), restoredCells: Math.min(phase, 3) * 6,
    matchedRows: Math.min(Math.max(phase - 3, 0), 6),
    reverseCodebook: phase >= 1 && phase <= 3 ? phase - 1 : -1,
    reverseTimeRow: phase >= 4 && phase <= 9 ? phase - 4 : -1,
    reverseComplete: phase === 10 ? 'true' : 'false',
  };
  const actual = {
    reverseSlices: state.reverseSlices, restoredCells: state.restoredCells, matchedRows: state.matchedRows,
    reverseCodebook: state.reverseCodebook, reverseTimeRow: state.reverseTimeRow, reverseComplete: state.reverseComplete,
  };
  if (JSON.stringify(actual) !== JSON.stringify(expected)) fail(scope, `phase ${phase} mechanism ${JSON.stringify({ actual, expected })}`);
  const expectedSelection = expected.reverseCodebook >= 0
    ? Array.from({ length: 6 }, (_, time) => `${expected.reverseCodebook + time}-${expected.reverseCodebook}`)
    : expected.reverseTimeRow >= 0
      ? Array.from({ length: 3 }, (_, c) => `${expected.reverseTimeRow + c}-${c}`)
      : [];
  const selectedIds = state.reverseSelected.map((cell) => cell.id);
  if (JSON.stringify(selectedIds) !== JSON.stringify(expectedSelection)) fail(scope, `phase ${phase} selected geometry ${JSON.stringify({ selectedIds, expectedSelection })}`);
  if (expected.reverseCodebook >= 0 && new Set(state.reverseSelected.map((cell) => cell.left)).size !== 1) fail(scope, `phase ${phase} codebook slice is not one vertical column`);
  if (expected.reverseTimeRow >= 0 && new Set(state.reverseSelected.map((cell) => cell.left)).size !== 3) fail(scope, `phase ${phase} time-row sources are not three diagonal columns`);
  const wording = zh ? 'reverse-delay = 读每个码本的一竖列' : 'reverse-delay = read each codebook’s column';
  if (!state.visibleText.includes(wording)) fail(scope, `phase ${phase} column wording missing`);
  let visibleFormula;
  if (phase === 0) visibleFormula = zh ? '先读 cb0：取延迟行 r0…r5' : 'Start with cb0: read delayed r0…r5';
  else if (phase <= 3) {
    const c = phase - 1;
    visibleFormula = `cb${c} ← r${c}…r${c + 5} = ${rowText(reverseSlices[c])}`;
    if (NEGATIVE && phase === 1) visibleFormula = visibleFormula.replace('13,16', '13,99');
  } else if (phase <= 9) {
    const time = phase - 4;
    const refs = `[${Array.from({ length: 3 }, (_, c) => `r${time + c}c${c}`).join(',')}]`;
    visibleFormula = `t${time} = ${refs} = ${rowText(reverseRows[time])}`;
  } else visibleFormula = zh ? '还原结果 = 第 1 步原来的时间网格' : 'restored = Step 1’s original time grid';
  if (!state.visibleText.includes(visibleFormula)) fail(scope, `phase ${phase} visible formula missing ${visibleFormula}`);
  if (phase === FINAL_PHASE) {
    const required = zh
      ? ['6/6 行相同 · 18 个真实码 → 声音解码器', phoneQuestion(width, true)]
      : ['6/6 rows match · 18 codes → sound decoder', phoneQuestion(width, false)];
    for (const text of required) if (!state.visibleText.includes(text)) fail(scope, `final missing ${text}`);
  }
}

function phoneQuestion(width, zh) {
  if (zh) return width < 600 ? '声音解码器要等齐八行吗？' : '声音解码器必须等齐八个延迟行吗？';
  return width < 600 ? 'Sound decoder: wait for all 8 rows?' : 'Must the sound decoder wait for all eight delayed rows?';
}

async function stageEntry(lang, width, height, reduced = false, entry = 'direct') {
  const scope = `${lang}-${width}-${entry}${reduced ? '-reduced' : ''}`;
  const page = await browser.tab({ width, height, mobile: width < 600, reducedMotion: reduced });
  const states = [], signatures = new Set();
  try {
    const startStep = entry === 'previous' ? STEP - 1 : STEP;
    await page.goto(`${BASE}?step=${startStep}`);
    await page.evaluate(`localStorage.setItem('lang','${lang}'); localStorage.setItem('deep','0')`);
    await page.goto(`${BASE}?step=${startStep}`);
    await sleep(800);
    await waitFor(page, `document.querySelector('figure.viz')?.dataset.animationStep === '${startStep - 1}'`);
    if (entry === 'previous') {
      await page.press('ArrowRight');
      await waitFor(page, `document.querySelector('figure.viz')?.dataset.animationStep === '${STEP - 1}'`);
    }
    const seen = new Set();
    const phasesToCapture = reduced ? [FINAL_PHASE] : Array.from({ length: FINAL_PHASE + 1 }, (_, index) => index);
    for (const targetPhase of phasesToCapture) {
      let state = null;
      while (!state || state.phase !== targetPhase) {
        await waitFor(page, `document.querySelector('figure.viz')?.dataset.animationPhase === '${targetPhase}'`, 20000);
        await sleep(60);
        state = await page.evaluate(stateExpression);
        if (!state) throw new Error('missing figure');
      }
      seen.add(state.phase);
      states.push(state);
      signatures.add(mechanismSignature(state));
      if (state.counter !== COUNTER) fail(scope, `counter ${state.counter}, expected ${COUNTER}`);
      if (state.aria !== state.captionText) fail(scope, `ARIA/caption mismatch phase ${state.phase}`);
      for (const item of state.overflow) fail(scope, `phase ${state.phase} overflow ${JSON.stringify(item)}`);
      for (const item of state.overlaps) fail(scope, `phase ${state.phase} overlap ${JSON.stringify(item)}`);
      for (const name of state.undefinedVars) fail(scope, `undefined colour ${name}`);
      if (state.documentOverflow > 1 || state.captionOverflow > 1) fail(scope, `page=${state.documentOverflow} caption=${state.captionOverflow}`);
      if (state.minFont < 10) fail(scope, `phase ${state.phase} font ${state.minFont}`);
      if (state.captionTop < state.svgBottom - 1) fail(scope, `caption starts above SVG bottom ${state.captionTop}<${state.svgBottom}`);
      if (width < 600 && (!state.firstScreenMechanism || state.visibleMechanismCount < 1)) fail(scope, 'no visible first-screen mechanism object');
      if (width < 600 && (state.controlsBottom > height + 1 || state.counterBottom > height + 1)) fail(scope, `controls below viewport ${state.controlsBottom}/${state.counterBottom}>${height}`);
      checkStep(scope, state, width);
      if (state.phase === FINAL_PHASE && reduced && (state.visibleText.includes('loops') || state.visibleText.includes('循环'))) fail(scope, 'loop badge visible in reduced motion');
      if ((lang === 'en' && width === 1440) || (lang === 'zh' && width === 390)) writeFileSync(`${OUT}s${STEP}-${scope}-p${state.phase}.png`, await page.screenshot());
    }
    if (!seen.has(FINAL_PHASE)) fail(scope, `saw phases ${[...seen]}, missing ${FINAL_PHASE}`);
    if (reduced && states.length !== 1) fail(scope, `reduced motion states=${states.length}`);
    if (signatures.size < (reduced ? 1 : FINAL_PHASE + 1)) fail(scope, `mechanism changes ${signatures.size}`);
    stageEntries.push({ scope, lang, width, height, reduced, entry, states, mechanismChanges: signatures.size });
  } catch (error) {
    fail(scope, error.stack || error.message);
  } finally {
    await page.close();
  }
}

async function deepEntry(lang, width, height) {
  const scope = `deep-${lang}-${width}`;
  const page = await browser.tab({ width, height, mobile: width < 600, reducedMotion: true });
  try {
    await page.goto(`${BASE}?step=${STEP}`);
    await page.evaluate(`localStorage.setItem('lang','${lang}'); localStorage.setItem('deep','0')`);
    await page.goto(`${BASE}?step=${STEP}`);
    await waitFor(page, `(() => { const f = document.querySelector('figure.viz'); return f && f.dataset.animationPhase === f.dataset.animationFinalPhase; })()`);
    await page.press('D');
    await waitFor(page, `document.querySelector('#deep-panel')?.open === true`);
    await sleep(400);
    const record = await page.evaluate(`(() => {
      const panel = document.querySelector('#deep-panel');
      const body = document.querySelector('.deep-body');
      const br = body.getBoundingClientRect();
      const outside = (el) => { const r = el.getBoundingClientRect(); return Math.max(br.left - r.left, r.right - br.right, 0); };
      const stageFonts = [...document.querySelectorAll('figure.viz svg text')].map((el) => {
        const ctm = el.getScreenCTM();
        return parseFloat(getComputedStyle(el).fontSize) * (ctm ? Math.hypot(ctm.b, ctm.d) : 1);
      });
      const visibleBody = body.cloneNode(true);
      visibleBody.querySelectorAll('.katex-mathml').forEach((el) => el.remove());
      return {
        expanded: document.querySelector('button.deep')?.getAttribute('aria-expanded'), open: panel.open,
        focusInside: panel.contains(document.activeElement), heading: body.querySelector('h2')?.textContent,
        text: visibleBody.textContent.replace(/\\s+/g, ' ').trim(),
        bodyOverflow: body.scrollWidth - body.clientWidth,
        documentOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        formulaOverflow: [...body.querySelectorAll('.katex-display')].map((el) => el.scrollWidth - el.clientWidth),
        mathOverflow: [...body.querySelectorAll('.katex')].map(outside), tableOverflow: [...body.querySelectorAll('table')].map(outside),
        rawMath: visibleBody.textContent.includes('$$'), katexErrors: body.querySelectorAll('.katex-error').length,
        minStageFont: Math.min(...stageFonts), captionOverflow: document.querySelector('.caption').scrollHeight - document.querySelector('.caption').clientHeight,
        counter: document.querySelector('.counter')?.textContent.replace(/\\s+/g, ' ').trim(),
      };
    })()`);
    if (record.expanded !== 'true' || !record.open || !record.focusInside) fail(scope, 'drawer identity or focus failed');
    if (record.counter !== COUNTER || !record.heading?.includes(lang === 'zh' ? `第 ${STEP} 步` : `Step ${STEP}`)) fail(scope, `wrong drawer step ${record.counter} ${record.heading}`);
    if (record.bodyOverflow > 1 || record.documentOverflow > 1 || record.captionOverflow > 1) fail(scope, `drawer overflow body=${record.bodyOverflow} page=${record.documentOverflow} caption=${record.captionOverflow}`);
    if ([...record.formulaOverflow, ...record.mathOverflow, ...record.tableOverflow].some((n) => n > 1)) fail(scope, 'formula or table overflow');
    if (record.rawMath || record.katexErrors) fail(scope, 'raw math or KaTeX error');
    if (record.minStageFont < 10) fail(scope, `drawer-open stage font ${record.minStageFont}`);
    const deepRequired = STEP === 7
      ? ['ac1482826a850bc39a533b0cb5192420559729fc', 'initial_codec_chunk_frames=20', 'decode_delta', lang === 'zh' ? '不在本步深入展开' : 'Not expanded in this deep dive']
      : STEP === 6
        ? ['ac1482826a850bc39a533b0cb5192420559729fc', 'reverse_delay_pattern', 'allow_short=true', lang === 'zh' ? '不在本步深入展开' : 'Not expanded in this deep dive']
        : ['ac1482826a850bc39a533b0cb5192420559729fc', 'STOP_CODE=-1', 'last_codes', lang === 'zh' ? '不在本步深入展开' : 'Not expanded in this deep dive'];
    for (const text of deepRequired) {
      if (!record.text.includes(text)) fail(scope, `deep missing ${text}`);
    }
    await page.press('Tab');
    const tabInside = await page.evaluate(`document.querySelector('#deep-panel').contains(document.activeElement)`);
    if (!tabInside) fail(scope, 'Tab escaped drawer');
    if ((lang === 'en' && width === 1440) || (lang === 'zh' && width === 390)) writeFileSync(`${OUT}s${STEP}-${scope}.png`, await page.screenshot());
    await page.press('Escape');
    await waitFor(page, `!document.querySelector('#deep-panel')?.open && document.activeElement?.classList.contains('deep')`);
    deepEntries.push({ scope, lang, width, height, ...record, tabInside, text: undefined });
  } catch (error) {
    fail(scope, error.stack || error.message);
  } finally {
    await page.close();
  }
}

try {
  const configs = [
    { lang: 'en', width: 1440, height: 900 }, { lang: 'zh', width: 1440, height: 900 },
    { lang: 'en', width: 360, height: 844 }, { lang: 'en', width: 390, height: 844 }, { lang: 'en', width: 430, height: 844 },
    { lang: 'zh', width: 360, height: 844 }, { lang: 'zh', width: 390, height: 844 }, { lang: 'zh', width: 430, height: 844 },
    { lang: 'en', width: 1440, height: 900, reduced: true }, { lang: 'zh', width: 390, height: 844, reduced: true },
    ...(STEP > 1 ? [{ lang: 'en', width: 1440, height: 900, entry: 'previous' }, { lang: 'zh', width: 1440, height: 900, entry: 'previous' }, { lang: 'zh', width: 390, height: 844, entry: 'previous' }] : []),
  ];
  for (const config of NEGATIVE ? configs.slice(0, 1) : configs) await stageEntry(config.lang, config.width, config.height, !!config.reduced, config.entry || 'direct');
  if (!NEGATIVE) for (const lang of ['en', 'zh']) for (const width of [1440, 360, 390, 430]) await deepEntry(lang, width, width === 1440 ? 900 : 844);
} finally {
  await browser.close();
}

const stageStateCount = stageEntries.reduce((sum, entry) => sum + entry.states.length, 0);
const phoneVertical = [360, 390, 430].map((width) => {
  const states = stageEntries.filter((entry) => entry.width === width).flatMap((entry) => entry.states);
  return {
    width,
    maxCaptionTop: Math.max(...states.map((state) => state.captionTop)),
    maxSvgBottom: Math.max(...states.map((state) => state.svgBottom)),
    maxControlsBottom: Math.max(...states.map((state) => state.controlsBottom)),
    maxDocumentHeight: Math.max(...states.map((state) => state.documentHeight)),
    minFirstScreenMechanismCount: Math.min(...states.map((state) => state.firstScreenMechanism ? 1 : 0)),
    firstScreenMechanismObjects: [...new Set(states.map((state) => state.firstScreenMechanism?.id).filter(Boolean))],
  };
});
const report = {
  step: STEP, totalSteps: TOTAL, stageEntryCount: stageEntries.length, stageStateCount,
  reducedStates: stageEntries.filter((entry) => entry.reduced).reduce((sum, entry) => sum + entry.states.length, 0),
  deepEntryCount: deepEntries.length,
  census: { M: stageEntries.every((entry) => entry.reduced || entry.mechanismChanges === FINAL_PHASE + 1) ? 1 : 0, S: 0, F: 0, X: stageEntries.some((entry) => !entry.reduced && entry.mechanismChanges !== FINAL_PHASE + 1) ? 1 : 0 },
  minDesktopFont: Math.min(...stageEntries.filter((entry) => entry.width === 1440).flatMap((entry) => entry.states.map((state) => state.minFont))),
  minPhoneFont: Math.min(...stageEntries.filter((entry) => entry.width < 600).flatMap((entry) => entry.states.map((state) => state.minFont))),
  maxPhoneControlsBottom: Math.max(...stageEntries.filter((entry) => entry.width < 600).flatMap((entry) => entry.states.map((state) => state.controlsBottom))),
  phoneVertical,
  stageEntries, deepEntries, failures,
};
writeFileSync(`${OUT}report-s${STEP}.json`, JSON.stringify(report, null, 2));
console.log(JSON.stringify({ stageEntries: stageEntries.length, stageStateCount, reducedStates: report.reducedStates, deepEntries: deepEntries.length, census: report.census, minDesktopFont: report.minDesktopFont, minPhoneFont: report.minPhoneFont, maxPhoneControlsBottom: report.maxPhoneControlsBottom, phoneVertical, failures }, null, 2));
if (failures.length) process.exitCode = 1;
