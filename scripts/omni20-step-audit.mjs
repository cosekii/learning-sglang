import { mkdirSync, writeFileSync } from 'node:fs';
import { launch, sleep } from './lib/browser.mjs';

const BASE = process.env.BASE || 'http://localhost:4990/learning-sglang/omni/ch/20-realtime-session-close/';
const STEP = Number(process.env.STEP || 1);
const TOTAL = Number(process.env.TOTAL || 1);
const FINAL_PHASE = [3, 5, 7, 8][STEP - 1];
if (!Number.isInteger(FINAL_PHASE)) throw new Error(`No phase count for Step ${STEP}`);
const OUT = process.env.OUT || new URL('../.bot/out/omni20-audit/', import.meta.url).pathname;
mkdirSync(OUT, { recursive: true });
const browser = await launch({ port: 0 });
const failures = [], stageEntries = [], deepEntries = [];
const fail = (scope, message) => failures.push(`${scope}: ${message}`);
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
  const vars = new Set();
  for (const el of svg.querySelectorAll('*')) for (const name of ['fill', 'stroke']) {
    const match = (el.getAttribute(name) || '').match(/var\\((--[^,)]+)\\)/);
    if (match) vars.add(match[1]);
  }
  const undefinedVars = [...vars].filter((name) => !getComputedStyle(svg).getPropertyValue(name).trim());
  const firstFill = fig.querySelector('rect') ? getComputedStyle(fig.querySelector('rect')).fill : null;
  const cardOverflow = [...fig.querySelectorAll('[data-text-done], [data-response-done], [data-session-closed], [data-socket-close]')].flatMap((card) => {
    const text = card.nextElementSibling;
    if (!text || text.tagName.toLowerCase() !== 'text' || !shown(card) || !shown(text)) return [];
    const c = card.getBoundingClientRect(), r = text.getBoundingClientRect();
    const overflow = Math.max(c.left - r.left, r.right - c.right, c.top - r.top, r.bottom - c.bottom, 0);
    return overflow > 1 ? [{ text: text.textContent.trim(), overflow, left: c.left - r.left, right: r.right - c.right, top: c.top - r.top, bottom: r.bottom - c.bottom }] : [];
  });
  const controls = document.querySelector('.controls')?.getBoundingClientRect();
  const counter = document.querySelector('.counter')?.getBoundingClientRect();
  const captionEl = document.querySelector('.caption');
  const controlItems = [...document.querySelectorAll('.controls .buttons > button, .controls .buttons > a')].map((el) => {
    const r = el.getBoundingClientRect();
    return { text: el.textContent.replace(/\\s+/g, ' ').trim(), width: r.width, top: r.top, bottom: r.bottom };
  }).filter((item) => item.width > 0);
  const controlGap = parseFloat(getComputedStyle(document.querySelector('.controls .buttons')).columnGap) || 0;
  const firstTop = controlItems.length ? Math.min(...controlItems.map((item) => item.top)) : 0;
  const firstRow = controlItems.filter((item) => Math.abs(item.top - firstTop) < 2);
  const firstRowWidth = firstRow.reduce((sum, item) => sum + item.width, 0) + Math.max(0, firstRow.length - 1) * controlGap;
  const value = (selector, attr) => fig.querySelector(selector)?.getAttribute(attr) ?? 'missing';
  return {
    phase: +fig.dataset.animationPhase,
    finalPhase: +fig.dataset.animationFinalPhase,
    counter: document.querySelector('.counter')?.textContent.replace(/\\s+/g, ' ').trim(),
    aria: svg.getAttribute('aria-label'),
    captionText: captionEl?.textContent.replace(/\\s+/g, ' ').trim(),
    captionOverflow: captionEl ? captionEl.scrollHeight - captionEl.clientHeight : null,
    visibleText: texts.map((r) => r.text).join(' | '),
    minFont: texts.length ? Math.min(...texts.map((r) => r.size)) : null,
    overflow, overlaps, footnoteCollisions, undefinedVars, firstFill, cardOverflow,
    request: value('[data-close-request]', 'data-close-request'),
    arrow: value('[data-close-arrow]', 'data-close-arrow'),
    recap: value('[data-close-recap]', 'data-close-recap'),
    receipts: value('[data-close-receipts]', 'data-close-receipts'),
    runtime: value('[data-runtime-state]', 'data-runtime-state'),
    destination: value('[data-close-destination]', 'data-close-destination'),
    pending: value('[data-pending]', 'data-pending'),
    adapter: value('[data-adapter]', 'data-adapter'),
    localTasks: value('[data-local-tasks]', 'data-local-tasks'),
    cleanup: value('[data-cleanup]', 'data-cleanup'),
    adapterWaitS: value('[data-adapter-wait-s]', 'data-adapter-wait-s'),
    replyText: value('[data-reply-text]', 'data-reply-text'),
    closeEventId: value('[data-close-event-id]', 'data-close-event-id'),
    textDone: value('[data-text-done]', 'data-text-done'),
    responseDone: value('[data-response-done]', 'data-response-done'),
    sessionClosed: value('[data-session-closed]', 'data-session-closed'),
    socketClose: value('[data-socket-close]', 'data-socket-close'),
    successRecapText: (() => {
      const el = fig.querySelector('[data-success-recap]');
      return el && shown(el) ? el.textContent.trim() : '';
    })(),
    failureError: value('[data-failure-error]', 'data-failure-error'),
    errorCode: value('[data-failure-error]', 'data-error-code'),
    errorMessage: value('[data-failure-error]', 'data-error-message'),
    errorEventId: value('[data-failure-error]', 'data-error-event-id'),
    errorFatal: value('[data-failure-error]', 'data-error-fatal'),
    outputCleared: value('[data-output-cleared]', 'data-output-cleared'),
    replyState: value('[data-reply-state]', 'data-reply-state'),
    adapterClosed: value('[data-adapter-closed]', 'data-adapter-closed'),
    controlItems, controlGap, firstRowWidth,
    documentOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    controlsBottom: controls?.bottom,
    counterBottom: counter?.bottom,
    svgHeight: sr.height,
    captionY: captionEl?.getBoundingClientRect().y,
    controlsY: controls?.y,
    documentHeight: document.documentElement.scrollHeight,
    viewportHeight: innerHeight,
  };
})()`;
new Function(stateExpression);

function expectedMechanism(state, reduced) {
  if (STEP === 1) return {
    request: reduced || state.phase >= 2 ? 'arrived' : state.phase === 1 ? 'sent' : 'not-sent',
    arrow: reduced || state.phase >= 2 ? 'arrived' : 'waiting',
    recap: String(reduced || state.phase >= 3),
    receipts: 'unanswered',
    runtime: reduced || state.phase >= 2 ? 'request-received' : 'waiting',
    destination: 'realtime-runtime',
  };
  if (STEP === 2) return {
    runtime: reduced || state.phase >= 1 ? 'closing' : 'open',
    pending: reduced || state.phase >= 2 ? 'cleared' : 'pending',
    adapter: reduced || state.phase >= 4 ? 'returned' : state.phase === 3 ? 'waiting' : 'not-called',
    localTasks: reduced || state.phase >= 5 ? 'done' : state.phase === 4 ? 'cancelling' : 'waiting',
    cleanup: reduced || state.phase >= 5 ? 'done' : 'waiting',
    receipts: 'held',
    adapterWaitS: '30',
    replyText: 'partial',
    closeEventId: 'client_session.close',
  };
  if (STEP === 3) return {
    textDone: reduced || state.phase >= 4 ? 'sent' : state.phase >= 1 ? 'queued' : 'hidden',
    responseDone: reduced || state.phase >= 5 ? 'sent' : state.phase >= 2 ? 'queued' : 'hidden',
    sessionClosed: reduced || state.phase >= 6 ? 'sent' : state.phase >= 3 ? 'queued' : 'hidden',
    socketClose: reduced || state.phase >= 7 ? 'closed' : 'hidden',
    runtime: reduced || state.phase >= 3 ? 'closed' : 'closing',
    receipts: reduced || state.phase >= 7 ? 'complete' : 'forming',
    replyText: 'partial',
    closeEventId: 'client_session.close',
  };
  if (STEP === 4) return {
    adapter: reduced || state.phase >= 2 ? 'timed-out' : state.phase >= 1 ? 'stalled' : 'waiting',
    adapterClosed: reduced || state.phase >= 1 ? 'true' : 'false',
    localTasks: reduced || state.phase >= 3 ? 'done' : state.phase === 2 ? 'cancelling' : 'waiting',
    outputCleared: reduced || state.phase >= 4 ? 'cleared' : 'pending',
    sessionClosed: reduced || state.phase >= 5 ? 'absent' : 'waiting',
    failureError: reduced || state.phase >= 7 ? 'sent' : state.phase >= 5 ? 'queued' : 'hidden',
    errorCode: 'cleanup_timeout',
    errorMessage: '',
    errorEventId: 'client_session.close',
    errorFatal: 'true',
    socketClose: reduced || state.phase >= 8 ? 'closed' : 'hidden',
    runtime: reduced || state.phase >= 6 ? 'closed' : 'closing',
    receipts: reduced || state.phase >= 8 ? 'complete' : 'forming',
    replyState: 'empty',
    textDone: 'missing',
    responseDone: 'missing',
    closeEventId: 'client_session.close',
    adapterWaitS: '0.05',
  };
  throw new Error(`No mechanism expectations for Step ${STEP}`);
}

async function stageEntry(lang, width, height, entry, reduced = false) {
  const scope = `${lang}-${width}-${entry}${reduced ? '-reduced' : ''}`;
  const page = await browser.tab({ width, height, mobile: width < 600, reducedMotion: reduced });
  const states = [], signatures = new Set();
  try {
    const chapterPrevious = entry === 'chapter-previous';
    const previousBase = BASE.replace('/omni/ch/20-realtime-session-close/', '/omni/ch/19-session-node-replacement/');
    const url = chapterPrevious ? `${previousBase}?step=4` : `${BASE}?step=${entry === 'previous' ? STEP - 1 : STEP}`;
    await page.goto(url);
    await page.evaluate(`localStorage.setItem('lang','${lang}'); localStorage.setItem('deep','0')`);
    await page.goto(url);
    if (chapterPrevious) {
      await waitFor(page, `document.querySelector('figure.viz')?.dataset.animationStep === '3'`);
      await sleep(500);
      await page.evaluate(`document.querySelector('a.chapter.next').click()`);
    } else if (entry === 'previous') {
      await waitFor(page, `document.querySelector('figure.viz')?.dataset.animationStep === '${STEP - 2}'`);
      await sleep(500);
      await page.press('ArrowRight');
    }
    await waitFor(page, `document.querySelector('figure.viz')?.dataset.animationStep === '${STEP - 1}'`);
    const seen = new Set(), started = Date.now();
    while (Date.now() - started < 15000) {
      let state = await page.evaluate(stateExpression);
      if (!state) throw new Error('missing figure');
      if (!seen.has(state.phase)) {
        await sleep(350);
        state = await page.evaluate(stateExpression);
        seen.add(state.phase);
        states.push(state);
        const expected = expectedMechanism(state, reduced);
        const actual = STEP === 1
          ? { request: state.request, arrow: state.arrow, recap: state.recap, receipts: state.receipts, runtime: state.runtime, destination: state.destination }
          : STEP === 2
            ? { runtime: state.runtime, pending: state.pending, adapter: state.adapter, localTasks: state.localTasks, cleanup: state.cleanup, receipts: state.receipts, adapterWaitS: state.adapterWaitS, replyText: state.replyText, closeEventId: state.closeEventId }
            : STEP === 3
              ? { textDone: state.textDone, responseDone: state.responseDone, sessionClosed: state.sessionClosed, socketClose: state.socketClose, runtime: state.runtime, receipts: state.receipts, replyText: state.replyText, closeEventId: state.closeEventId }
              : { adapter: state.adapter, adapterClosed: state.adapterClosed, localTasks: state.localTasks, outputCleared: state.outputCleared, sessionClosed: state.sessionClosed, failureError: state.failureError, errorCode: state.errorCode, errorMessage: state.errorMessage, errorEventId: state.errorEventId, errorFatal: state.errorFatal, socketClose: state.socketClose, runtime: state.runtime, receipts: state.receipts, replyState: state.replyState, textDone: state.textDone, responseDone: state.responseDone, closeEventId: state.closeEventId, adapterWaitS: state.adapterWaitS };
        signatures.add(Object.values(actual).join('|'));
        if (JSON.stringify(actual) !== JSON.stringify(expected)) fail(scope, `phase ${state.phase} mechanism ${JSON.stringify({ actual, expected })}`);
        if (STEP === 3 && state.phase >= 4 && state.phase < FINAL_PHASE) {
          const event = ['response.output_text.done', 'response.done', 'session.closed'][state.phase - 4];
          const expectedRecap = `${lang === 'zh' ? '已发送：' : 'sent: '}${event}`;
          if (state.successRecapText !== expectedRecap) fail(scope, `phase ${state.phase} sender line ${JSON.stringify({ actual: state.successRecapText, expected: expectedRecap })}`);
        }
        if (STEP === 4 && (state.phase === 1 || state.phase === 2)) {
          const required = state.phase === 1
            ? ['should_stall_close = true', lang === 'zh' ? '卡住' : 'stall']
            : ['TimeoutError', 'finally', lang === 'zh' ? '取消' : 'cancel'];
          for (const text of required) if (!state.visibleText.toLowerCase().includes(text.toLowerCase())) fail(scope, `phase ${state.phase} missing ${text}`);
          if (state.localTasks !== (state.phase === 2 ? 'cancelling' : 'waiting') || state.outputCleared !== 'pending') fail(scope, `phase ${state.phase} cleanup ran before the adapter wait ended`);
        }
        if (state.counter !== counterText) fail(scope, `counter ${state.counter}, expected ${counterText}`);
        if (state.aria !== state.captionText) fail(scope, `ARIA/caption mismatch phase ${state.phase}`);
        for (const item of state.overflow) fail(scope, `phase ${state.phase} overflow ${JSON.stringify(item)}`);
        for (const item of state.cardOverflow) fail(scope, `phase ${state.phase} own-card overflow ${JSON.stringify(item)}`);
        for (const item of state.overlaps) fail(scope, `phase ${state.phase} overlap ${JSON.stringify(item)}`);
        for (const item of state.footnoteCollisions) fail(scope, `phase ${state.phase} footnote collision ${JSON.stringify(item)}`);
        for (const name of state.undefinedVars) fail(scope, `undefined colour ${name}`);
        if (state.firstFill === 'rgb(0, 0, 0)') fail(scope, 'shape fell back to black');
        if (state.documentOverflow > 1 || state.captionOverflow > 1) fail(scope, `page=${state.documentOverflow} caption=${state.captionOverflow}`);
        if (state.minFont < 10) fail(scope, `phase ${state.phase} font ${state.minFont}`);
        if (width < 600 && (state.controlsBottom > height + 1 || state.counterBottom > height + 1)) fail(scope, `controls below viewport ${state.controlsBottom}/${state.counterBottom}>${height}`);
        if (width < 600 && state.firstRowWidth > width - 24 + 1) fail(scope, `first control row ${state.firstRowWidth}>${width - 24}`);
        if (state.phase === FINAL_PHASE) {
          const required = STEP === 1
            ? (lang === 'zh' ? ['partial', 'client_session.close', '三组结果'] : ['partial', 'client_session.close', 'groups'])
            : STEP === 2
              ? ['partial', 'client_session.close', 'CLOSING', 'pending_pcm', 'pending_frames', 'adapter.close', 'cancel_local_tasks', '30 s', lang === 'zh' ? '已允许' : 'granted', 'response.output_text.done', 'response.done', 'session.closed', 'WebSocket close', lang === 'zh' ? '构造' : 'constructed']
              : STEP === 3
                ? ['partial', 'client_session.close', 'response.output_text.done', 'response.done', 'cancelled', 'client_closed', 'session.closed', '1000', 'CLOSED']
                : ['should_stall_close = true', 'TimeoutError', 'message=""', 'error.event_id', 'close_error="release failed"', 'fake', lang === 'zh' ? '已释放' : 'released', lang === 'zh' ? '按源码构造' : 'source-derived', '0.05 s', '30 s', '600', 'reply = []', lang === 'zh' ? '没有回答' : 'no response', 'adapter.is_closed = true', 'session.closed', lang === 'zh' ? '不会发出' : 'not emitted', 'fatal', 'cleanup_timeout', 'client_session.close', '1011', 'CLOSED', lang === 'zh' ? '清空' : 'cleared'];
          for (const text of required) if (!state.visibleText.toLowerCase().includes(text.toLowerCase())) fail(scope, `final missing ${text}`);
        }
        if (states.length === 1 && ((lang === 'en' && width === 1440) || (lang === 'zh' && width === 390))) writeFileSync(`${OUT}s${STEP}-${scope}-early.png`, await page.screenshot());
        if (state.phase === FINAL_PHASE && ((lang === 'en' && width === 1440) || (lang === 'zh' && width === 390))) writeFileSync(`${OUT}s${STEP}-${scope}-final.png`, await page.screenshot());
        if ((STEP === 3 && state.phase >= 4 && state.phase < FINAL_PHASE || STEP === 4 && (state.phase === 1 || state.phase === 2 || state.phase === 4 || state.phase === 5)) && ((lang === 'en' && width === 1440) || (lang === 'zh' && width === 390))) writeFileSync(`${OUT}s${STEP}-${scope}-p${state.phase}.png`, await page.screenshot());
      }
      if (seen.has(FINAL_PHASE) || (reduced && seen.size)) break;
      await sleep(80);
    }
    if (!reduced && seen.size !== FINAL_PHASE + 1) fail(scope, `expected ${FINAL_PHASE + 1} phases, got ${[...seen]}`);
    if (reduced && (!seen.has(FINAL_PHASE) || states.length !== 1)) fail(scope, 'reduced motion did not land directly on final phase');
    if (signatures.size < (reduced ? 1 : FINAL_PHASE + 1)) fail(scope, `mechanism changes ${signatures.size}, expected ${FINAL_PHASE + 1}`);
    stageEntries.push({ scope, lang, width, height, entry, reduced, mechanismChanges: signatures.size, states });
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
      const mathOverflow = [...body.querySelectorAll('.katex')].map((el) => {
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
        formulaOverflow, mathOverflow, mathCount: body.querySelectorAll('.katex').length, tableOverflow,
        rawMath: visibleBody.textContent.includes('$$'),
        katexErrors: body.querySelectorAll('.katex-error').length,
        minStageFont: Math.min(...figures),
        captionOverflow: caption.scrollHeight - caption.clientHeight,
        heading: body.querySelector('h2')?.textContent,
        counter: document.querySelector('.counter')?.textContent.replace(/\\s+/g, ' ').trim(),
      };
    })()`);
    if (record.expanded !== 'true' || !record.open || !record.focusInside) fail(scope, 'drawer identity or focus failed');
    if (record.counter !== counterText || !record.heading?.includes(lang === 'zh' ? `第 ${STEP} 步` : `Step ${STEP}`)) fail(scope, `wrong drawer step: ${record.counter} ${record.heading}`);
    if (record.bodyOverflow > 1 || record.documentOverflow > 1 || record.captionOverflow > 1) fail(scope, `drawer overflow body=${record.bodyOverflow} page=${record.documentOverflow} caption=${record.captionOverflow}`);
    if (record.formulaOverflow.some((n) => n > 1) || record.mathOverflow.some((n) => n > 1) || record.tableOverflow.some((n) => n > 1)) fail(scope, 'formula or table overflow');
    if (record.rawMath || record.katexErrors) fail(scope, 'raw math or KaTeX error');
    if (record.minStageFont < 10) fail(scope, `drawer-open stage font ${record.minStageFont}`);
    await page.press('Tab');
    const tabInside = await page.evaluate(`document.querySelector('#deep-panel').contains(document.activeElement)`);
    if (!tabInside) fail(scope, 'Tab escaped drawer');
    if ((lang === 'en' && width === 1440) || (lang === 'zh' && width === 390)) writeFileSync(`${OUT}s${STEP}-${scope}.png`, await page.screenshot());
    await page.press('Escape');
    await waitFor(page, `!document.querySelector('#deep-panel')?.open && document.activeElement?.classList.contains('deep')`);
    deepEntries.push({ scope, lang, width, height, ...record, tabInside });
  } catch (error) {
    fail(scope, error.stack || error.message);
  } finally {
    await page.close();
  }
}

try {
  const configs = [
    { lang: 'en', width: 1440, height: 900, entry: 'direct' },
    { lang: 'zh', width: 1440, height: 900, entry: 'direct' },
    { lang: 'zh', width: 360, height: 844, entry: 'direct' },
    { lang: 'zh', width: 390, height: 844, entry: 'direct' },
    { lang: 'zh', width: 430, height: 844, entry: 'direct' },
    { lang: 'en', width: 360, height: 844, entry: 'direct' },
    { lang: 'en', width: 390, height: 844, entry: 'direct' },
    { lang: 'en', width: 430, height: 844, entry: 'direct' },
    { lang: 'en', width: 1440, height: 900, entry: 'direct', reduced: true },
    { lang: 'zh', width: 390, height: 844, entry: 'direct', reduced: true },
  ];
  if (STEP > 1) {
    configs.push({ lang: 'en', width: 1440, height: 900, entry: 'previous' });
    configs.push({ lang: 'zh', width: 1440, height: 900, entry: 'previous' });
    configs.push({ lang: 'zh', width: 390, height: 844, entry: 'previous' });
  } else {
    configs.push({ lang: 'en', width: 1440, height: 900, entry: 'chapter-previous' });
    configs.push({ lang: 'zh', width: 1440, height: 900, entry: 'chapter-previous' });
    configs.push({ lang: 'zh', width: 390, height: 844, entry: 'chapter-previous' });
  }
  for (const config of configs) await stageEntry(config.lang, config.width, config.height, config.entry, !!config.reduced);
  for (const lang of ['en', 'zh']) for (const width of [1440, 360, 390, 430]) await deepEntry(lang, width, width === 1440 ? 900 : 844);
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
