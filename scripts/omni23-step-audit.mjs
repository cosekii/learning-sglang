import { mkdirSync, writeFileSync } from 'node:fs';
import { launch, sleep } from './lib/browser.mjs';

const BASE = process.env.BASE || 'http://localhost:4967/learning-sglang/omni/ch/23-magenta-rt3-output-alignment/';
const OUT = process.env.OUT || new URL('../.bot/out/omni23-audit/', import.meta.url).pathname;
const NEGATIVE = process.env.NEGATIVE === '1';
const SKIP_DEEP = process.env.SKIP_DEEP === '1';
const FINAL_PHASE = 26;
mkdirSync(OUT, { recursive: true });
const browser = await launch({ port: 0 });
const failures = [], stageEntries = [], deepEntries = [];
const fail = (scope, message) => failures.push(`${scope}: ${message}`);
const expectedFrames = NEGATIVE ? 10 : 9;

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
    .map((r) => ({ text: r.text, left: r.left - sr.left, right: r.right - sr.right, top: r.top - sr.top, bottom: r.bottom - sr.bottom }));
  const overlaps = [];
  for (let i = 0; i < texts.length; i++) for (let j = i + 1; j < texts.length; j++) {
    const a = texts[i], b = texts[j];
    const x = Math.min(a.right, b.right) - Math.max(a.left, b.left);
    const y = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
    if (x > 1 && y > 1) overlaps.push([a.text, b.text, x, y]);
  }
  const slots = (name) => [...svg.querySelectorAll('[data-' + name + '-slot]')].map((el) => ({
    index: +el.getAttribute('data-' + name + '-slot'), value: el.dataset.value, state: el.dataset.state,
  }));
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
    offlineFrames: +svg.dataset.offlineFrames,
    contentLead: +svg.dataset.contentLead,
    result: svg.dataset.offlineResult,
    omissionNote: svg.dataset.omissionNote,
    summary: !!svg.querySelector('[data-offline-summary]'),
    stream: slots('stream'), content: slots('content'),
    documentOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    controlsBottom: controls?.bottom,
    counterBottom: counter?.bottom,
    firstRowWidth: firstRow.reduce((sum, item) => sum + item.width, 0) + Math.max(0, firstRow.length - 1) * gap,
  };
})()`;

function expectedMechanism(state, reduced) {
  const phase = reduced ? FINAL_PHASE : state.phase;
  return {
    offlineFrames: expectedFrames,
    contentLead: 6,
    result: phase >= 26 ? 'ready' : 'waiting',
    omissionNote: phase >= 25 ? 'shown' : 'waiting',
    summary: phase >= 26,
    stream: Array.from({ length: 9 }, (_, i) => ({
      index: i, value: phase >= i + 1 ? `A${i}` : '·',
      state: phase < i + 1 ? 'waiting' : i >= 3 && phase >= i + 16 ? 'omitted' : 'answer',
    })),
    content: Array.from({ length: 9 }, (_, i) => {
      const answer = i - 6;
      return {
        index: i,
        value: i < 6 ? (phase >= 10 + i ? '0' : '·') : (phase >= 16 + answer ? `A${answer}` : '·'),
        state: i < 6 ? (phase >= 10 + i ? 'zero' : 'waiting') : (phase >= 16 + answer ? 'answer' : 'empty'),
      };
    }),
  };
}

async function stageEntry(lang, width, height, reduced = false) {
  const scope = `${lang}-${width}-direct${reduced ? '-reduced' : ''}`;
  const page = await browser.tab({ width, height, mobile: width < 600, reducedMotion: reduced });
  const states = [], signatures = new Set();
  let previousActual;
  try {
    await page.goto(BASE);
    await page.evaluate(`localStorage.setItem('lang','${lang}'); localStorage.setItem('deep','0')`);
    await page.goto(`${BASE}?step=1`);
    await waitFor(page, `document.querySelector('figure.viz')?.dataset.animationStep === '0'`);
    const seen = new Set(), started = Date.now();
    while (Date.now() - started < 40000) {
      let state = await page.evaluate(stateExpression);
      if (!seen.has(state.phase)) {
        await sleep(100);
        state = await page.evaluate(stateExpression);
        seen.add(state.phase);
        states.push(state);
        const actual = { offlineFrames: state.offlineFrames, contentLead: state.contentLead, result: state.result, omissionNote: state.omissionNote, summary: state.summary, stream: state.stream, content: state.content };
        const expected = expectedMechanism(state, reduced);
        signatures.add(JSON.stringify(actual));
        if (JSON.stringify(actual) !== JSON.stringify(expected)) fail(scope, `phase ${state.phase} mechanism ${JSON.stringify({ actual, expected })}`);
        if (previousActual) {
          const before = [...previousActual.stream, ...previousActual.content];
          const after = [...actual.stream, ...actual.content];
          const changedCards = after.filter((slot, i) => JSON.stringify(slot) !== JSON.stringify(before[i])).length;
          if (changedCards > 1) fail(scope, `phase ${state.phase} changed ${changedCards} cards together`);
        }
        previousActual = actual;
        if (state.counter !== '01 / 01') fail(scope, `counter ${state.counter}`);
        if (state.aria !== state.captionText) fail(scope, 'ARIA/caption mismatch');
        for (const item of state.overflow) fail(scope, `phase ${state.phase} overflow ${JSON.stringify(item)}`);
        for (const item of state.overlaps) fail(scope, `phase ${state.phase} overlap ${JSON.stringify(item)}`);
        if (state.documentOverflow > 1 || state.captionOverflow > 1) fail(scope, `page=${state.documentOverflow} caption=${state.captionOverflow}`);
        if (state.minFont < 10) fail(scope, `phase ${state.phase} font ${state.minFont}`);
        if (width < 600 && (state.controlsBottom > height + 1 || state.counterBottom > height + 1)) fail(scope, `controls below viewport ${state.controlsBottom}/${state.counterBottom}>${height}`);
        if (width < 600 && state.firstRowWidth > width - 24 + 1) fail(scope, `first control row ${state.firstRowWidth}>${width - 24}`);
        if (state.phase === FINAL_PHASE) {
          const required = width === 1440
            ? [lang === 'zh' ? 'output_alignment = 40 ms 格 · STREAM 或 CONTENT' : 'output_alignment = each answer\'s 40 ms slot · STREAM and CONTENT are the two settings', lang === 'zh' ? '请求 1 = STREAM 文件 · 请求 2 = CONTENT 文件 · 音乐和其他设置相同' : 'request 1 = STREAM file · request 2 = CONTENT file · same music + other settings', lang === 'zh' ? 'CONTENT（未选择时使用）· 6 零帧延后伴奏 · 0 = 静音' : 'CONTENT (used when not chosen) · 6 zero frames delay accompaniment with the input · 0 = silence', lang === 'zh' ? '1 帧 = 40 ms 声音 · At = 由输入帧 t 算出的伴奏' : 'frame = 40 ms of sound · At = accompaniment computed from input frame t', lang === 'zh' ? 'STREAM · 回答留在自己的格子里 · A0 是首份真实回答' : 'STREAM · answers keep their own slots · A0 is the first real answer', lang === 'zh' ? '两个输出：9 × 40 ms = 360 ms' : 'both outputs: 9 × 40 ms = 360 ms', lang === 'zh' ? '开头静音：6 个零帧 × 40 ms = 240 ms' : 'initial silence: 6 zero frames × 40 ms = 240 ms', lang === 'zh' ? '同时从 0 ms 播放 · CONTENT 伴奏 6 × 40 = 240 ms · 回答 9 − 6 = 3' : 'both start at 0 ms · CONTENT music at 6 × 40 = 240 ms · answers 9 − 6 = 3', lang === 'zh' ? 'CONTENT 没有 A3–A8 的位置' : 'CONTENT has no slot for A3–A8', lang === 'zh' ? '为什么 CONTENT 没有 A3–A8 的位置，而不是把文件变长？' : 'Why does CONTENT have no slot for A3–A8 instead of making the file longer?']
            : [lang === 'zh' ? 'output_alignment = 40 ms 格 · STREAM 或 CONTENT' : 'output_alignment: STREAM or CONTENT = 40 ms slots', lang === 'zh' ? '1 个 STREAM 文件 · 2 个 CONTENT 文件 · 音乐和其他设置相同' : '1 STREAM file · 2 CONTENT file · same music + other settings', lang === 'zh' ? 'CONTENT（未选择时）· 6 零帧延后伴奏 · 0=静音' : 'CONTENT (no choice) · 6 zeros = silence, delay music', lang === 'zh' ? '1 帧 = 40 ms 声音 · At = 由输入帧 t 算出的伴奏' : 'frame = 40 ms sound · At = accompaniment from input t', lang === 'zh' ? 'STREAM · 原位回答 · A0 是首份真实回答' : 'STREAM · own slots · A0 = first real answer', lang === 'zh' ? '9 × 40 = 360 ms · 静音 = 6 × 40 = 240 ms' : '9 × 40 = 360 ms · silence = 6 × 40 = 240 ms', lang === 'zh' ? '同时从 0 ms 播放 · CONTENT 伴奏 6 × 40 = 240 ms · 回答 3' : 'both start 0 ms · CONTENT at 6 × 40 = 240 ms · answers 3', lang === 'zh' ? 'CONTENT 没有 A3–A8 的位置' : 'CONTENT has no slot for A3–A8', lang === 'zh' ? '为什么 CONTENT 没有 A3–A8 的位置？' : 'Why does CONTENT have no slot for A3–A8?'];
          for (const text of required) if (!state.visibleText.includes(text)) fail(scope, `final missing ${text}`);
          if (!state.captionText.includes('240 ms') || state.captionText.includes('280 ms')) fail(scope, `caption duration ${state.captionText}`);
          if (!state.visibleText.includes('240 ms') || state.visibleText.includes('280 ms')) fail(scope, 'stage must say 240 ms and never 280 ms');
          if (reduced && (state.visibleText.includes('loops') || state.visibleText.includes('循环'))) fail(scope, 'loop badge visible in reduced-motion final state');
        }
        if (states.length === 1 && ((lang === 'en' && width === 1440) || (lang === 'zh' && width === 390))) writeFileSync(`${OUT}s1-${scope}-early.png`, await page.screenshot());
        if (state.phase === FINAL_PHASE && ((lang === 'en' && width === 1440) || (lang === 'zh' && width === 390))) writeFileSync(`${OUT}s1-${scope}-final.png`, await page.screenshot());
      }
      if (seen.has(FINAL_PHASE) || (reduced && seen.size)) break;
      await sleep(80);
    }
    if (!reduced && seen.size !== FINAL_PHASE + 1) fail(scope, `expected phases 0–${FINAL_PHASE}, got ${[...seen]}`);
    if (reduced && (!seen.has(FINAL_PHASE) || states.length !== 1)) fail(scope, 'reduced motion did not land directly on final phase');
    if (signatures.size < (reduced ? 1 : FINAL_PHASE + 1)) fail(scope, `mechanism changes ${signatures.size}`);
    stageEntries.push({ scope, lang, width, height, reduced, mechanismChanges: signatures.size, states });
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
    await page.goto(`${BASE}?step=1`);
    await waitFor(page, `(() => { const f = document.querySelector('figure.viz'); return f && f.dataset.animationStep === '0' && f.dataset.animationPhase === f.dataset.animationFinalPhase; })()`);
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
    if (record.counter !== '01 / 01' || !record.heading?.includes(lang === 'zh' ? '第 1 步' : 'Step 1')) fail(scope, `wrong drawer step ${record.counter} ${record.heading}`);
    if (record.bodyOverflow > 1 || record.documentOverflow > 1) fail(scope, `drawer overflow body=${record.bodyOverflow} page=${record.documentOverflow}`);
    if ([...record.formulaOverflow, ...record.mathOverflow, ...record.tableOverflow].some((n) => n > 1)) fail(scope, 'formula or table overflow');
    if (record.rawMath || record.katexErrors) fail(scope, 'raw math or KaTeX error');
    if (record.minStageFont < 10 || record.captionOverflow > 1) fail(scope, `drawer-open stage font=${record.minStageFont} caption=${record.captionOverflow}`);
    const requiredDeep = ['2fcc90876403dc35c801c28983109fe604983c69', 'offline.py:158-169', 'test_offline_alignment.py:66-81', 'output[1:]', lang === 'zh' ? '不展开' : 'Not expanded'];
    for (const text of requiredDeep) if (!record.text.includes(text)) fail(scope, `deep missing ${text}`);
    await page.press('Tab');
    const tabInside = await page.evaluate(`document.querySelector('#deep-panel').contains(document.activeElement)`);
    if (!tabInside) fail(scope, 'Tab escaped drawer');
    if ((lang === 'en' && width === 1440) || (lang === 'zh' && width === 390)) writeFileSync(`${OUT}s1-${scope}.png`, await page.screenshot());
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
  if (!SKIP_DEEP) for (const lang of ['en', 'zh']) for (const width of [1440, 360, 390, 430]) await deepEntry(lang, width, width === 1440 ? 900 : 844);
} finally {
  await browser.close();
}

const stageStateCount = stageEntries.reduce((sum, entry) => sum + entry.states.length, 0);
const report = {
  step: 1, stageEntryCount: stageEntries.length, stageStateCount,
  reducedStates: stageEntries.filter((entry) => entry.reduced).reduce((sum, entry) => sum + entry.states.length, 0),
  deepEntryCount: deepEntries.length,
  census: { M: stageEntries.every((entry) => entry.reduced || entry.mechanismChanges === FINAL_PHASE + 1) ? 1 : 0, S: 0, F: 0, X: stageEntries.some((entry) => !entry.reduced && entry.mechanismChanges !== FINAL_PHASE + 1) ? 1 : 0 },
  minDesktopFont: Math.min(...stageEntries.filter((entry) => entry.width === 1440).flatMap((entry) => entry.states.map((state) => state.minFont))),
  minPhoneFont: Math.min(...stageEntries.filter((entry) => entry.width < 600).flatMap((entry) => entry.states.map((state) => state.minFont))),
  maxPhoneControlsBottom: Math.max(...stageEntries.filter((entry) => entry.width < 600).flatMap((entry) => entry.states.map((state) => state.controlsBottom))),
  stageEntries, deepEntries, failures,
};
writeFileSync(`${OUT}report-s1.json`, JSON.stringify(report, null, 2));
console.log(JSON.stringify({ stageEntries: stageEntries.length, stageStateCount, reducedStates: report.reducedStates, deepEntries: deepEntries.length, census: report.census, minDesktopFont: report.minDesktopFont, minPhoneFont: report.minPhoneFont, maxPhoneControlsBottom: report.maxPhoneControlsBottom, failures }, null, 2));
if (failures.length) process.exitCode = 1;
