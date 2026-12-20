import { mkdirSync, writeFileSync } from 'node:fs';
import { launch, sleep } from './lib/browser.mjs';

const BASE = process.env.BASE || 'http://localhost:4969/learning-sglang/omni/ch/24-magenta-rt3-row-reuse/';
const OUT = process.env.OUT || new URL('../.bot/out/omni24-audit/', import.meta.url).pathname;
const STEP = Number(process.env.STEP || 1);
const TOTAL = Number(process.env.TOTAL || 1);
const SKIP_DEEP = process.env.SKIP_DEEP === '1';
const NEGATIVE = process.env.NEGATIVE === '1';
const FINAL_PHASE = [4, 5, 4, 4, 25, 4, 7][STEP - 1];
const COUNTER = `${String(STEP).padStart(2, '0')} / ${String(TOTAL).padStart(2, '0')}`;
mkdirSync(OUT, { recursive: true });
const browser = await launch({ port: 0 });
const failures = [], stageEntries = [], deepEntries = [];
const fail = (scope, message) => failures.push(`${scope}: ${message}`);

async function waitFor(page, expression, timeout = 40000) {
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
    .map((r) => ({ text: r.text, left: r.left - sr.left, right: r.right - sr.right }));
  const overlaps = [];
  for (let i = 0; i < texts.length; i++) for (let j = i + 1; j < texts.length; j++) {
    const a = texts[i], b = texts[j];
    const x = Math.min(a.right, b.right) - Math.max(a.left, b.left);
    const y = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
    if (x > 1 && y > 1) overlaps.push([a.text, b.text, x, y]);
  }
  const caption = document.querySelector('.caption');
  const controls = document.querySelector('.controls')?.getBoundingClientRect();
  const counter = document.querySelector('.counter')?.getBoundingClientRect();
  return {
    phase: +fig.dataset.animationPhase,
    counter: document.querySelector('.counter')?.textContent.split(' ').filter(Boolean).join(' '),
    aria: svg.getAttribute('aria-label'),
    captionText: caption?.textContent.split(' ').filter(Boolean).join(' '),
    captionOverflow: caption.scrollHeight - caption.clientHeight,
    visibleText: texts.map((r) => r.text).join(' | '),
    minFont: Math.min(...texts.map((r) => r.size)), overflow, overlaps,
    row: +svg.dataset.reuseRow,
    host: svg.dataset.hostState,
    free: svg.dataset.freeRow,
    retained: svg.dataset.retainedCaches,
    output: svg.dataset.outputIndependent,
    acquire: svg.dataset.acquireState, codec: svg.dataset.codecState, modelReset: svg.dataset.modelReset,
    controls: svg.dataset.controlState, retainedState: svg.dataset.retainedState, bOutput: svg.dataset.bOutput,
    primerEncode: svg.dataset.primerEncode, primerGates: svg.dataset.primerGates, primerOutput: svg.dataset.primerOutput,
    primerCounters: svg.dataset.primerCounters, encodeFirst: svg.dataset.encodeFirst, decodeFirst: svg.dataset.decodeFirst,
    windowDistances: svg.dataset.windowDistances, windowWrite: svg.dataset.windowWrite,
    windowValid: svg.dataset.windowValid, windowReadable: svg.dataset.windowReadable,
    depthLevel: svg.dataset.depthLevel, depthValid: svg.dataset.depthValid, depthCodes: svg.dataset.depthCodes,
    depthOrder: svg.dataset.depthOrder, depthNext: svg.dataset.depthNext,
    firstFrames: svg.dataset.firstDecodeFrames, firstOutput: svg.dataset.firstDecodeOutput,
    firstFlag: svg.dataset.firstDecodeFlag, firstCounters: svg.dataset.firstDecodeCounters, firstNext: svg.dataset.firstDecodeNext,
    secondDistances: svg.dataset.secondDistances, secondWrite: svg.dataset.secondWrite, secondValid: svg.dataset.secondValid,
    secondReadable: svg.dataset.secondReadable, secondCodes: svg.dataset.secondCodes, secondDecode: svg.dataset.secondDecode,
    secondCounters: svg.dataset.secondCounters, secondClose: svg.dataset.secondClose,
    objects: [...svg.querySelectorAll('[data-reuse-object]')].map((el) => [el.dataset.reuseObject, el.dataset.state || el.getAttribute('data-state') || '']),
    documentOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    controlsBottom: controls?.bottom, counterBottom: counter?.bottom,
  };
})()`;

function expectedMechanism(state, reduced) {
  const phase = reduced ? FINAL_PHASE : state.phase;
  if (STEP === 2) return {
    acquire: phase >= 1 ? 'acquired' : 'free', codec: phase >= 2 ? 'reset' : 'old',
    modelReset: phase >= 3 ? 'done' : 'old', controls: phase >= 4 ? 'configured' : 'old',
    retainedState: phase >= 5 ? 'confirmed' : 'stored', bOutput: 'allocated',
  };
  if (STEP === 3) return {
    primerEncode: phase >= 1 ? 'ran' : 'waiting', primerGates: phase >= 2 ? 'skipped' : 'waiting',
    primerOutput: phase >= 3 ? 'zero' : 'waiting', primerCounters: phase >= 4 ? 'received1-frame0' : 'waiting',
    encodeFirst: phase >= 1 ? '0' : '1', decodeFirst: '1',
  };
  if (STEP === 4) return {
    windowDistances: phase >= 1 ? '0,4,3,2,1' : 'waiting', windowWrite: phase >= 2 ? 'B0-slot0' : 'waiting',
    windowValid: phase >= 3 ? '1,0,0,0,0' : 'waiting', windowReadable: phase >= 4 ? 'B0-only' : 'waiting',
  };
  if (STEP === 5) {
    const level = Math.min(Math.max(Math.floor((phase - 1) / 2), 0), 11);
    const boundary = phase >= 25 ? 11 : phase >= 2 && phase % 2 === 0 ? level : level - 1;
    return {
      depthLevel: phase >= 25 ? 'complete' : phase >= 1 ? String(level) : 'waiting',
      depthValid: phase >= 1 ? Array.from({ length: 12 }, (_, i) => Number(i <= (phase >= 25 ? 1 : level))).join(',') : 'waiting',
      depthCodes: phase >= 1 && boundary >= 0 ? (NEGATIVE ? `B-through-${Math.max(boundary - 1, 0)}` : `B-through-${boundary}`) : 'A-through-11',
      depthOrder: phase >= 25 ? 'full-chain' : phase >= 1 ? (NEGATIVE ? 'logits-sample-code' : phase % 2 === 1 ? 'write-attend' : 'logits-sample-code') : 'waiting',
      depthNext: phase >= 25 ? 'first-decode' : 'waiting',
    };
  }
  if (STEP === 6) return {
    firstFrames: phase >= 1 ? 'w1' : 'waiting',
    firstOutput: phase >= 2 ? (NEGATIVE ? 'nonzero' : 'zero') : 'waiting',
    firstFlag: phase >= 3 ? 'cleared' : 'first',
    firstCounters: phase >= 3 ? 'received2-generated1-frame1' : 'waiting',
    firstNext: phase >= 4 ? 'frame1' : 'waiting',
  };
  if (STEP === 7) return {
    secondDistances: phase >= 1 ? '1,0,4,3,2' : 'waiting', secondWrite: phase >= 2 ? 'B1-slot1' : 'waiting',
    secondValid: phase >= 3 ? '1,1,0,0,0' : 'waiting', secondReadable: phase >= 4 ? 'B0-B1' : 'waiting',
    secondCodes: phase >= 5 ? 'replaced-frame1' : 'waiting', secondDecode: phase >= 6 ? 'not-forced-zero' : 'waiting',
    secondCounters: phase >= 6 ? 'received3-generated2-frame2' : 'waiting',
    secondClose: phase >= 7 ? (NEGATIVE ? 'output-lost' : 'closed-output-kept') : 'waiting',
  };
  return {
    row: 4,
    host: phase === 0 ? 'held' : phase === 1 ? 'closing' : 'removed',
    free: phase >= 2 ? '4' : 'none',
    retained: phase >= 3 ? (NEGATIVE ? '6' : '5') : 'unmarked',
    output: phase >= 4 ? 'shown' : 'waiting',
    row4: phase >= 2 ? 'free' : 'held',
  };
}

async function stageEntry(lang, width, height, reduced = false, entry = 'direct') {
  const scope = `${lang}-${width}-${entry}${reduced ? '-reduced' : ''}`;
  const page = await browser.tab({ width, height, mobile: width < 600, reducedMotion: reduced });
  const states = [], signatures = new Set();
  try {
    await page.goto(BASE);
    await page.evaluate(`localStorage.setItem('lang','${lang}'); localStorage.setItem('deep','0')`);
    await page.goto(`${BASE}?step=${entry === 'previous' ? STEP - 1 : STEP}`);
    if (entry === 'previous') {
      await waitFor(page, `document.querySelector('figure.viz')?.dataset.animationStep === '${STEP - 2}'`);
      await sleep(800);
      await page.press('ArrowRight');
    }
    await waitFor(page, `document.querySelector('figure.viz')?.dataset.animationStep === '${STEP - 1}'`);
    const seen = new Set(), started = Date.now();
    while (Date.now() - started < 40000) {
      let state = await page.evaluate(stateExpression);
      if (!seen.has(state.phase)) {
        await sleep(100);
        state = await page.evaluate(stateExpression);
        seen.add(state.phase);
        states.push(state);
        const expected = expectedMechanism(state, reduced);
        const row4 = state.objects.find(([name]) => name === 'row-4')?.[1];
        const actual = STEP === 2
          ? { acquire: state.acquire, codec: state.codec, modelReset: state.modelReset, controls: state.controls, retainedState: state.retainedState, bOutput: state.bOutput }
          : STEP === 3
          ? { primerEncode: state.primerEncode, primerGates: state.primerGates, primerOutput: state.primerOutput, primerCounters: state.primerCounters, encodeFirst: state.encodeFirst, decodeFirst: state.decodeFirst }
          : STEP === 4
          ? { windowDistances: state.windowDistances, windowWrite: state.windowWrite, windowValid: state.windowValid, windowReadable: state.windowReadable }
          : STEP === 5
          ? { depthLevel: state.depthLevel, depthValid: state.depthValid, depthCodes: state.depthCodes, depthOrder: state.depthOrder, depthNext: state.depthNext }
          : STEP === 6
          ? { firstFrames: state.firstFrames, firstOutput: state.firstOutput, firstFlag: state.firstFlag, firstCounters: state.firstCounters, firstNext: state.firstNext }
          : STEP === 7
          ? { secondDistances: state.secondDistances, secondWrite: state.secondWrite, secondValid: state.secondValid, secondReadable: state.secondReadable, secondCodes: state.secondCodes, secondDecode: state.secondDecode, secondCounters: state.secondCounters, secondClose: state.secondClose }
          : { row: state.row, host: state.host, free: state.free, retained: state.retained, output: state.output, row4 };
        signatures.add(JSON.stringify(actual));
        if (JSON.stringify(actual) !== JSON.stringify(expected)) fail(scope, `phase ${state.phase} mechanism ${JSON.stringify({ actual, expected })}`);
        if (state.counter !== COUNTER) fail(scope, `counter ${state.counter}`);
        if (state.aria !== state.captionText) fail(scope, `ARIA/caption mismatch: ${state.aria} != ${state.captionText}`);
        if (STEP === 1) {
          const identity = lang === 'zh'
            ? state.visibleText.includes('Ch.23') && state.visibleText.includes('构造') && state.visibleText.includes('不是 L')
            : state.visibleText.includes('Ch.23') && state.visibleText.includes('new constructed') && (state.visibleText.includes('not L') || state.visibleText.includes('≠ L'));
          if (!identity) fail(scope, `phase ${state.phase} Ch.23→new-A identity handoff missing`);
          if (width < 600 && !state.visibleText.includes(lang === 'zh' ? '调用方' : 'with the caller')) fail(scope, `phase ${state.phase} caller framing missing`);
        }
        for (const item of state.overflow) fail(scope, `phase ${state.phase} overflow ${JSON.stringify(item)}`);
        for (const item of state.overlaps) fail(scope, `phase ${state.phase} overlap ${JSON.stringify(item)}`);
        if (state.documentOverflow > 1 || state.captionOverflow > 1) fail(scope, `page=${state.documentOverflow} caption=${state.captionOverflow}`);
        if (state.minFont < 10) fail(scope, `phase ${state.phase} font ${state.minFont}`);
        if (width < 600 && (state.controlsBottom > height + 1 || state.counterBottom > height + 1)) fail(scope, `controls below viewport ${state.controlsBottom}/${state.counterBottom}>${height}`);
        if (state.phase === FINAL_PHASE) {
          if (STEP === 5) {
            const depthStates = state.objects.filter(([name]) => name.startsWith('depth-kv-')).map(([, value]) => value);
            const current = depthStates.filter((value) => value === 'B-current');
            const written = depthStates.filter((value) => value === 'B-written');
            if (current.length || written.length !== 12) fail(scope, `final depth highlight states ${JSON.stringify({ current, written: written.length })}`);
          }
          const required = STEP === 7 ? ['B1', 'A2', 'B.raw[1:]', 'close_row(4)', 'received 2→3'] : STEP === 6 ? ['w1', 'B.raw[1]', '1→0', 'frame_index'] : STEP === 5 ? (lang === 'zh' ? ['c11', '第 1 级', '9→4', 'code 7→0'] : ['c11', 'level 1', '9→4', 'code 7→0']) : STEP === 4 ? ['B0', 'A1', 'valid'] : STEP === 3 ? ['B.raw[0]', 'frame_index', 'decode first', 'B0 ='] : STEP === 2 ? ['A0–A4', 'B.raw', 'first'] : [lang === 'zh' ? '五个窗口格' : 'five window slots', 'A.raw', '50', '51'];
          for (const text of required) {
            if (!state.visibleText.includes(text)) fail(scope, `final missing ${text}`);
          }
          if (reduced && (state.visibleText.includes('loops') || state.visibleText.includes('循环'))) fail(scope, 'loop badge visible in reduced-motion final state');
        }
        if (states.length === 1 && ((lang === 'en' && width === 1440) || (lang === 'zh' && width === 390))) writeFileSync(`${OUT}s${STEP}-${scope}-early.png`, await page.screenshot());
        if (state.phase === FINAL_PHASE && ((lang === 'en' && width === 1440) || (lang === 'zh' && width === 390))) writeFileSync(`${OUT}s${STEP}-${scope}-final.png`, await page.screenshot());
      }
      if (seen.has(FINAL_PHASE) || (reduced && seen.size)) break;
      await sleep(80);
    }
    if (!reduced && seen.size !== FINAL_PHASE + 1) fail(scope, `expected phases 0–${FINAL_PHASE}, got ${[...seen]}`);
    if (reduced && (!seen.has(FINAL_PHASE) || states.length !== 1)) fail(scope, 'reduced motion did not land directly on final phase');
    if (signatures.size < (reduced ? 1 : FINAL_PHASE + 1)) fail(scope, `mechanism changes ${signatures.size}`);
    stageEntries.push({ scope, lang, width, height, reduced, entry, mechanismChanges: signatures.size, states });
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
    await page.goto(BASE);
    await page.evaluate(`localStorage.setItem('lang','${lang}'); localStorage.setItem('deep','0')`);
    await page.goto(`${BASE}?step=${STEP}`);
    await waitFor(page, `(() => { const f = document.querySelector('figure.viz'); return f && f.dataset.animationStep === '${STEP - 1}' && f.dataset.animationPhase === f.dataset.animationFinalPhase; })()`);
    await page.press('D');
    await waitFor(page, `document.querySelector('#deep-panel')?.open === true`);
    const record = await page.evaluate(`(() => {
      const panel = document.querySelector('#deep-panel');
      const body = document.querySelector('.deep-body');
      const br = body.getBoundingClientRect();
      const outside = (el) => { const r = el.getBoundingClientRect(); return Math.max(br.left - r.left, r.right - br.right, 0); };
      return {
        expanded: document.querySelector('button.deep')?.getAttribute('aria-expanded'), open: panel.open,
        focusInside: panel.contains(document.activeElement), heading: body.querySelector('h2')?.textContent,
        text: body.textContent.split(' ').filter(Boolean).join(' '),
        bodyOverflow: body.scrollWidth - body.clientWidth,
        documentOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        formulaOverflow: [...body.querySelectorAll('.katex-display')].map((el) => el.scrollWidth - el.clientWidth),
        mathOverflow: [...body.querySelectorAll('.katex')].map(outside), tableOverflow: [...body.querySelectorAll('table')].map(outside),
        katexErrors: body.querySelectorAll('.katex-error').length,
        counter: document.querySelector('.counter')?.textContent.split(' ').filter(Boolean).join(' '),
      };
    })()`);
    if (record.expanded !== 'true' || !record.open || !record.focusInside) fail(scope, 'drawer identity or focus failed');
    if (record.counter !== COUNTER || !record.heading?.includes(lang === 'zh' ? `第 ${STEP} 步` : `Step ${STEP}`)) fail(scope, `wrong drawer step ${record.counter} ${record.heading}`);
    if (record.bodyOverflow > 1 || record.documentOverflow > 1) fail(scope, `drawer overflow body=${record.bodyOverflow} page=${record.documentOverflow}`);
    if ([...record.formulaOverflow, ...record.mathOverflow, ...record.tableOverflow].some((n) => n > 1)) fail(scope, 'formula or table overflow');
    if (record.katexErrors) fail(scope, 'KaTeX error');
    const requiredDeep = STEP === 7
      ? ['7dd20aa233176d1baf64c6abc44c662968c22efa', 'depthformer.py:443-455,594', 'offline.py:172-217', 'output[1:]', lang === 'zh' ? '不展开' : 'Not expanded']
      : STEP === 6
      ? ['7dd20aa233176d1baf64c6abc44c662968c22efa', 'spectrostream.py:390-425', 'depthformer.py:594', '1 - state.is_first_step', lang === 'zh' ? '不展开' : 'Not expanded']
      : STEP === 5
      ? ['7dd20aa233176d1baf64c6abc44c662968c22efa', 'depthformer.py:239-246,540-586', 'architecture.py:70,72', 'depth_slot_valid[level]', lang === 'zh' ? '不展开' : 'Not expanded']
      : STEP === 4
      ? ['7dd20aa233176d1baf64c6abc44c662968c22efa', 'depthformer.py:443-455', 'transformer.py:81-112,198-220', 'slot_distances <= frame_index', lang === 'zh' ? '不展开' : 'Not expanded']
      : STEP === 3
      ? ['7dd20aa233176d1baf64c6abc44c662968c22efa', 'engine.py:159-232', 'spectrostream.py:368-425', 'frames_received > 0', lang === 'zh' ? '不展开' : 'Not expanded']
      : STEP === 2
      ? ['7dd20aa233176d1baf64c6abc44c662968c22efa', 'engine.py:96-149', 'spectrostream.py:258-266', 'MASKED_TOKEN', lang === 'zh' ? '不展开' : 'Not expanded']
      : ['7dd20aa233176d1baf64c6abc44c662968c22efa', 'close_row', 'spectrostream_graph.py:72-85,129-142', lang === 'zh' ? '不展开' : 'Not expanded', lang === 'zh' ? '第 23 章第 4 步' : 'Ch.23 Step 4', lang === 'zh' ? '新的构造例 A' : 'new constructed example A'];
    for (const text of requiredDeep) {
      if (!record.text.includes(text)) fail(scope, `deep missing ${text}`);
    }
    await page.press('Tab');
    if (!await page.evaluate(`document.querySelector('#deep-panel').contains(document.activeElement)`)) fail(scope, 'Tab escaped drawer');
    if ((lang === 'en' && width === 1440) || (lang === 'zh' && width === 390)) writeFileSync(`${OUT}s${STEP}-${scope}.png`, await page.screenshot());
    await page.press('Escape');
    await waitFor(page, `!document.querySelector('#deep-panel')?.open && document.activeElement?.classList.contains('deep')`);
    deepEntries.push({ scope, lang, width, height, ...record, text: undefined });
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
    ...(STEP > 1 ? [{ lang: 'en', width: 1440, height: 900, entry: 'previous' }, { lang: 'zh', width: 1440, height: 900, entry: 'previous' }, { lang: 'zh', width: 390, height: 844, entry: 'previous' }] : []),
    { lang: 'en', width: 1440, height: 900, reduced: true }, { lang: 'zh', width: 390, height: 844, reduced: true },
  ];
  for (const config of NEGATIVE ? configs.slice(0, 1) : configs) await stageEntry(config.lang, config.width, config.height, !!config.reduced, config.entry || 'direct');
  if (!SKIP_DEEP && !NEGATIVE) for (const lang of ['en', 'zh']) for (const width of [1440, 360, 390, 430]) await deepEntry(lang, width, width === 1440 ? 900 : 844);
} finally {
  await browser.close();
}
const stageStateCount = stageEntries.reduce((sum, entry) => sum + entry.states.length, 0);
const report = {
  step: STEP, stageEntryCount: stageEntries.length, stageStateCount,
  reducedStates: stageEntries.filter((entry) => entry.reduced).reduce((sum, entry) => sum + entry.states.length, 0),
  deepEntryCount: deepEntries.length,
  census: { M: stageEntries.every((entry) => entry.reduced || entry.mechanismChanges === FINAL_PHASE + 1) ? 1 : 0, S: 0, F: 0, X: stageEntries.some((entry) => !entry.reduced && entry.mechanismChanges !== FINAL_PHASE + 1) ? 1 : 0 },
  minDesktopFont: Math.min(...stageEntries.filter((entry) => entry.width === 1440).flatMap((entry) => entry.states.map((state) => state.minFont))),
  minPhoneFont: Math.min(...stageEntries.filter((entry) => entry.width < 600).flatMap((entry) => entry.states.map((state) => state.minFont))),
  maxPhoneControlsBottom: Math.max(...stageEntries.filter((entry) => entry.width < 600).flatMap((entry) => entry.states.map((state) => state.controlsBottom))),
  stageEntries, deepEntries, failures,
};
writeFileSync(`${OUT}report-s${STEP}.json`, JSON.stringify(report, null, 2));
console.log(JSON.stringify({ stageEntries: stageEntries.length, stageStateCount, reducedStates: report.reducedStates, deepEntries: deepEntries.length, census: report.census, minDesktopFont: report.minDesktopFont, minPhoneFont: report.minPhoneFont, maxPhoneControlsBottom: report.maxPhoneControlsBottom, failures }, null, 2));
if (failures.length) process.exitCode = 1;
