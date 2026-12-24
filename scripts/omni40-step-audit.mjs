import { mkdirSync, writeFileSync } from 'node:fs';
import { launch, sleep } from './lib/browser.mjs';

const STEP = Number(process.env.STEP || 1);
const TOTAL = Number(process.env.TOTAL || STEP);
const BASE = process.env.BASE || 'http://localhost:5139/learning-sglang/omni/ch/40-llada2-uni-interleaved/';
const OUT = (process.env.OUT || new URL(`../.bot/out/omni40-step${STEP}/audit/`, import.meta.url).pathname).replace(/\/?$/, '/');
const NEGATIVE = process.env.NEGATIVE === '1';
const COUNTER = `${String(STEP).padStart(2, '0')} / ${String(TOTAL).padStart(2, '0')}`;
const PAGE = `${BASE}?step=${STEP}`;
const failures = [];
const stageEntries = [];
const deepEntries = [];
const fail = (scope, message) => failures.push(`${scope}: ${message}`);
mkdirSync(OUT, { recursive: true });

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
    for (let node = el, opacity = 1; node; node = node.parentElement) {
      const style = getComputedStyle(node);
      if (style.display === 'none' || style.visibility === 'hidden') return false;
      opacity *= Number(style.opacity);
      if (opacity < 0.05) return false;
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
  const controls = document.querySelector('.controls')?.getBoundingClientRect();
  const counter = document.querySelector('.counter')?.getBoundingClientRect();
  const captionEl = document.querySelector('.caption');
  const vars = new Set();
  for (const el of svg.querySelectorAll('*')) for (const name of ['fill', 'stroke']) {
    const match = (el.getAttribute(name) || '').match(/var\\((--[^,)]+)\\)/);
    if (match) vars.add(match[1]);
  }
  return {
    scene: svg.dataset.scene,
    phase: +fig.dataset.animationPhase, finalPhase: +fig.dataset.animationFinalPhase,
    counter: document.querySelector('.counter')?.textContent.replace(/\\s+/g, ' ').trim(),
    aria: svg.getAttribute('aria-label'), captionText: captionEl?.textContent.replace(/\\s+/g, ' ').trim(),
    captionOverflow: captionEl ? captionEl.scrollHeight - captionEl.clientHeight : null,
    visibleText: texts.map((r) => r.text).join(' | '), minFont: texts.length ? Math.min(...texts.map((r) => r.size)) : null,
    overflow, overlaps, undefinedVars: [...vars].filter((name) => !getComputedStyle(svg).getPropertyValue(name).trim()),
    slotStates: [...fig.querySelectorAll('[data-slot]')].map((el) => el.getAttribute('data-state')),
    slotFills: [...fig.querySelectorAll('[data-slot] rect')].map((el) => el.getAttribute('fill')),
    slotStrokes: [...fig.querySelectorAll('[data-slot] rect')].map((el) => el.getAttribute('stroke')),
    slotsDecoding: fig.querySelector('[data-slots-run]')?.getAttribute('data-decoding'),
    slotsWaiting: fig.querySelector('[data-slots-run]')?.getAttribute('data-waiting'),
    slotsRunFill: fig.querySelector('[data-slots-run] rect')?.getAttribute('fill'),
    slotsRunStroke: fig.querySelector('[data-slots-run] rect')?.getAttribute('stroke'),
    responseSegments: fig.querySelector('[data-response-segments]')?.getAttribute('data-state'),
    responseSegmentStates: [...fig.querySelectorAll('[data-response-segment]')].map((el) => el.getAttribute('data-state')),
    responseSegmentFills: [...fig.querySelectorAll('[data-response-segment] > rect')].map((el) => el.getAttribute('fill')),
    responseSegmentStrokes: [...fig.querySelectorAll('[data-response-segment] > rect')].map((el) => el.getAttribute('stroke')),
    responseSegmentField: fig.querySelector('[data-response-segment-field]')?.getAttribute('data-state'),
    responseSegmentFieldFill: fig.querySelector('[data-response-segment-field] rect')?.getAttribute('fill'),
    responseSegmentFieldStroke: fig.querySelector('[data-response-segment-field] rect')?.getAttribute('stroke'),
    responseContent: fig.querySelector('[data-response-content]')?.getAttribute('data-state'),
    responseContentFill: fig.querySelector('[data-response-content] rect')?.getAttribute('fill'),
    responseContentStroke: fig.querySelector('[data-response-content] rect')?.getAttribute('stroke'),
    forkSource: fig.querySelector('[data-fork-source]')?.textContent.replace(/\\s+/g, ' ').trim(),
    forkSnapshot: fig.querySelector('[data-fork-snapshot]')?.getAttribute('data-state'),
    forkThink: fig.querySelector('[data-fork-think]')?.getAttribute('data-state'),
    queueWaiting: fig.querySelector('[data-queue-active]')?.getAttribute('data-waiting'),
    queueFrame: fig.querySelector('[data-queue-waiting]')?.getAttribute('data-state'),
    queueImage: fig.querySelector('[data-queue-image-result]')?.getAttribute('data-state'),
    queueFill: fig.querySelector('[data-queue-waiting] rect')?.getAttribute('fill'),
    queueStroke: fig.querySelector('[data-queue-waiting] rect')?.getAttribute('stroke'),
    newOutputCount: texts.filter((el) => /new caller output = none|调用方无新增输出/.test(el.text)).length,
    loopVisible: texts.some((el) => /^(loops|循环)$/.test(el.text)),
    reducedMotion: matchMedia('(prefers-reduced-motion: reduce)').matches,
    documentOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    controlsBottom: controls?.bottom, counterBottom: counter?.bottom,
  };
})()`;
new Function(stateExpression);

const finalNeedles = {
  admission: { en: ['3×11+2=35', 'REJECT'], zh: ['3×11+2=35', '拒绝'] },
  header: { en: ['phase = image', 'remaining = 6'], zh: ['phase = image', 'remaining = 6'] },
  frame: { en: ['state appends EOI', 'emit_frame = true'], zh: ['state appends EOI', 'emit_frame = true'] },
  fork: { en: ['Both dispatches await results'], zh: ['两项 dispatch 都在等待结果'] },
  queue: { en: ['THINK done', 'RESPONSE NOT COMPLETE'], zh: ['THINK done', '响应尚未完成'] },
  slots: { en: ['emitted = 5 / 5', 'caller outputs = (image 2, text 75)', 'DECODE 2 done', 'PNG 1 → DECODE 2 → [image 1 + 72]', 'PNG 2 → [image 2 + 75]'], zh: ['emitted = 5 / 5', 'caller outputs = (image 2, text 75)', 'DECODE 2 done', 'PNG 1 → DECODE 2 → [image 1 + 72]', 'PNG 2 → [image 2 + 75]'] },
  response: { en: ['message.segments = [5]', '"71" + "72" + "75" = "717275"', 'caller message = 5 segments'], zh: ['message.segments = [5]', '"71" + "72" + "75" = "717275"', '调用方 message = 5 个 segment'] },
};

function checkState(scope, state, lang, width) {
  if (state.counter !== COUNTER) fail(scope, `counter=${state.counter}, expected ${COUNTER}`);
  if (state.aria !== state.captionText) fail(scope, `ARIA/caption mismatch: ${state.aria} vs ${state.captionText}`);
  for (const item of state.overflow) fail(scope, `phase ${state.phase} overflow ${JSON.stringify(item)}`);
  for (const item of state.overlaps) fail(scope, `phase ${state.phase} overlap ${JSON.stringify(item)}`);
  for (const name of state.undefinedVars) fail(scope, `undefined colour ${name}`);
  if (state.documentOverflow > 1 || state.captionOverflow > 1) fail(scope, `page=${state.documentOverflow} caption=${state.captionOverflow}`);
  if (state.minFont < 10) fail(scope, `phase ${state.phase} font=${state.minFont}`);
  if (state.reducedMotion && state.loopVisible) fail(scope, 'reduced motion shows loops');
  if (!state.reducedMotion && !state.loopVisible) fail(scope, 'animated entry has no loops');
  if (width < 600 && (state.controlsBottom > 845 || state.counterBottom > 845)) fail(scope, `controls below viewport: ${state.controlsBottom}/${state.counterBottom}`);
  if (state.scene === 'fork') {
    const snapshot = state.phase >= 3 ? 'dispatched' : state.phase >= 1 ? 'ready' : 'pending';
    const think = state.phase >= 2 ? 'dispatched' : 'pending';
    if (state.forkSnapshot !== snapshot) fail(scope, `phase ${state.phase} snapshot=${state.forkSnapshot}, expected ${snapshot}`);
    if (state.forkThink !== think) fail(scope, `phase ${state.phase} think=${state.forkThink}, expected ${think}`);
    if (!state.forkSource?.includes('6') || !state.forkSource.includes('EOI')) fail(scope, `phase ${state.phase} lost the full-state EOI`);
    if (state.phase >= 1 && !state.visibleText.includes('no EOI or full prompt') && lang === 'en') fail(scope, `phase ${state.phase} lost snapshot boundaries`);
  }
  if (state.scene === 'queue') {
    const waiting = state.phase >= 2 ? '1' : '0';
    const queued = state.phase >= 2 ? 'queued' : 'pending';
    const image = state.phase >= 2 ? 'received' : 'pending';
    const frameDone = width < 600 ? 'F2 ✓' : 'FRAME 2 ✓';
    const received = lang === 'zh' ? '收到六个 ID' : 'six IDs received';
    if (state.queueWaiting !== waiting) fail(scope, `phase ${state.phase} waiting=${state.queueWaiting}, expected ${waiting}`);
    if (state.queueFrame !== queued) fail(scope, `phase ${state.phase} frame=${state.queueFrame}, expected ${queued}`);
    if (state.queueImage !== image) fail(scope, `phase ${state.phase} image=${state.queueImage}, expected ${image}`);
    if (state.queueFill !== (state.phase === 2 ? 'var(--accent-soft)' : 'var(--bg)')) fail(scope, `phase ${state.phase} stale queue fill=${state.queueFill}`);
    if (state.queueStroke !== (state.phase === 2 ? 'var(--accent)' : 'var(--line)')) fail(scope, `phase ${state.phase} stale queue stroke=${state.queueStroke}`);
    if (state.newOutputCount !== Math.min(state.phase, 3)) fail(scope, `phase ${state.phase} empty outputs=${state.newOutputCount}, expected ${Math.min(state.phase, 3)}`);
    if (!state.visibleText.includes('PNG 1 = ACTIVE · active = 1')) fail(scope, `phase ${state.phase} lost the active decode`);
    if (state.phase < 1 && state.visibleText.includes('THINK 2 =')) fail(scope, 'text 72 leaked before its result');
    if (state.phase >= 1 && !state.visibleText.includes('THINK 2 = [72')) fail(scope, `phase ${state.phase} lost text 72`);
    if (state.phase === 1 && (state.visibleText.includes('FRAME 2 ✓') || state.visibleText.includes('F2 ✓'))) fail(scope, 'frame 2 completed at its header');
    if (state.phase < 2 && state.visibleText.includes(received)) fail(scope, 'image result leaked before phase 2');
    if (state.phase >= 2 && !state.visibleText.includes(received)) fail(scope, `phase ${state.phase} lost the image-result producer`);
    const decodeWaiting = lang === 'zh' ? 'DECODE 2 未启动' : 'DECODE 2 not started';
    const text75 = lang === 'zh' ? '75 已生成' : '75 generated';
    if (state.phase < 2 && state.visibleText.includes(decodeWaiting)) fail(scope, 'frame 2 queued before its image result');
    if (state.phase >= 2 && (!state.visibleText.includes(frameDone) || !state.visibleText.includes(decodeWaiting))) fail(scope, `phase ${state.phase} lost the queued frame`);
    if (state.phase < 3 && state.visibleText.includes('closing THINK =')) fail(scope, 'text 75 leaked before its result');
    if (state.phase >= 3 && (!state.visibleText.includes(text75) || !state.visibleText.includes('2 = EOS'))) fail(scope, `phase ${state.phase} lost the closing result`);
  }
  if (state.scene === 'slots') {
    const expectedStates = [
      ['emitted', 'pending', 'held', 'pending', 'held'],
      ['emitted', 'PNG ready', 'held', 'pending', 'held'],
      ['emitted', 'PNG ready', 'held', 'pending', 'held'],
      ['emitted', 'emitted', 'emitted', 'pending', 'held'],
      ['emitted', 'emitted', 'emitted', 'PNG ready', 'held'],
      ['emitted', 'emitted', 'emitted', 'emitted', 'emitted'],
      ['emitted', 'emitted', 'emitted', 'emitted', 'emitted'],
    ];
    const changed = [[], [1], [], [1, 2], [3], [3, 4], []];
    const decoding = ['png1', 'none', 'png2', 'png2', 'none', 'none', 'none'];
    const waiting = ['frame2', 'frame2', 'empty', 'empty', 'empty', 'empty', 'empty'];
    if (state.slotStates.join(',') !== expectedStates[state.phase].join(',')) {
      fail(scope, `phase ${state.phase} slots=${state.slotStates.join(',')}, expected ${expectedStates[state.phase].join(',')}`);
    }
    for (let index = 0; index < 5; index++) {
      const blue = changed[state.phase].includes(index);
      const fill = blue ? 'var(--accent-soft)' : 'var(--bg)';
      const stroke = blue ? 'var(--accent)' : expectedStates[state.phase][index] === 'pending' ? 'var(--faint)' : 'var(--line)';
      if (state.slotFills[index] !== fill || state.slotStrokes[index] !== stroke) {
        fail(scope, `phase ${state.phase} slot ${index} colour=${state.slotFills[index]}/${state.slotStrokes[index]}, expected ${fill}/${stroke}`);
      }
    }
    if (state.slotFills[0] === 'var(--accent-soft)' || state.slotStrokes[0] === 'var(--accent)') fail(scope, 'text 71 turned blue again');
    if (state.slotsDecoding !== decoding[state.phase] || state.slotsWaiting !== waiting[state.phase]) {
      fail(scope, `phase ${state.phase} run=${state.slotsDecoding}/${state.slotsWaiting}, expected ${decoding[state.phase]}/${waiting[state.phase]}`);
    }
    const runBlue = [1, 2, 4].includes(state.phase);
    if (state.slotsRunFill !== (runBlue ? 'var(--accent-soft)' : 'var(--bg)') || state.slotsRunStroke !== (runBlue ? 'var(--accent)' : 'var(--line)')) {
      fail(scope, `phase ${state.phase} stale run colour=${state.slotsRunFill}/${state.slotsRunStroke}`);
    }
    if (state.phase < 2 && state.visibleText.includes('frame_index = 2')) fail(scope, 'DECODE 2 identity leaked before dispatch');
    if (state.phase >= 2 && (!state.visibleText.includes('DECODE 2 ← frame 2') || !state.visibleText.includes('frame_index = 2'))) {
      fail(scope, `phase ${state.phase} lost DECODE 2 identity`);
    }
    const input = lang === 'zh' ? '输入 = 同样六个图像 ID＋图像设置' : 'input = same six image IDs + image settings';
    if (state.phase >= 2 && !state.visibleText.includes(input)) fail(scope, `phase ${state.phase} lost DECODE 2 input`);
    const first = 'caller outputs = (image 1, text 72)';
    const second = 'caller outputs = (image 2, text 75)';
    if (state.phase === 3 && (!state.visibleText.includes(first) || state.visibleText.includes(second))) fail(scope, 'wrong PNG 1 caller batch');
    if (state.phase >= 5 && !state.visibleText.includes(second)) fail(scope, 'missing PNG 2 caller batch');
    if (![3, 5, 6].includes(state.phase) && state.visibleText.includes('caller outputs =')) fail(scope, `phase ${state.phase} exposed an intermediate caller result`);
    const emitted = state.phase >= 5 ? '5 / 5' : state.phase >= 3 ? '3 / 5' : '1 / 5';
    if (!state.visibleText.includes(`emitted = ${emitted}`)) fail(scope, `phase ${state.phase} wrong emitted count, expected ${emitted}`);
    const firstSummary = '[71] · PNG 1 → DECODE 2 → [image 1 + 72]';
    const secondSummary = 'PNG 2 → [image 2 + 75]';
    if (state.phase < 5 && (state.visibleText.includes(firstSummary) || state.visibleText.includes(secondSummary))) fail(scope, 'emission summary leaked early');
    if (state.phase >= 5 && (!state.visibleText.includes(firstSummary) || !state.visibleText.includes(secondSummary))) fail(scope, 'missing final PNG producers or emission summary');
  }
  if (state.scene === 'response') {
    const kinds = ['text', 'image', 'text', 'image', 'text'];
    const expectedStates = kinds.map((kind) => state.phase === 0 ? 'output' : state.phase === 1 ? 'indexed' : kind === 'text' ? 'join-text' : 'keep-segment');
    if (state.responseSegments !== (state.phase >= 1 ? 'formed' : 'pending')) fail(scope, `phase ${state.phase} segment list=${state.responseSegments}`);
    if (state.responseSegmentStates.join(',') !== expectedStates.join(',')) fail(scope, `phase ${state.phase} segment states=${state.responseSegmentStates.join(',')}`);
    for (let index = 0; index < kinds.length; index++) {
      const blue = state.phase === 1 || (state.phase === 2 && kinds[index] === 'text');
      const fill = blue ? 'var(--accent-soft)' : 'var(--bg)';
      const stroke = blue ? 'var(--accent)' : 'var(--line)';
      if (state.responseSegmentFills[index] !== fill || state.responseSegmentStrokes[index] !== stroke) {
        fail(scope, `phase ${state.phase} segment ${index} colour=${state.responseSegmentFills[index]}/${state.responseSegmentStrokes[index]}, expected ${fill}/${stroke}`);
      }
    }
    if (state.responseSegmentField !== (state.phase >= 1 ? 'formed' : 'pending')) fail(scope, `phase ${state.phase} segment field=${state.responseSegmentField}`);
    if (state.responseSegmentFieldFill !== (state.phase === 1 ? 'var(--accent-soft)' : 'var(--bg)') || state.responseSegmentFieldStroke !== (state.phase === 1 ? 'var(--accent)' : 'var(--line)')) {
      fail(scope, `phase ${state.phase} stale segment-field colour=${state.responseSegmentFieldFill}/${state.responseSegmentFieldStroke}`);
    }
    const contentState = state.phase >= 3 ? 'formed' : state.phase >= 2 ? 'joining' : 'pending';
    if (state.responseContent !== contentState) fail(scope, `phase ${state.phase} content=${state.responseContent}, expected ${contentState}`);
    if (state.responseContentFill !== (state.phase === 3 ? 'var(--accent-soft)' : 'var(--bg)') || state.responseContentStroke !== ([2, 3].includes(state.phase) ? 'var(--accent)' : 'var(--line)')) {
      fail(scope, `phase ${state.phase} stale content colour=${state.responseContentFill}/${state.responseContentStroke}`);
    }
    if (state.phase < 1 && state.visibleText.includes('message.segments = [5]')) fail(scope, 'segment list leaked before phase 1');
    if (state.phase >= 1 && !state.visibleText.includes('message.segments = [5]')) fail(scope, `phase ${state.phase} lost the five-segment field`);
    if (state.phase < 2 && (state.visibleText.includes('text slots =') || state.visibleText.includes('文字位置 ='))) fail(scope, 'text selection leaked before phase 2');
    if (state.phase >= 2 && !state.visibleText.includes('[0, 2, 4]')) fail(scope, `phase ${state.phase} lost the text-slot indexes`);
    if (state.phase < 3 && state.visibleText.includes('"717275"')) fail(scope, 'content result leaked before phase 3');
    if (state.phase >= 3 && !state.visibleText.includes('"71" + "72" + "75" = "717275"')) fail(scope, `phase ${state.phase} lost the string concatenation`);
    if (!state.visibleText.includes(lang === 'zh' ? '+ 是拼接，不是加法' : '+ concatenates strings')) fail(scope, `phase ${state.phase} lost the string-plus definition`);
    if (state.phase < 4 && (state.visibleText.includes('caller message =') || state.visibleText.includes('调用方 message ='))) fail(scope, 'caller message leaked before phase 4');
    if (state.phase >= 4 && !state.visibleText.includes(lang === 'zh' ? '调用方 message = 5 个 segment' : 'caller message = 5 segments')) fail(scope, `phase ${state.phase} lost the caller message`);
    const sourceBoundary = lang === 'zh' ? '固定源码' : width < 600 ? 'source-derived' : 'pinned source';
    if (state.phase >= 4 && (!state.visibleText.includes('3F+2') || !state.visibleText.includes(lang === 'zh' ? '响应字段' : 'response fields') || !state.visibleText.includes(sourceBoundary))) fail(scope, 'final response recap or source boundary is incomplete');
  }
  if (state.phase === state.finalPhase) {
    for (const needle of finalNeedles[state.scene]?.[lang] || []) {
      if (!state.visibleText.includes(needle)) fail(scope, `missing final text ${needle}`);
    }
    if (state.scene === 'slots' && state.slotStates.join(',') !== 'emitted,emitted,emitted,emitted,emitted') {
      fail(scope, `final slots=${state.slotStates.join(',')}`);
    }
  }
}

const browser = await launch({ port: 0 });
async function stageEntry(lang, width, height, reduced = false, entry = 'direct') {
  const scope = `${entry}-${lang}-${width}${reduced ? '-reduced' : ''}`;
  const page = await browser.tab({ width, height, mobile: width < 600 });
  const states = [];
  const seen = new Set();
  const signatures = new Set();
  try {
    if (reduced) await page.setReducedMotion(true);
    await page.goto(BASE);
    await page.evaluate(`localStorage.setItem('lang','${lang}'); localStorage.setItem('deep','0')`);
    await page.goto(entry === 'direct' ? PAGE : `${BASE}?step=${STEP - 1}`);
    if (entry === 'previous') {
      await waitFor(page, `document.querySelector('figure.viz')?.dataset.animationStep === '${STEP - 2}' && document.querySelector('.counter')?.textContent.includes('${String(STEP - 1).padStart(2, '0')} / ${String(TOTAL).padStart(2, '0')}')`);
      await waitFor(page, `(() => { const f=document.querySelector('figure.viz'); return f && f.dataset.animationPhase===f.dataset.animationFinalPhase; })()`);
      await page.press('ArrowRight');
    }
    await waitFor(page, `document.querySelector('figure.viz')?.dataset.animationStep === '${STEP - 1}' && document.querySelector('.counter')?.textContent.includes('${COUNTER}')${width < 600 ? " && document.querySelector('figure.viz svg')?.getAttribute('viewBox')?.startsWith('0 0 300 ')" : ''}`);
    if (reduced) await waitFor(page, `(() => { const f=document.querySelector('figure.viz'); return f && f.dataset.animationPhase===f.dataset.animationFinalPhase; })()`);
    const start = Date.now();
    while (Date.now() - start < 30000) {
      let state = await page.evaluate(stateExpression);
      if (!state) throw new Error('stage missing');
      if (!seen.has(state.phase)) await sleep(500);
      state = await page.evaluate(stateExpression);
      if (NEGATIVE && state.phase === state.finalPhase) {
        const needle = finalNeedles[state.scene]?.[lang]?.[0];
        if (needle) state.visibleText = state.visibleText.replaceAll(needle, '[removed]');
      }
      if (!seen.has(state.phase)) {
        seen.add(state.phase);
        states.push(state);
        signatures.add(state.visibleText);
        checkState(scope, state, lang, width);
        if (!NEGATIVE && entry === 'direct' && !reduced && ((lang === 'en' && width === 1440) || (lang === 'zh' && width === 390))) {
          writeFileSync(`${OUT}s${STEP}-${scope}-p${state.phase}.png`, await page.screenshot());
        }
      }
      if (reduced ? seen.has(state.finalPhase) : seen.size === state.finalPhase + 1) break;
      await sleep(100);
    }
    const finalPhase = states.at(-1)?.finalPhase ?? 0;
    if (!seen.has(finalPhase)) fail(scope, `saw ${[...seen]}, missing final ${finalPhase}`);
    if (reduced && states.length !== 1) fail(scope, `reduced states=${states.length}`);
    if (!reduced && signatures.size !== finalPhase + 1) fail(scope, `mechanism changes=${signatures.size}, expected ${finalPhase + 1}`);
    stageEntries.push({ scope, entry, lang, width, height, reduced, states, mechanismChanges: signatures.size });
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
    await page.setReducedMotion(true);
    await page.goto(BASE);
    await page.evaluate(`localStorage.setItem('lang','${lang}'); localStorage.setItem('deep','0')`);
    await page.goto(PAGE);
    await waitFor(page, `(() => { const f=document.querySelector('figure.viz'); return f && f.dataset.animationStep==='${STEP - 1}' && f.dataset.animationPhase===f.dataset.animationFinalPhase && document.querySelector('.counter')?.textContent.includes('${COUNTER}'); })()`);
    await page.press('D');
    await waitFor(page, `document.querySelector('#deep-panel')?.open === true`);
    await sleep(300);
    const record = await page.evaluate(`(() => {
      const panel=document.querySelector('#deep-panel'), body=document.querySelector('.deep-body'), br=body.getBoundingClientRect();
      const figures=[...document.querySelectorAll('figure.viz svg text')].filter((el)=>getComputedStyle(el).display!=='none').map((el)=>{
        const ctm=el.getScreenCTM(); return parseFloat(getComputedStyle(el).fontSize)*(ctm?Math.hypot(ctm.b,ctm.d):1);
      });
      const visibleBody=body.cloneNode(true); visibleBody.querySelectorAll('.katex-mathml').forEach((el)=>el.remove());
      return {
        expanded:document.querySelector('button.deep')?.getAttribute('aria-expanded'), open:panel.open,
        focusInside:panel.contains(document.activeElement), bodyOverflow:body.scrollWidth-body.clientWidth,
        documentOverflow:document.documentElement.scrollWidth-document.documentElement.clientWidth,
        formulaOverflow:[...body.querySelectorAll('.katex-display')].map((el)=>el.scrollWidth-el.clientWidth),
        mathOverflow:[...body.querySelectorAll('.katex')].map((el)=>{const r=el.getBoundingClientRect();return Math.max(br.left-r.left,r.right-br.right,0);}),
        tableOverflow:[...body.querySelectorAll('table')].map((el)=>{const r=el.getBoundingClientRect();return Math.max(br.left-r.left,r.right-br.right,0);}),
        mathCount:body.querySelectorAll('.katex').length, rawMath:visibleBody.textContent.includes('$$'), rawMarkdown:visibleBody.textContent.includes('**'), katexErrors:body.querySelectorAll('.katex-error').length,
        minStageFont:Math.min(...figures), captionOverflow:document.querySelector('.caption').scrollHeight-document.querySelector('.caption').clientHeight,
        heading:body.querySelector('h2')?.textContent, counter:document.querySelector('.counter')?.textContent.replace(/\\s+/g,' ').trim(),
        text:visibleBody.textContent.replace(/\\s+/g,' ').trim(),
      };
    })()`);
    if (record.expanded !== 'true' || !record.open || !record.focusInside) fail(scope, 'drawer identity or focus failed');
    if (record.counter !== COUNTER || !record.heading?.includes(lang === 'zh' ? `第 ${STEP} 步` : `Step ${STEP}`)) fail(scope, `wrong drawer: ${record.counter} ${record.heading}`);
    if (record.bodyOverflow > 1 || record.documentOverflow > 1 || record.captionOverflow > 1) fail(scope, `drawer overflow body=${record.bodyOverflow} page=${record.documentOverflow} caption=${record.captionOverflow}`);
    if (!record.mathCount || record.formulaOverflow.some((n) => n > 1) || record.mathOverflow.some((n) => n > 1) || record.tableOverflow.some((n) => n > 1)) fail(scope, 'formula or table overflow');
    if (record.rawMath || record.rawMarkdown || record.katexErrors || record.minStageFont < 10) fail(scope, `math=${record.rawMath}/${record.katexErrors} markdown=${record.rawMarkdown} font=${record.minStageFont}`);
    deepEntries.push({ scope, ...record });
    writeFileSync(`${OUT}s${STEP}-${scope}.png`, await page.screenshot());
  } catch (error) {
    fail(scope, error.stack || error.message);
  } finally {
    await page.close();
  }
}

try {
  for (const lang of ['en', 'zh']) for (const width of [1440, 390]) {
    await stageEntry(lang, width, width < 600 ? 844 : 900);
    if (STEP > 1) await stageEntry(lang, width, width < 600 ? 844 : 900, false, 'previous');
  }
  for (const width of [360, 430]) {
    await stageEntry('zh', width, 844);
    if (STEP > 1) await stageEntry('zh', width, 844, false, 'previous');
  }
  await stageEntry('zh', 390, 844, true);
  for (const lang of ['en', 'zh']) for (const width of [1440, 360, 390, 430]) await deepEntry(lang, width, width < 600 ? 844 : 900);
} finally {
  await browser.close();
}
const report = { step: STEP, total: TOTAL, counter: COUNTER, stageEntries, deepEntries, failures };
writeFileSync(`${OUT}report.json`, JSON.stringify(report, null, 2));
console.log(JSON.stringify({ step: STEP, entries: stageEntries.length + deepEntries.length,
  stageStates: stageEntries.reduce((sum, entry) => sum + entry.states.length, 0), deepStates: deepEntries.length, failures }, null, 2));
if (NEGATIVE ? failures.length === 0 : failures.length > 0) process.exit(1);
