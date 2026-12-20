import { mkdirSync, writeFileSync } from 'node:fs';
import { launch, sleep } from './lib/browser.mjs';

const BASE = process.env.BASE || 'http://localhost:4967/learning-sglang/omni/ch/23-magenta-rt3-output-alignment/';
const OUT = process.env.OUT || new URL('../.bot/out/omni23-audit/', import.meta.url).pathname;
const NEGATIVE = process.env.NEGATIVE === '1';
const PHONE_REDUCED = process.env.PHONE_REDUCED === '1';
const SKIP_DEEP = process.env.SKIP_DEEP === '1';
const STEP = Number(process.env.STEP || 1);
const TOTAL = Number(process.env.TOTAL || 4);
const COUNTER = `${String(STEP).padStart(2, '0')} / ${String(TOTAL).padStart(2, '0')}`;
const FINAL_PHASE = [26, 36, 14, 7][STEP - 1];
mkdirSync(OUT, { recursive: true });
const browser = await launch({ port: 0 });
const failures = [], stageEntries = [], deepEntries = [];
const fail = (scope, message) => failures.push(`${scope}: ${message}`);
const expectedFrames = NEGATIVE ? 10 : 9;
const expectedBatchCalls = NEGATIVE ? 11 : 10;
const expectedWavBytes = NEGATIVE ? 69165 : 69164;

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
    viewportWidth: window.innerWidth,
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
    engineFrames: +svg.dataset.engineFrames,
    trimmedFrames: +svg.dataset.trimmedFrames,
    result: svg.dataset.offlineResult,
    omissionNote: svg.dataset.omissionNote,
    summary: !!svg.querySelector('[data-offline-summary]'),
    batchEngineCalls: +svg.dataset.batchEngineCalls,
    batchSavedCalls: +svg.dataset.batchSavedCalls,
    batchShortOutput: svg.dataset.batchShortOutput,
    batchLongOutput: svg.dataset.batchLongOutput,
    batchSummary: svg.dataset.batchSummary,
    wavBytes: +svg.dataset.wavBytes,
    base64Chars: +svg.dataset.base64Chars,
    outputResponse: svg.dataset.outputResponse,
    rowReuseHandoff: svg.dataset.rowReuseHandoff,
    outputRows: [...svg.querySelectorAll('[data-output-row]')].map((el) => el.dataset.outputRow),
    shortOutputCard: !!svg.querySelector('[data-batch-short-output-card]'),
    longOutputCard: !!svg.querySelector('[data-batch-long-output-card]'),
    batchSummaryPanel: !!svg.querySelector('[data-batch-summary-panel]'),
    comparison: [...svg.querySelectorAll('[data-comparison-segment]')].map((el) => ({
      kind: el.dataset.comparisonSegment, x: +el.getAttribute('x'), width: +el.getAttribute('width'),
    })),
    batch: [...svg.querySelectorAll('[data-batch-call]')].map((el) => ({
      index: +el.getAttribute('data-batch-call'), long: el.dataset.longState, short: el.dataset.shortState,
    })),
    stream: slots('stream'), content: slots('content'),
    raw: slots('raw'), slice: slots('slice'), copy: slots('copy'),
    documentOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    controlsBottom: controls?.bottom,
    counterBottom: counter?.bottom,
    firstRowWidth: firstRow.reduce((sum, item) => sum + item.width, 0) + Math.max(0, firstRow.length - 1) * gap,
  };
})()`;

function expectedMechanism(state, reduced) {
  const phase = reduced ? FINAL_PHASE : state.phase;
  if (STEP === 4) return {
    wavBytes: expectedWavBytes,
    base64Chars: 92220,
    outputResponse: phase >= 6 ? 'client-file' : 'pending',
    rowReuseHandoff: phase >= 7 ? 'shown' : 'waiting',
    result: phase >= 7 ? 'ready' : 'waiting',
    outputRows: ['aligned', 'pcm', 'payload', 'wav', 'base64', 'http', 'client'].slice(0, phase + 1),
  };
  if (STEP === 3) return {
    batchEngineCalls: expectedBatchCalls,
    batchSavedCalls: 4,
    batchShortOutput: phase >= 11 ? 'shown' : 'waiting',
    batchLongOutput: phase >= 12 ? 'shown' : 'waiting',
    batchSummary: phase >= 13 ? 'shown' : 'waiting',
    shortOutputCard: phase >= 11,
    longOutputCard: phase >= 12,
    batchSummaryPanel: phase >= 13,
    result: phase >= 14 ? 'ready' : 'waiting',
    comparison: phase < 13 ? [] : [
      ...Array.from({ length: 14 }, (_, i) => ({ kind: 'separate', x: (state.viewportWidth < 600 ? 72 : 170) + i * (state.viewportWidth < 600 ? 12 : 19), width: state.viewportWidth < 600 ? 10 : 16 })),
      ...Array.from({ length: 10 }, (_, i) => ({ kind: 'batched', x: (state.viewportWidth < 600 ? 72 : 170) + i * (state.viewportWidth < 600 ? 12 : 19), width: state.viewportWidth < 600 ? 10 : 16 })),
    ],
    batch: Array.from({ length: 10 }, (_, i) => ({
      index: i,
      long: phase < i + 1 ? 'waiting' : i < 4 ? 'shared' : 'long-only',
      short: phase < i + 1 ? 'waiting' : i < 4 ? 'shared' : 'ended',
    })),
  };
  if (STEP === 2) return {
    offlineFrames: expectedFrames,
    contentLead: 6,
    engineFrames: 10,
    trimmedFrames: 9,
    result: phase >= 36 ? 'ready' : 'waiting',
    omissionNote: phase >= 36 ? 'shown' : 'waiting',
    summary: phase >= 36,
    raw: Array.from({ length: 10 }, (_, i) => ({
      index: i,
      value: phase >= i + 1 ? (i === 0 ? 'P' : `A${i - 1}`) : '·',
      state: phase < i + 1 ? 'waiting' : i === 0 ? (phase >= 11 ? 'dropped' : 'zero') : 'answer',
    })),
    slice: Array.from({ length: 9 }, (_, i) => ({
      index: i,
      value: phase >= 12 + i ? `A${i}` : '·',
      state: phase < 12 + i ? 'waiting' : i >= 3 && phase >= 27 + i ? 'omitted' : 'answer',
    })),
    copy: Array.from({ length: 9 }, (_, i) => {
      const answer = i - 6;
      return {
        index: i,
        value: i < 6 ? (phase >= 21 + i ? '0' : '·') : (phase >= 27 + answer ? `A${answer}` : '·'),
        state: i < 6 ? (phase >= 21 + i ? 'zero' : 'waiting') : (phase >= 27 + answer ? 'answer' : 'empty'),
      };
    }),
  };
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

async function stageEntry(lang, width, height, reduced = false, entry = 'direct') {
  const scope = `${lang}-${width}-${entry}${reduced ? '-reduced' : ''}`;
  const page = await browser.tab({ width, height, mobile: width < 600, reducedMotion: reduced });
  const states = [], signatures = new Set();
  let previousActual;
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
        const actual = STEP === 4
          ? { wavBytes: state.wavBytes, base64Chars: state.base64Chars, outputResponse: state.outputResponse, rowReuseHandoff: state.rowReuseHandoff, result: state.result, outputRows: state.outputRows }
          : STEP === 3
          ? { batchEngineCalls: state.batchEngineCalls, batchSavedCalls: state.batchSavedCalls, batchShortOutput: state.batchShortOutput, batchLongOutput: state.batchLongOutput, batchSummary: state.batchSummary, shortOutputCard: state.shortOutputCard, longOutputCard: state.longOutputCard, batchSummaryPanel: state.batchSummaryPanel, result: state.result, comparison: state.comparison, batch: state.batch }
          : STEP === 2
            ? { offlineFrames: state.offlineFrames, contentLead: state.contentLead, engineFrames: state.engineFrames, trimmedFrames: state.trimmedFrames, result: state.result, omissionNote: state.omissionNote, summary: state.summary, raw: state.raw, slice: state.slice, copy: state.copy }
            : { offlineFrames: state.offlineFrames, contentLead: state.contentLead, result: state.result, omissionNote: state.omissionNote, summary: state.summary, stream: state.stream, content: state.content };
        const expected = expectedMechanism(state, reduced);
        signatures.add(JSON.stringify(actual));
        if (JSON.stringify(actual) !== JSON.stringify(expected)) fail(scope, `phase ${state.phase} mechanism ${JSON.stringify({ actual, expected })}`);
        if (STEP === 4) {
          const actors = [
            ['payload', lang === 'zh' ? '服务器内部 Client · set_audio_data' : 'server Client · set_audio_data · internal'],
            ['wav', lang === 'zh' ? '服务器 Client · completion → encode_wav' : 'server Client · completion → encode_wav'],
            ['http', lang === 'zh' ? '服务器 openai_api.py · HTTP 响应 = 文本' : 'server openai_api.py · HTTP response = text'],
            ['client', lang === 'zh' ? '外部 cookbook 调用方 · 服务器外' : 'external cookbook caller · outside server'],
          ];
          for (const [row, text] of actors) {
            if (state.outputRows.includes(row) && !state.visibleText.includes(text)) fail(scope, `phase ${state.phase} ${row} actor missing ${text}`);
          }
          for (const text of ["relay → caller's audio reader", 'caller → music-file encoder', '中转 → 调用方的音频读取器', '调用方 → 音乐文件编码器']) {
            if (state.visibleText.includes(text)) fail(scope, `phase ${state.phase} ambiguous caller identity ${text}`);
          }
        }
        if (previousActual) {
          const before = STEP === 4 ? previousActual.outputRows : STEP === 3 ? previousActual.batch : STEP === 2 ? [...previousActual.raw, ...previousActual.slice, ...previousActual.copy] : [...previousActual.stream, ...previousActual.content];
          const after = STEP === 4 ? actual.outputRows : STEP === 3 ? actual.batch : STEP === 2 ? [...actual.raw, ...actual.slice, ...actual.copy] : [...actual.stream, ...actual.content];
          const changedCards = after.filter((slot, i) => JSON.stringify(slot) !== JSON.stringify(before[i])).length;
          if (changedCards > 1) fail(scope, `phase ${state.phase} changed ${changedCards} cards together`);
        }
        previousActual = actual;
        if (state.counter !== COUNTER) fail(scope, `counter ${state.counter}`);
        if (state.aria !== state.captionText) fail(scope, 'ARIA/caption mismatch');
        for (const item of state.overflow) fail(scope, `phase ${state.phase} overflow ${JSON.stringify(item)}`);
        for (const item of state.overlaps) fail(scope, `phase ${state.phase} overlap ${JSON.stringify(item)}`);
        if (state.documentOverflow > 1 || state.captionOverflow > 1) fail(scope, `page=${state.documentOverflow} caption=${state.captionOverflow}`);
        if (state.minFont < 10) fail(scope, `phase ${state.phase} font ${state.minFont}`);
        if (width < 600 && (state.controlsBottom > height + 1 || state.counterBottom > height + 1)) fail(scope, `controls below viewport ${state.controlsBottom}/${state.counterBottom}>${height}`);
        if (width < 600 && state.firstRowWidth > width - 24 + 1) fail(scope, `first control row ${state.firstRowWidth}>${width - 24}`);
        if (state.phase === FINAL_PHASE) {
          const required = STEP === 4
            ? (width === 1440
              ? [lang === 'zh' ? '16 位整数声音值 · base64 = 字节写成文本' : '16-bit sound integers · base64 = bytes rewritten as text', lang === 'zh' ? 'offline.py:217 · 一次声音测量 · 2 条音轨' : 'offline.py:217 · sound measurement · 2 sound tracks', lang === 'zh' ? 'L：9 × 1,920 = 17,280 / 音轨' : 'L: 48,000 measurements/s × 0.040 s = 1,920 · 9 × 1,920 = 17,280 / track', lang === 'zh' ? 'bit = 一个 0 或 1 · 8 bits = 1 B（字节）' : 'bit = one 0 or 1 · 8 bits = 1 B (byte)', '17,280 × 2 = 34,560', lang === 'zh' ? '服务器内部 Client · set_audio_data' : 'server Client · set_audio_data · internal', lang === 'zh' ? '小数声音值 · [2, 17,280] · 不是音乐文件' : 'decimal sound values · [2, 17,280] · not the music file', lang === 'zh' ? '服务器 Client · completion → encode_wav' : 'server Client · completion → encode_wav', '44 B', '69,120 B', '69,164 B', '3 B → 4', '69,164 = 3 × 23,054 + 2', width === 1440 || lang === 'zh' ? '23,055 × 4 = 92,220' : '23,055×4=92,220', lang === 'zh' ? '一个 = 补满末组' : width === 1440 ? 'one \'=\' completes the last group' : 'one \'=\' completes group', lang === 'zh' ? '服务器 openai_api.py · HTTP 响应 = 文本' : 'server openai_api.py · HTTP response = text', 'choices[0].message.audio.data', lang === 'zh' ? '外部 cookbook 调用方 · 服务器外' : 'external cookbook caller · outside server', lang === 'zh' ? '解码 base64 → accompaniment.wav' : 'decode base64 → accompaniment.wav']
              : [lang === 'zh' ? '16 位整数声音值 · base64 = 字节写成文本' : '16-bit sound integers · base64 = bytes as text', lang === 'zh' ? '48,000 次/秒 × 0.040 s = 1,920 个测量值' : '48,000 measurements/s × 0.040 s = 1,920', lang === 'zh' ? '一次声音测量 · 2 条音轨' : 'sound measurement · 2 sound tracks', lang === 'zh' ? 'L：9 × 1,920 = 17,280 / 音轨' : 'L: 9 × 1,920 = 17,280 / track', lang === 'zh' ? 'bit = 一个 0 或 1 · 8 bits = 1 B（字节）' : 'bit = one 0 or 1 · 8 bits = 1 B (byte)', '17,280 × 2 = 34,560', lang === 'zh' ? '服务器内部 Client · set_audio_data' : 'server Client · set_audio_data · internal', lang === 'zh' ? '小数声音值 · [2, 17,280] · 不是音乐文件' : 'decimal sound values · [2, 17,280] · not the music file', lang === 'zh' ? '服务器 Client · completion → encode_wav' : 'server Client · completion → encode_wav', '44 B', '69,120 B', '69,164 B', '3 B → 4', '69,164 = 3 × 23,054 + 2', width === 1440 || lang === 'zh' ? '23,055 × 4 = 92,220' : '23,055×4=92,220', lang === 'zh' ? '一个 = 补满末组' : width === 1440 ? 'one \'=\' completes the last group' : 'one \'=\' completes group', lang === 'zh' ? '服务器 openai_api.py · HTTP 响应 = 文本' : 'server openai_api.py · HTTP response = text', 'choices[0].message.audio.data', lang === 'zh' ? '外部 cookbook 调用方 · 服务器外' : 'external cookbook caller · outside server', lang === 'zh' ? '解码 base64 → accompaniment.wav' : 'decode base64 → accompaniment.wav'])
            : STEP === 3
            ? (width === 1440
              ? [lang === 'zh' ? 'batch = 仍有这一帧的请求共享一次 engine 调用' : 'batch = one engine call for every request that still has this frame', lang === 'zh' ? 'L = 9 帧音乐 · S = 3 帧音乐 · 各加 1 个空 flush 帧' : 'L = 9 music frames · S = 3 music frames · +1 empty flush each', lang === 'zh' ? 'L：9 + 1 = 10 次调用 · S：3 + 1 = 4 次调用' : 'L: 9 + 1 = 10 calls · S: 3 + 1 = 4 calls', lang === 'zh' ? 'S 输出：4 原始帧 − 1 primer = 3 对齐帧' : 'S output: 4 raw − 1 primer = 3 aligned frames', lang === 'zh' ? 'L 输出：10 原始帧 − 1 primer = 9 对齐帧' : 'L output: 10 raw − 1 primer = 9 aligned frames', lang === 'zh' ? '分开 · 14 次调用' : 'SEPARATE · 14 calls', lang === 'zh' ? '合批 · 10 次调用' : 'BATCHED · 10 calls', lang === 'zh' ? '原始结果仍是 10 L + 4 S = 14 · 对齐输出：9 L + 3 S' : 'raw results stay: 10 L + 4 S = 14 · aligned outputs: 9 L + 3 S', lang === 'zh' ? '两份输出各自返回所属请求 · L 怎样变成 WAV 文件？' : 'each output returns to its request · how does L become a WAV file?']
              : [lang === 'zh' ? 'batch = 未完成请求共享一次 engine 调用' : 'batch = one engine call for all unfinished requests', lang === 'zh' ? 'L = 9 帧音乐 · S = 3 帧音乐 · 各加 1 个空 flush 帧' : 'L = 9 music · S = 3 music · +1 flush each', lang === 'zh' ? 'L：9 + 1 = 10 次调用 · S：3 + 1 = 4 次调用' : 'L: 9 + 1 = 10 calls · S: 3 + 1 = 4 calls', lang === 'zh' ? 'S 输出：4 原始帧 − 1 primer = 3 对齐帧' : 'S output: 4 raw − 1 primer = 3 aligned frames', lang === 'zh' ? 'L 输出：10 原始帧 − 1 primer = 9 对齐帧' : 'L output: 10 raw − 1 primer = 9 aligned frames', lang === 'zh' ? '分开 · 14' : 'SEPARATE · 14', lang === 'zh' ? '合批 · 10' : 'BATCHED · 10', lang === 'zh' ? '原始：10 L + 4 S = 14 · 对齐：9 L + 3 S' : 'raw: 10 L + 4 S = 14 · aligned: 9 L + 3 S', lang === 'zh' ? 'L：对齐帧怎样变成 WAV？' : 'L: aligned frames → which WAV bytes?'])
            : STEP === 2
            ? (width === 1440
              ? [lang === 'zh' ? 'primer = engine 的第一份静音输出 · P 是这张卡' : 'primer = the engine\'s first silent output · P marks that card', lang === 'zh' ? 'engine 晚一次调用回答每个输入 · 空输入取回 A8' : 'engine answers each input one call later · empty input gets A8', lang === 'zh' ? '9 帧音乐 + 1 个空输入 = 10 次 engine 调用' : '9 music frames + 1 empty input = 10 engine calls', lang === 'zh' ? 'ENGINE 输出 · P = 静音 primer · 蓝色 A0–A8 = 真实回答' : 'ENGINE OUTPUT · P = silent primer · blue A0–A8 = real answers', lang === 'zh' ? 'output[1:] = P 之后的每张卡 · 10 − 1 = 9' : 'output[1:] = every card after P · 10 − 1 = 9', lang === 'zh' ? 'CONTENT · 六格静音后还能放三份回答 · 6 + 3 = 9' : 'CONTENT · 6 silent slots leave 3 for answers · 6 + 3 = 9', lang === 'zh' ? '6 静音 + 3 回答 = 9 · A0、A1、A2 → 第 6、7、8 格' : '6 silent + 3 answers = 9 · A0, A1, A2 → slots 6, 7, 8', lang === 'zh' ? 'A3–A8 没有 CONTENT 目标格' : 'A3–A8 have no CONTENT destination', lang === 'zh' ? '更短的请求会加入哪些 engine 调用？' : 'A shorter request joins which engine calls?']
              : [lang === 'zh' ? 'primer = engine 的第一份静音输出 · P 是这张卡' : 'primer = first silent engine output · P marks it', lang === 'zh' ? '回答晚一次调用 · 空输入取回 A8' : 'answers lag 1 call · empty input gets A8', lang === 'zh' ? '9 帧音乐 + 1 个空输入 = 10 次 engine 调用' : '9 music frames + 1 empty input = 10 engine calls', lang === 'zh' ? 'ENGINE 输出 · P=静音 primer · A=真实回答' : 'ENGINE OUTPUT · P = silent primer · A = real answer', lang === 'zh' ? 'output[1:] = P 之后的每张卡 · 10 − 1 = 9' : 'output[1:] = every card after P · 10 − 1 = 9', lang === 'zh' ? 'CONTENT · 6 静音 + 3 回答 = 9' : 'CONTENT · 6 silent + 3 answers = 9', lang === 'zh' ? '9 + 1 = 10 → output[1:] = 9 · 复制 3 个 → 第 6–8 格' : '9 + 1 = 10 → output[1:] = 9 · copy 3 → slots 6–8', lang === 'zh' ? 'A3–A8 没有 CONTENT 目标格' : 'A3–A8 have no CONTENT destination', lang === 'zh' ? '更短请求加入哪些 engine 调用？' : 'shorter request: which engine calls?'])
            : (width === 1440
            ? [lang === 'zh' ? 'output_alignment = 40 ms 格 · STREAM 或 CONTENT' : 'output_alignment = each answer\'s 40 ms slot · STREAM and CONTENT are the two settings', lang === 'zh' ? '请求 1 = STREAM 文件 · 请求 2 = CONTENT 文件 · 音乐和其他设置相同' : 'request 1 = STREAM file · request 2 = CONTENT file · same music + other settings', lang === 'zh' ? 'CONTENT（未选择时使用）· 6 零帧延后伴奏 · 0 = 静音' : 'CONTENT (used when not chosen) · 6 zero frames delay accompaniment with the input · 0 = silence', lang === 'zh' ? '1 帧 = 40 ms 声音 · At = 由输入帧 t 算出的伴奏' : 'frame = 40 ms of sound · At = accompaniment computed from input frame t', lang === 'zh' ? 'STREAM · 回答留在自己的格子里 · A0 是首份真实回答' : 'STREAM · answers keep their own slots · A0 is the first real answer', lang === 'zh' ? '两个输出：9 × 40 ms = 360 ms' : 'both outputs: 9 × 40 ms = 360 ms', lang === 'zh' ? '开头静音：6 个零帧 × 40 ms = 240 ms' : 'initial silence: 6 zero frames × 40 ms = 240 ms', lang === 'zh' ? '同时从 0 ms 播放 · CONTENT 伴奏 6 × 40 = 240 ms · 回答 9 − 6 = 3' : 'both start at 0 ms · CONTENT music at 6 × 40 = 240 ms · answers 9 − 6 = 3', lang === 'zh' ? 'CONTENT 没有 A3–A8 的位置' : 'CONTENT has no slot for A3–A8', lang === 'zh' ? '为什么 CONTENT 没有 A3–A8 的位置，而不是把文件变长？' : 'Why does CONTENT have no slot for A3–A8 instead of making the file longer?']
            : [lang === 'zh' ? 'output_alignment = 40 ms 格 · STREAM 或 CONTENT' : 'output_alignment: STREAM or CONTENT = 40 ms slots', lang === 'zh' ? '1 个 STREAM 文件 · 2 个 CONTENT 文件 · 音乐和其他设置相同' : '1 STREAM file · 2 CONTENT file · same music + other settings', lang === 'zh' ? 'CONTENT（未选择时）· 6 零帧延后伴奏 · 0=静音' : 'CONTENT (no choice) · 6 zeros = silence, delay music', lang === 'zh' ? '1 帧 = 40 ms 声音 · At = 由输入帧 t 算出的伴奏' : 'frame = 40 ms sound · At = accompaniment from input t', lang === 'zh' ? 'STREAM · 原位回答 · A0 是首份真实回答' : 'STREAM · own slots · A0 = first real answer', lang === 'zh' ? '9 × 40 = 360 ms · 静音 = 6 × 40 = 240 ms' : '9 × 40 = 360 ms · silence = 6 × 40 = 240 ms', lang === 'zh' ? '同时从 0 ms 播放 · CONTENT 伴奏 6 × 40 = 240 ms · 回答 3' : 'both start 0 ms · CONTENT at 6 × 40 = 240 ms · answers 3', lang === 'zh' ? 'CONTENT 没有 A3–A8 的位置' : 'CONTENT has no slot for A3–A8', lang === 'zh' ? '为什么 CONTENT 没有 A3–A8 的位置？' : 'Why does CONTENT have no slot for A3–A8?']);
          for (const text of required) if (!state.visibleText.includes(text)) fail(scope, `final missing ${text}`);
          if (STEP === 1 && (!state.captionText.includes('240 ms') || state.captionText.includes('280 ms'))) fail(scope, `caption duration ${state.captionText}`);
          if (STEP === 1 && (!state.visibleText.includes('240 ms') || state.visibleText.includes('280 ms'))) fail(scope, 'stage must say 240 ms and never 280 ms');
          if (STEP === 2 && !state.captionText.includes('output[1:]')) fail(scope, `caption slice ${state.captionText}`);
          if (STEP === 3 && !state.captionText.includes(lang === 'zh' ? '第 0–3 次调用' : 'calls 0–3')) fail(scope, `caption shared calls ${state.captionText}`);
          if (STEP === 4 && !state.captionText.includes(lang === 'zh' ? '服务器内部的 Client' : "server's internal Client")) fail(scope, `caption server Client ${state.captionText}`);
          if (STEP === 4 && !state.captionText.includes(lang === 'zh' ? 'cookbook 调用方' : 'external cookbook caller')) fail(scope, `caption external caller ${state.captionText}`);
          if (STEP === 4) {
            const handoff = lang === 'zh' ? ['L 的 WAV', '构造', '关闭', '留下', '重置', '覆盖', '遮住', 'cookbook 调用方', '下一章'] : ["L's WAV", 'new constructed', 'clos', 'stays', 'reset', 'overwrit', 'mask', 'cookbook caller', 'next chapter'];
            if (width < 600) handoff.push(lang === 'zh' ? '第 2–5 步' : 'Steps 2–5');
            if (NEGATIVE) handoff.push('missing-handoff-negative-control');
            for (const text of handoff) if (!state.visibleText.includes(text)) fail(scope, `final row-reuse handoff missing ${text}`);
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
    if (record.counter !== COUNTER || !record.heading?.includes(lang === 'zh' ? `第 ${STEP} 步` : `Step ${STEP}`)) fail(scope, `wrong drawer step ${record.counter} ${record.heading}`);
    if (record.bodyOverflow > 1 || record.documentOverflow > 1) fail(scope, `drawer overflow body=${record.bodyOverflow} page=${record.documentOverflow}`);
    if ([...record.formulaOverflow, ...record.mathOverflow, ...record.tableOverflow].some((n) => n > 1)) fail(scope, 'formula or table overflow');
    if (record.rawMath || record.katexErrors) fail(scope, 'raw math or KaTeX error');
    if (record.minStageFont < 10 || record.captionOverflow > 1) fail(scope, `drawer-open stage font=${record.minStageFont} caption=${record.captionOverflow}`);
    const requiredDeep = STEP === 4
      ? ['2fcc90876403dc35c801c28983109fe604983c69', 'offline.py:216-225', 'audio_payload.py:23-65', 'client/client.py:120-121', 'client/audio.py:240-281', 'client/audio.py:634-648', 'openai_api.py:1101-1120,1132-1147', 'choices[0].message.audio.data', '69,164', '92,220', lang === 'zh' ? '内部 float32 payload 不能当成最终 WAV 字节' : 'internal float32 payload must not be confused with the final WAV bytes', lang === 'zh' ? '服务器内部的 API 代码' : 'server-internal helper', lang === 'zh' ? '服务器外的 cookbook 调用方' : 'external cookbook caller outside the server', lang === 'zh' ? '新的构造例 A' : 'new constructed example A', lang === 'zh' ? '第 24 章第 1 步' : 'Ch.24 Step 1', lang === 'zh' ? '第 2–5 步' : 'Steps 2–5']
      : STEP === 3
      ? ['2fcc90876403dc35c801c28983109fe604983c69', 'offline.py:172-214', 'frame_count > frame', 'max(frame_counts)', 'test_offline_alignment.py:30-44,66-81', lang === 'zh' ? '不展开' : 'Not expanded']
      : ['2fcc90876403dc35c801c28983109fe604983c69', 'offline.py:158-169', 'test_offline_alignment.py:66-81', 'output[1:]', ...(STEP === 2 ? ['zeros_like', 'test_offline_alignment.py:30-44'] : []), lang === 'zh' ? '不展开' : 'Not expanded'];
    for (const text of requiredDeep) if (!record.text.includes(text)) fail(scope, `deep missing ${text}`);
    await page.press('Tab');
    const tabInside = await page.evaluate(`document.querySelector('#deep-panel').contains(document.activeElement)`);
    if (!tabInside) fail(scope, 'Tab escaped drawer');
    if ((lang === 'en' && width === 1440) || (lang === 'zh' && width === 390)) writeFileSync(`${OUT}s${STEP}-${scope}.png`, await page.screenshot());
    await page.press('Escape');
    await waitFor(page, `!document.querySelector('#deep-panel')?.open && document.activeElement?.classList.contains('deep')`);
    deepEntries.push({ scope, lang, width, height, reducedMotion: true, ...record, text: undefined, tabInside });
  } catch (error) {
    fail(scope, error.stack || error.message);
  } finally {
    await page.close();
  }
}

try {
  const configs = PHONE_REDUCED ? ['en', 'zh'].flatMap((lang) => [360, 390, 430].map((width) => ({ lang, width, height: 844, reduced: true }))) : [
    { lang: 'en', width: 1440, height: 900 },
    { lang: 'zh', width: 1440, height: 900 },
    { lang: 'en', width: 360, height: 844 },
    { lang: 'en', width: 390, height: 844 },
    { lang: 'en', width: 430, height: 844 },
    { lang: 'zh', width: 360, height: 844 },
    { lang: 'zh', width: 390, height: 844 },
    { lang: 'zh', width: 430, height: 844 },
    ...(STEP > 1 ? [
      { lang: 'en', width: 1440, height: 900, entry: 'previous' },
      { lang: 'zh', width: 1440, height: 900, entry: 'previous' },
      { lang: 'zh', width: 390, height: 844, entry: 'previous' },
    ] : []),
    { lang: 'en', width: 1440, height: 900, reduced: true },
    { lang: 'zh', width: 390, height: 844, reduced: true },
  ];
  for (const config of NEGATIVE ? configs.slice(0, 1) : configs) await stageEntry(config.lang, config.width, config.height, !!config.reduced, config.entry || 'direct');
  if (!SKIP_DEEP) for (const lang of ['en', 'zh']) for (const width of [1440, 360, 390, 430]) await deepEntry(lang, width, width === 1440 ? 900 : 844);
} finally {
  await browser.close();
}

const stageStateCount = stageEntries.reduce((sum, entry) => sum + entry.states.length, 0);
const report = {
  step: STEP,
  entryMatrixNote: STEP === 1 ? 'Bare and ?step=1 URLs are covered. No previous in-chapter step exists.' : `Direct ?step=${STEP} and previous-step ArrowRight entries are covered for English desktop, Chinese desktop and Chinese 390px.`,
  stageEntryCount: stageEntries.length, stageStateCount,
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
