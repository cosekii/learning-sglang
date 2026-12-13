import { mkdirSync, writeFileSync } from 'node:fs';
import { launch, sleep } from './lib/browser.mjs';

const BASE = process.env.BASE || 'http://localhost:4964/learning-sglang/omni/ch/21-magenta-rt3-fixed-rows/';
const STEP = Number(process.env.STEP || 2);
const TOTAL = Number(process.env.TOTAL || 2);
const FINAL_PHASE = STEP === 3 ? 4 : 3;
const PAGE_URL = `${BASE}?step=${STEP}`;
const OUT = process.env.OUT || new URL('../.bot/out/omni21-audit/', import.meta.url).pathname;
const NEGATIVE = process.env.NEGATIVE === '1';
const SKIP_DEEP = process.env.SKIP_DEEP === '1';
mkdirSync(OUT, { recursive: true });
const browser = await launch({ port: 0 });
const failures = [], stageEntries = [], deepEntries = [];
const fail = (scope, message) => failures.push(`${scope}: ${message}`);
const expectedBytes = NEGATIVE ? 7681 : 7680;
const counterText = `${String(STEP).padStart(2, '0')} / ${String(TOTAL).padStart(2, '0')}`;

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
  const caption = document.querySelector('.caption');
  const controls = document.querySelector('.controls')?.getBoundingClientRect();
  const counter = document.querySelector('.counter')?.getBoundingClientRect();
  const buttons = [...document.querySelectorAll('.controls .buttons > button, .controls .buttons > a')].map((el) => {
    const r = el.getBoundingClientRect();
    return { width: r.width, top: r.top, bottom: r.bottom };
  }).filter((item) => item.width > 0);
  const gap = parseFloat(getComputedStyle(document.querySelector('.controls .buttons')).columnGap) || 0;
  const firstTop = buttons.length ? Math.min(...buttons.map((item) => item.top)) : 0;
  const firstRow = buttons.filter((item) => Math.abs(item.top - firstTop) < 2);
  return {
    phase: +fig.dataset.animationPhase,
    finalPhase: +fig.dataset.animationFinalPhase,
    counter: document.querySelector('.counter')?.textContent.split(' ').filter(Boolean).join(' '),
    aria: svg.getAttribute('aria-label'),
    captionText: caption?.textContent.split(' ').filter(Boolean).join(' '),
    captionOverflow: caption.scrollHeight - caption.clientHeight,
    visibleText: texts.map((r) => r.text).join(' | '),
    minFont: Math.min(...texts.map((r) => r.size)),
    overflow, overlaps,
    rows: [...svg.querySelectorAll('[data-row]')].map((el) => el.getAttribute('data-row')),
    outputs: svg.querySelectorAll('[data-first-output="empty"]').length,
    calls: [...svg.querySelectorAll('[data-call]')].map((el) => ({
      seq: +el.dataset.call,
      encoder: el.dataset.encoder,
      generation: el.dataset.generation,
      outputPath: el.dataset.outputPath,
      client: el.dataset.client,
      received: el.dataset.received,
      answer: el.dataset.answerInput,
    })),
    lag: +(svg.querySelector('[data-lag]')?.getAttribute('data-lag') || 0),
    frameSamples: +svg.dataset.frameSamples,
    frameBytes: +svg.dataset.frameBytes,
    stepRows: +svg.dataset.stepRows,
    encoderLagMs: +svg.dataset.encoderLagMs || 0,
    documentOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    controlsBottom: controls?.bottom,
    counterBottom: counter?.bottom,
    firstRowWidth: firstRow.reduce((sum, item) => sum + item.width, 0) + Math.max(0, firstRow.length - 1) * gap,
  };
})()`;

function expectedMechanism(state, reduced) {
  const phase = reduced ? FINAL_PHASE : state.phase;
  if (STEP === 1) return {
    rows: phase === 0 ? 0 : phase === 1 ? 4 : 8,
    outputs: phase === 3 ? 2 : 0,
    frameSamples: 1920,
    frameBytes: expectedBytes,
    stepRows: 4,
  };
  if (STEP === 3) {
    const shown = (seq) => phase >= seq - 1;
    const call = (seq) => ({
      seq,
      encoder: shown(seq) ? `a${seq - 1}` : 'waiting',
      generation: shown(seq) ? 'generated' : 'waiting',
      outputPath: shown(seq) ? 'emit' : 'waiting',
      client: !shown(seq) ? 'waiting' : seq === 5 ? 'audio-eos' : 'audio',
      received: shown(seq) ? `${seq}` : 'pending',
      answer: shown(seq) ? `${seq - 1}` : 'pending',
    });
    return {
      calls: [
        { seq: 0, encoder: 'primed', generation: 'skipped', outputPath: 'drop-empty', client: 'empty', received: '1', answer: 'none' },
        { seq: 1, encoder: 'a0', generation: 'generated', outputPath: 'emit', client: 'silence', received: '1', answer: '0' },
        ...[2, 3, 4, 5].map(call),
      ],
      lag: phase >= 4 ? 40 : 0,
      frameSamples: 1920,
      frameBytes: expectedBytes,
      stepRows: 4,
      encoderLagMs: 40,
    };
  }
  return {
    calls: [{
      seq: 0,
      encoder: phase >= 1 ? 'primed' : 'waiting',
      generation: phase >= 1 ? 'skipped' : 'waiting',
      outputPath: phase >= 1 ? 'drop-empty' : 'waiting',
      client: phase >= 1 ? 'empty' : 'waiting',
      received: phase >= 1 ? '1' : '0',
      answer: 'none',
    }, {
      seq: 1,
      encoder: phase >= 2 ? 'a0' : 'waiting',
      generation: phase >= 2 ? 'generated' : 'waiting',
      outputPath: phase >= 2 ? 'emit' : 'waiting',
      client: phase >= 2 ? 'silence' : 'waiting',
      received: phase >= 2 ? '1' : 'pending',
      answer: phase >= 2 ? '0' : 'pending',
    }],
    lag: phase >= 3 ? 40 : 0,
    frameSamples: 1920,
    frameBytes: expectedBytes,
    stepRows: 4,
    encoderLagMs: 40,
  };
}

async function stageEntry(lang, width, height, reduced = false, entry = 'direct') {
  const scope = `${lang}-${width}-${entry}${reduced ? '-reduced' : ''}`;
  const page = await browser.tab({ width, height, mobile: width < 600, reducedMotion: reduced });
  const states = [], signatures = new Set();
  try {
    const url = `${BASE}?step=${entry === 'previous' ? STEP - 1 : STEP}`;
    await page.goto(url);
    await page.evaluate(`localStorage.setItem('lang','${lang}'); localStorage.setItem('deep','0')`);
    await page.goto(url);
    if (entry === 'previous') {
      await waitFor(page, `document.querySelector('figure.viz')?.dataset.animationStep === '${STEP - 2}'`);
      await sleep(800);
      await page.press('ArrowRight');
    }
    await waitFor(page, `document.querySelector('figure.viz')?.dataset.animationStep === '${STEP - 1}'`);
    const seen = new Set(), started = Date.now();
    while (Date.now() - started < 15000) {
      let state = await page.evaluate(stateExpression);
      if (!seen.has(state.phase)) {
        await sleep(300);
        state = await page.evaluate(stateExpression);
        seen.add(state.phase);
        states.push(state);
        const actual = STEP === 1
          ? { rows: state.rows.length, outputs: state.outputs, frameSamples: state.frameSamples, frameBytes: state.frameBytes, stepRows: state.stepRows }
          : { calls: state.calls, lag: state.lag, frameSamples: state.frameSamples, frameBytes: state.frameBytes, stepRows: state.stepRows, encoderLagMs: state.encoderLagMs };
        const expected = expectedMechanism(state, reduced);
        signatures.add(STEP === 1 ? `${actual.rows}|${actual.outputs}` : `${JSON.stringify(actual.calls)}|${actual.lag}`);
        if (JSON.stringify(actual) !== JSON.stringify(expected)) fail(scope, `phase ${state.phase} mechanism ${JSON.stringify({ actual, expected })}`);
        if (state.counter !== counterText) fail(scope, `counter ${state.counter}`);
        if (state.aria !== state.captionText) fail(scope, 'ARIA/caption mismatch');
        for (const item of state.overflow) fail(scope, `phase ${state.phase} overflow ${JSON.stringify(item)}`);
        for (const item of state.overlaps) fail(scope, `phase ${state.phase} overlap ${JSON.stringify(item)}`);
        if (state.documentOverflow > 1 || state.captionOverflow > 1) fail(scope, `page=${state.documentOverflow} caption=${state.captionOverflow}`);
        if (state.minFont < 10) fail(scope, `phase ${state.phase} font ${state.minFont}`);
        if (width < 600 && (state.controlsBottom > height + 1 || state.counterBottom > height + 1)) fail(scope, `controls below viewport ${state.controlsBottom}/${state.counterBottom}>${height}`);
        if (width < 600 && state.firstRowWidth > width - 24 + 1) fail(scope, `first control row ${state.firstRowWidth}>${width - 24}`);
        if (state.phase === FINAL_PHASE) {
          const required = STEP === 1
            ? ['1,920', '7,680', lang === 'zh' ? '伴奏' : 'accompaniment', lang === 'zh' ? '全零波形' : 'zero waveform', lang === 'zh' ? '客户端无音频' : 'client audio: empty', lang === 'zh' ? (width === 1440 ? '未进行生成' : '未生成') : 'generation skipped']
            : STEP === 2
              ? width === 1440
                ? ['7,680 B', '40 ms', lang === 'zh' ? 'seq = 调用编号，从 0 数' : 'seq = call number, starting at 0', lang === 'zh' ? 'frames_received：调用前 0 → 调用后 1' : 'frames_received: before 0 → after 1', lang === 'zh' ? 'encoder：A0 数据现在准备好了' : 'encoder: A0 data is ready now', lang === 'zh' ? 'model：做出 A0 的声音回答 · 40 ms 零声音' : "model: makes A0's sound answer · 40 ms of zero sound", lang === 'zh' ? '服务器：丢掉零声音 → 内部空消息 → 你的 app 没有音频' : 'server: zero sound dropped → empty note inside → your app gets no audio', lang === 'zh' ? '服务器：保留 A0 回答 → 你的 app：PCM16' : 'server: keeps A0 answer → your app: PCM16', lang === 'zh' ? '在流时间 0 ms 开始' : 'starts at stream 0 ms', lang === 'zh' ? 'A1 还在等。哪次调用回答它？' : 'A1 is still waiting. Which call answers it?']
                : ['7,680 B', 'start 0 ms · 40 ms long', lang === 'zh' ? 'seq = 调用编号' : 'seq = call #', lang === 'zh' ? 'received：调用前 0 → 调用后 1' : 'received: before 0 → after 1', lang === 'zh' ? '调用前已收 1 帧 · A0 数据好了' : 'received before = 1 · A0 data ready', lang === 'zh' ? 'model：做出 A0 的零声音回答' : "model: makes A0's silent answer", lang === 'zh' ? '服务器：丢弃零声音 → 内部空 → app 无音频' : 'server: drop zeros → empty inside → app: no audio', lang === 'zh' ? '服务器：保留并发给 app：PCM16' : 'server: keep + send → app: PCM16', lang === 'zh' ? '哪次调用回答 A1？' : 'Which call answers A1?']
              : width === 1440
                ? ['7,680 B', '160–200 ms', '0 B → +1 silent frame', lang === 'zh' ? '输入结束：你发 0 B' : 'end of input: 0 B from you', lang === 'zh' ? '服务器补 1 帧静音' : 'server adds 1 silent frame', lang === 'zh' ? '流开始时间 = 回答音频里的位置' : 'stream start = position in the answer audio', lang === 'zh' ? '5 个输入 A0–A4 → 5 个回答 A0–A4' : '5 inputs A0–A4 → 5 answers A0–A4', lang === 'zh' ? 'drums = 把伴奏设为鼓声的 role 或 style 文字' : 'drums = text setting the accompaniment role or style to drums']
                : ['7,680 B', '160–200 ms', '0 B → +1 silent', lang === 'zh' ? '回答音频 160–200 ms · 随后结束' : 'in answer audio · then end', lang === 'zh' ? '5 个输入 → 5 个回答' : '5 inputs → 5 answers', lang === 'zh' ? 'drums = 要鼓声伴奏的文字' : 'drums = text asking for drum accompaniment'];
          const equations = STEP === 1
            ? width === 1440
              ? ['1 live + 3 padding = 4', '4 live + 0 padding = 4', 'STEP_ROWS = MAX_STREAMS = 4']
              : ['1 live + 3 pad = 4', '4 live + 0 pad = 4', 'STEP_ROWS = MAX_STREAMS = 4']
            : [];
          for (const text of [...required, ...equations]) if (!state.visibleText.includes(text)) fail(scope, `final missing ${text}`);
          if (state.visibleText.includes('{MRT3_STEP_ROWS}')) fail(scope, 'unrendered numeric placeholder');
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
  const page = await browser.tab({ width, height, mobile: width < 600 });
  try {
    await page.goto(PAGE_URL);
    await page.evaluate(`localStorage.setItem('lang','${lang}'); localStorage.setItem('deep','0')`);
    await page.goto(PAGE_URL);
    await waitFor(page, `(() => { const f = document.querySelector('figure.viz'); return f && f.dataset.animationPhase === f.dataset.animationFinalPhase; })()`);
    await page.press('D');
    await waitFor(page, `document.querySelector('#deep-panel')?.open === true`);
    const record = await page.evaluate(`(() => {
      const panel = document.querySelector('#deep-panel');
      const body = document.querySelector('.deep-body');
      const br = body.getBoundingClientRect();
      const outside = (el) => {
        const r = el.getBoundingClientRect();
        return Math.max(br.left - r.left, r.right - br.right, 0);
      };
      const visibleBody = body.cloneNode(true);
      visibleBody.querySelectorAll('.katex-mathml').forEach((el) => el.remove());
      const figures = [...document.querySelectorAll('figure.viz svg text')].filter((el) => getComputedStyle(el).display !== 'none').map((el) => {
        const ctm = el.getScreenCTM();
        return parseFloat(getComputedStyle(el).fontSize) * (ctm ? Math.hypot(ctm.b, ctm.d) : 1);
      });
      const caption = document.querySelector('.caption');
      return {
        expanded: document.querySelector('button.deep')?.getAttribute('aria-expanded'),
        open: panel.open,
        focusInside: panel.contains(document.activeElement),
        heading: body.querySelector('h2')?.textContent,
        text: body.textContent.split(' ').filter(Boolean).join(' '),
        bodyOverflow: body.scrollWidth - body.clientWidth,
        documentOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        formulaOverflow: [...body.querySelectorAll('.katex-display')].map((el) => el.scrollWidth - el.clientWidth),
        mathOverflow: [...body.querySelectorAll('.katex')].map(outside),
        tableOverflow: [...body.querySelectorAll('table')].map(outside),
        rawMath: visibleBody.textContent.includes('$$'),
        katexErrors: body.querySelectorAll('.katex-error').length,
        minStageFont: Math.min(...figures),
        captionOverflow: caption.scrollHeight - caption.clientHeight,
        counter: document.querySelector('.counter')?.textContent.split(' ').filter(Boolean).join(' '),
      };
    })()`);
    if (record.expanded !== 'true' || !record.open || !record.focusInside) fail(scope, 'drawer identity or focus failed');
    if (record.counter !== counterText || !record.heading?.includes(lang === 'zh' ? `第 ${STEP} 步` : `Step ${STEP}`)) fail(scope, `wrong drawer step ${record.counter} ${record.heading}`);
    if (record.bodyOverflow > 1 || record.documentOverflow > 1) fail(scope, `drawer overflow body=${record.bodyOverflow} page=${record.documentOverflow}`);
    if ([...record.formulaOverflow, ...record.mathOverflow, ...record.tableOverflow].some((n) => n > 1)) fail(scope, 'formula or table overflow');
    if (record.rawMath || record.katexErrors) fail(scope, 'raw math or KaTeX error');
    if (record.minStageFont < 10 || record.captionOverflow > 1) fail(scope, `drawer-open stage font=${record.minStageFont} caption=${record.captionOverflow}`);
    const requiredDeep = STEP === 1
      ? ['ba4b275c828b6dfa2fce9baf418f82b2f67b18cf', '1,920', '7,680', lang === 'zh' ? '不是延迟测量' : 'not a latency measurement']
      : STEP === 2
        ? ['ba4b275c828b6dfa2fce9baf418f82b2f67b18cf', '1,920', '7,680', '40 ms', 'seq=1', lang === 'zh' ? '未运行模型' : 'not a model run']
        : ['ba4b275c828b6dfa2fce9baf418f82b2f67b18cf', '1,920', '7,680', '160 ms', 'seq=5', lang === 'zh' ? '构造的 A4' : 'constructed A4', lang === 'zh' ? '未运行模型' : 'not a model run'];
    for (const text of requiredDeep) {
      if (!record.text.includes(text)) fail(scope, `deep missing ${text}`);
    }
    await page.press('Tab');
    const tabInside = await page.evaluate(`document.querySelector('#deep-panel').contains(document.activeElement)`);
    if (!tabInside) fail(scope, 'Tab escaped drawer');
    if ((lang === 'en' && width === 1440) || (lang === 'zh' && width === 390)) writeFileSync(`${OUT}s${STEP}-${scope}.png`, await page.screenshot());
    await page.press('Escape');
    await waitFor(page, `!document.querySelector('#deep-panel')?.open && document.activeElement?.classList.contains('deep')`);
    deepEntries.push({ scope, lang, width, height, ...record, text: undefined, tabInside });
  } catch (error) {
    fail(scope, error.stack || error.message);
  } finally {
    await page.close();
  }
}

try {
  const configs = [
    { lang: 'en', width: 1440, height: 900 },
    { lang: 'zh', width: 1440, height: 900 },
    { lang: 'en', width: 360, height: 844 },
    { lang: 'en', width: 390, height: 844 },
    { lang: 'en', width: 430, height: 844 },
    { lang: 'zh', width: 360, height: 844 },
    { lang: 'zh', width: 390, height: 844 },
    { lang: 'zh', width: 430, height: 844 },
    { lang: 'en', width: 1440, height: 900, reduced: true },
    { lang: 'zh', width: 390, height: 844, reduced: true },
  ];
  for (const config of NEGATIVE ? configs.slice(0, 1) : configs) await stageEntry(config.lang, config.width, config.height, !!config.reduced);
  if (STEP > 1 && !NEGATIVE) for (const config of [configs[0], configs[1], configs[6]]) await stageEntry(config.lang, config.width, config.height, false, 'previous');
  if (!SKIP_DEEP) for (const lang of ['en', 'zh']) for (const width of [1440, 360, 390, 430]) await deepEntry(lang, width, width === 1440 ? 900 : 844);
} finally {
  await browser.close();
}

const stageStateCount = stageEntries.reduce((sum, entry) => sum + entry.states.length, 0);
const report = {
  step: STEP, totalSteps: TOTAL, stageEntryCount: stageEntries.length, stageStateCount,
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
