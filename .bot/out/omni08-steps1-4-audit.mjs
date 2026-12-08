// Omni-08: every readiness step changes the same request or stream objects.
import { writeFileSync, mkdirSync } from 'node:fs';
import { launch, sleep } from '../../scripts/lib/browser.mjs';

const base = (process.env.BASE || 'http://localhost:4342/learning-sglang').replace(/\/$/, '');
const chapter = `${base}/omni/ch/04-readiness-contracts/`;
const outDir = process.env.OUT || '.bot/out/omni08-final-matrix';
const FINAL_PHASE = { 1: 2, 2: 4, 3: 2, 4: 5, 5: 3, 6: 2 };
const STEPS = (process.env.STEPS || '1,2,3,4,5,6').split(',').map(Number);
mkdirSync(outDir, { recursive: true });

const EXPECTED = {
  en: [
    ['0 / 2 ARRIVED', '1 / 2 ARRIVED', 'thinker → scheduler'],
    ['1 chunk stored', '2 chunks stored', 'prefetched_chunks = [0,1,2]', 'scheduler.abort(A)', 'CompleteMessage(success=false)'],
    ['A · 4 / 5 usable', 'A · 5 / 5 usable', 'B · 3 stored · 2 / 5 usable'],
    ['excluded this decode', '2 / 2 inputs · ready', '[1, 2] + [20, 20] = [21, 22]', 'WAIT · feedback kept', '2 / 2 inputs · ready', '[1, 2] + [7, 8] = [8, 10]'],
    ['ready check: A waits; only B is ready', "copy_rows keeps A's KV slot, length and next input id", "B's result is processed; A returns unchanged, still not ready", 'feedback arrives; A can decode next'],
    ['start: B decodes while A waits in excluded_batch', 'handle_batch_failure: B gets E and aborts; A is not in this batch yet', 'merge_excluded_rows: A returns with the same KV state; no next decode shown'],
  ],
  zh: [
    ['0 / 2 份已到', '1 / 2 份已到', 'thinker → scheduler'],
    ['1 段已存', '2 段已存', 'prefetched_chunks = [0,1,2]', 'scheduler.abort(A)', 'CompleteMessage(success=false)'],
    ['A · 4 / 5 段可用', 'A · 5 / 5 段可用', 'B · 3 段已存 · 2 / 5 段可用'],
    ['本轮 decode 排除', '2 / 2 份输入 · 就绪', '[1, 2] + [20, 20] = [21, 22]', '等待 · feedback 保留', '2 / 2 份输入 · 就绪', '[1, 2] + [7, 8] = [8, 10]'],
    ['就绪检查：A 等待；只有 B 就绪', 'copy_rows 保留 A 的 KV 位置、长度和下一个输入 id', 'B 的结果处理完；A 原样回来，但仍未就绪', 'feedback 到了；A 下轮可以 decode'],
    ['开场：B decode，A 在 excluded_batch 等待', 'handle_batch_failure：B 收到 E 并中止；A 还不在本轮 batch', 'merge_excluded_rows：A 带同样的 KV 状态合回；不画下一次 decode'],
  ],
};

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
  const box = (el) => ({ x: Number(el.getAttribute('x')), y: Number(el.getAttribute('y')), width: Number(el.getAttribute('width')), height: Number(el.getAttribute('height')) });
  const streamChunks = [...svg.querySelectorAll('[data-stream="chunk"]')].filter(visible).map((el) => ({
    id: el.getAttribute('data-chunk'), fill: el.getAttribute('fill'), stroke: el.getAttribute('stroke'), ...box(el),
  }));
  const payload = svg.querySelector('[data-stream="payload"]');
  const payloadBox = payload ? box(payload) : null;
  const payloadChunkOverlaps = payloadBox ? streamChunks.map((chunk) => Math.max(0, Math.min(chunk.x + chunk.width, payloadBox.x + payloadBox.width) - Math.max(chunk.x, payloadBox.x)) * Math.max(0, Math.min(chunk.y + chunk.height, payloadBox.y + payloadBox.height) - Math.max(chunk.y, payloadBox.y))) : [];
  const attached = svg.querySelector('[data-stream="attached"]');
  const doneChunks = [...svg.querySelectorAll('[data-build="done-chunk"]')].filter(visible).map((el) => ({
    end: el.getAttribute('data-end') === 'true', fill: el.getAttribute('fill'),
    stroke: el.getAttribute('stroke'), dash: el.getAttribute('stroke-dasharray'),
  }));
  const peer = svg.querySelector('[data-feedback="peer"]');
  const rejoinA = svg.querySelector('[data-rejoin="a"]');
  const failureA = svg.querySelector('[data-failure="a"]');
  const failureB = svg.querySelector('[data-failure="b"]');
  const failureBSwatch = svg.querySelector('[data-failure="b-swatch"]');
  return {
    step: root.getAttribute('data-animation-step'), phase: root.getAttribute('data-animation-phase'),
    final: root.getAttribute('data-animation-final-phase'), counter: document.querySelector('.counter')?.textContent.replace(/\s+/g, ' ').trim(),
    aria: svg.getAttribute('aria-label') || '',
    text: texts.map((el) => el.textContent.trim()).join('|'), signature: texts.map((el) => el.textContent.trim()).concat(rects).join('|'),
    minFont: Math.min(...boxes.map((b) => b.font)),
    streamChunks,
    payloadChunkOverlaps,
    attached: attached && visible(attached) ? attached.textContent : '',
    doneChunks,
    peerVisible: peer ? visible(peer) : false,
    rejoinLocation: rejoinA?.getAttribute('data-location') || '',
    rejoinReady: rejoinA?.getAttribute('data-ready') === 'true',
    rejoinStyle: rejoinA?.getAttribute('style') || '',
    failureLocation: failureA?.getAttribute('data-location') || '',
    failureStyle: failureA?.getAttribute('style') || '',
    failureBStatus: failureB?.getAttribute('data-status') || '',
    failureBSwatchFill: failureBSwatch?.getAttribute('fill') || '',
    failureBSwatchStroke: failureBSwatch?.getAttribute('stroke') || '',
    failureBFill: failureB?.querySelector('rect')?.getAttribute('fill') || '',
    failureSwatches: [...svg.querySelectorAll('[data-stream="failure-swatch"]')].filter(visible).length,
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
  } else if (step === 1) {
    await page.goto(`${base}/omni/ch/03-request-binding/?step=5`);
    await setLang(page, lang);
    await waitFor(page, `document.querySelector('[data-animation-step]')?.getAttribute('data-animation-step') === '4' && !!document.querySelector('.chapter.next')`);
    await page.evaluate(`document.querySelector('.chapter.next').click()`);
  } else {
    await page.goto(`${chapter}?step=${step - 1}`);
    await setLang(page, lang);
    await waitFor(page, `document.querySelector('[data-animation-step]')?.getAttribute('data-animation-step') === '${step - 2}'`);
    await sleep(750);
    await page.press('ArrowRight');
  }
  await waitFor(page, `!!document.documentElement`);
  await setLang(page, lang);
  return waitFor(page, `document.querySelector('[data-animation-step]')?.getAttribute('data-animation-step') === '${step - 1}' && document.querySelector('.counter')?.textContent.replace(/\\s+/g, ' ').trim() === '0${step} / 08'`);
}

function checkState(result, state, phase, lang) {
  let expected = EXPECTED[lang][result.step - 1][phase];
  if (result.combo === 'zh-390' && result.step === 1 && phase === 2) expected = '→ scheduler';
  if (result.combo === 'zh-390' && result.step === 2 && phase === 2) expected = 'prefetched = [0,1,2]';
  if (result.combo === 'zh-390' && result.step === 5) expected = [
    '就绪检查：只有 B 就绪',
    'copy_rows：A 保留 KV 状态',
    'merge_excluded_rows：A 回来，仍等待',
    'feedback ✓ · A 下轮可以 decode',
  ][phase];
  if (result.combo === 'zh-390' && result.step === 6) expected = [
    '开场：B decode；A 在外等待',
    '失败处理：B 收到 E；A 仍等待',
    '合回：A 带同样的 KV 状态回来',
  ][phase];
  const failures = [];
  if (!result.entered || state.counter !== `0${result.step} / 08` || state.step !== String(result.step - 1) || state.final !== String(FINAL_PHASE[result.step]) || state.phase !== String(phase)) failures.push('identity');
  if (!state.text.includes(expected)) failures.push(`missing: ${expected}`);
  const mapTerms = result.step === 1
    ? ['one-shot', 'buffered stream', 'decode feedback', lang === 'zh' ? '第 2–3 步' : 'Steps 2–3']
    : result.step === 2
      ? ['buffered stream', 'store 1 of 2', lang === 'zh' ? '早到 chunk 按顺序等待' : 'early chunks wait in order']
      : result.step === 3
        ? ['buffered stream', '2 of 3', 'build 2 of 2']
        : result.step === 4
          ? ['decode feedback', '3 of 3']
          : result.step === 5
            ? ['excluded_batch', 'KV', 'running batch']
            : ['handle_batch_failure', 'merge_excluded_rows'];
  for (const term of mapTerms) if (!state.text.includes(term)) failures.push(`missing map term: ${term}`);
  if (result.step === 2) {
    if (state.streamChunks.length !== Math.min(phase + 1, 3)) failures.push(`stream chunk count: ${state.streamChunks.length}`);
    if (state.streamChunks.some((chunk) => chunk.fill !== 'var(--accent-soft)')) failures.push('received chunk lost its blue fill');
    if (state.streamChunks.at(-1)?.stroke !== 'var(--gen)') failures.push('newest chunk lost its orange border');
    if (state.payloadChunkOverlaps.some((area) => area > 0)) failures.push(`payload covers a chunk: ${JSON.stringify(state.payloadChunkOverlaps)}`);
    if (phase < 2 && state.attached) failures.push('payload attached before arrival');
    if (phase >= 2 && !state.attached.includes('prefetched')) failures.push('buffered chunks were not attached to the payload');
    if (!state.text.includes('can_accept_stream_before_payload = false')) failures.push('missing opt-out flag');
    if ((state.text.includes('scheduler.abort(A)')) !== (phase === 3)) failures.push('abort timing');
    if ((state.text.includes('CompleteMessage(success=false)')) !== (phase >= 4)) failures.push('failed completion timing');
    if ((state.text.includes(lang === 'zh' ? '0 段已存 ·' : '0 stored ·')) !== (phase >= 3)) failures.push('empty rejected inbox timing');
    if (phase < 3 && state.text.includes(lang === 'zh' ? 'chunk 0 先到' : 'chunk 0 arrives first')) failures.push('constructed rejection started too early');
    if (state.failureSwatches !== (phase >= 4 ? 1 : 0)) failures.push(`failure swatch count: ${state.failureSwatches}`);
  }
  if (result.step === 3 && phase === 2) {
    if (state.doneChunks.length !== 3 || state.doneChunks.filter((chunk) => chunk.end).length !== 1) failures.push('stored chunks do not include one trailing marker');
    if (!state.doneChunks.at(-1)?.end || !state.doneChunks.at(-1)?.dash || state.doneChunks.at(-1)?.dash === 'none') failures.push('trailing marker is not visibly excluded');
    if (!state.text.includes('im_end')) failures.push('trailing im_end is not named');
  }
  if (result.step === 4) {
    if (phase === 0 && (!state.peerVisible || !state.text.includes(lang === 'zh' ? '本轮运行' : 'decodes'))) failures.push('ready peer does not continue while A waits');
    if (phase >= 3) {
      if (!state.text.includes(lang === 'zh' ? '新例子 · 同一 A' : 'NEW EXAMPLE · SAME A')) failures.push('separate feedback-first run missing');
      if (state.text.includes(lang === 'zh' ? '文字流 · 未结束' : 'text stream · open') !== (phase === 3)) failures.push('open-stream timing');
      if (state.text.includes(lang === 'zh' ? '文字流 · 已结束' : 'text stream · done') !== (phase >= 4)) failures.push('stream-done timing');
      if (!state.text.includes(lang === 'zh' ? '下段文字：空' : 'next text: empty')) failures.push('missing-text queue is not visible');
    } else if (state.text.includes(lang === 'zh' ? '新例子 · 同一 A' : 'NEW EXAMPLE · SAME A')) failures.push('separate run appeared too early');
  }
  if (result.step === 5) {
    const expectedLocation = phase === 1 ? 'excluded' : 'running';
    if (state.rejoinLocation !== expectedLocation) failures.push(`rejoin location: ${state.rejoinLocation} != ${expectedLocation}`);
    if (state.rejoinReady !== (phase >= 3)) failures.push(`rejoin readiness: ${state.rejoinReady}`);
    if (!state.rejoinStyle.includes('transform') || !state.rejoinStyle.includes('transition')) failures.push('rejoin movement is not animated');
    if (!state.text.includes(lang === 'zh' ? '位置 7 · 3 个 token · 下一 id 9' : 'slot 7 · 3 tokens · next id 9')) failures.push('waiting row lost its concrete preserved KV state');
    if ((state.text.includes(lang === 'zh' ? '结果已处理' : 'result processed')) !== (phase >= 2)) failures.push('B result boundary timing');
    if ((state.text.includes(lang === 'zh' ? 'B · 正在 decode' : 'B · decodes')) !== (phase === 1)) failures.push('B decode starts before or after the filtered phase');
  }
  if (result.step === 6) {
    const expectedAria = lang === 'zh'
      ? 'B 的 decode 失败，A 在 excluded_batch 等待。失败处理先中止 B，再由 merge_excluded_rows 让 A 带同样的 KV 状态合回。'
      : "B's decode fails while A waits in excluded_batch. The failure handler aborts B, then merge_excluded_rows returns A with the same KV state.";
    if (state.aria !== expectedAria) failures.push(`aria identity: ${state.aria}`);
    if (state.text.includes('super()')) failures.push('unexplained super() on stage');
    if (!state.text.includes(lang === 'zh' ? '通用失败处理' : 'generic')) failures.push('generic handler has no plain-language role');
    const expectedLocation = phase === 2 ? 'running' : 'excluded';
    if (state.failureLocation !== expectedLocation) failures.push(`failure location: ${state.failureLocation} != ${expectedLocation}`);
    if (state.failureBStatus !== (phase >= 1 ? 'failed' : 'decoding')) failures.push(`failure B status: ${state.failureBStatus}`);
    const expectedBColor = phase >= 1 ? 'var(--eos)' : 'var(--accent)';
    const expectedBSoft = phase >= 1 ? 'var(--eos-soft)' : 'var(--accent-soft)';
    if (state.failureBSwatchFill !== expectedBSoft || state.failureBSwatchStroke !== expectedBColor || state.failureBFill !== expectedBSoft) failures.push(`B/swatch colors: ${state.failureBFill}/${state.failureBSwatchFill}/${state.failureBSwatchStroke}`);
    if (!state.failureStyle.includes('transform') || !state.failureStyle.includes('transition')) failures.push('failure merge movement is not animated');
    if (!state.text.includes(lang === 'zh' ? '位置 7 · 3 个 token · 下一 id 9' : 'slot 7 · 3 tokens · next id 9')) failures.push('failed-step row lost its concrete preserved KV state');
    if ((state.text.includes('abort(B)')) !== (phase >= 1)) failures.push('B failure/abort timing');
    if ((state.text.includes('forward failed')) !== (phase >= 1)) failures.push('E timing');
    if (phase === 2 && !state.text.includes(lang === 'zh' ? 'A · 等待' : 'A · waiting')) failures.push('A became ready or disappeared after failure merge');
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
let negativeControlDetected = false;
let negativeRejoinControlDetected = false;
let negativeFeedbackControlDetected = false;
let negativeFailureControlDetected = false;
try {
  for (const step of STEPS) {
    for (const combo of [
      { name: 'en-desktop', lang: 'en', vp: {} },
      { name: 'zh-desktop', lang: 'zh', vp: {} },
      { name: 'zh-390', lang: 'zh', vp: { width: 390, height: 844, mobile: true } },
    ]) {
      for (const entry of ['direct', 'previous']) {
        console.log(`stage s${step} ${combo.name} ${entry}`);
        const page = await browser.tab(combo.vp);
        const result = { kind: 'stage', step, combo: combo.name, entry, states: [], failures: [] };
        result.entered = await openEntry(page, step, entry, combo.lang);
        const phases = entry === 'direct' ? Array.from({ length: FINAL_PHASE[step] + 1 }, (_, index) => index) : [0, FINAL_PHASE[step]];
        for (const phase of phases) {
          if (!await waitPhase(page, phase)) result.failures.push(`phase ${phase} timeout`);
          await sleep(450);
          const state = await page.evaluate(STATE);
          if (step === 2 && combo.name === 'en-desktop' && entry === 'direct' && phase === 4) {
            const negative = { ...state, text: state.text.replace('CompleteMessage(success=false)', '') };
            if (checkState(result, negative, phase, combo.lang).some((failure) => failure.includes('CompleteMessage(success=false)'))) negativeControlDetected = true;
          }
          if (step === 5 && combo.name === 'en-desktop' && entry === 'direct' && phase === 2) {
            const negative = { ...state, rejoinLocation: 'excluded' };
            if (checkState(result, negative, phase, combo.lang).some((failure) => failure.includes('rejoin location'))) negativeRejoinControlDetected = true;
          }
          if (step === 4 && combo.name === 'en-desktop' && entry === 'direct' && phase === 3) {
            const negative = { ...state, text: state.text.replace('text stream · open', 'text stream · done') };
            if (checkState(result, negative, phase, combo.lang).some((failure) => failure.includes('stream-done timing') || failure.includes('open-stream timing'))) negativeFeedbackControlDetected = true;
          }
          if (step === 6 && combo.name === 'en-desktop' && entry === 'direct' && phase === 2) {
            const negative = { ...state, failureLocation: 'excluded' };
            if (checkState(result, negative, phase, combo.lang).some((failure) => failure.includes('failure location'))) negativeFailureControlDetected = true;
          }
          const record = { phase, ...state, failures: checkState(result, state, phase, combo.lang) };
          result.failures.push(...record.failures);
          result.states.push(record);
          writeFileSync(`${outDir}/s${step}-${combo.name}-${entry}-p${phase}.png`, await page.screenshot());
        }
        if (entry === 'direct') {
          for (let i = 1; i < result.states.length; i++) {
            if (result.states[i].signature === result.states[i - 1].signature) result.failures.push(`static mechanism ${i - 1}→${i}`);
          }
          directFinals.set(`${step}-${combo.name}`, result.states.at(-1).signature);
        } else if (directFinals.get(`${step}-${combo.name}`) !== result.states.at(-1).signature) {
          result.failures.push('direct/previous final mismatch');
        }
        results.push(result);
        await page.close();
      }
    }
  }

  for (const step of STEPS) {
    for (const lang of ['en', 'zh']) {
      for (const width of [1440, 360, 390, 430]) {
        const page = await browser.tab(width === 1440 ? {} : { width, height: 844, mobile: true });
        const result = { kind: 'deep', step, combo: `${lang}-${width}`, states: [], failures: [] };
        result.entered = await openEntry(page, step, 'direct', lang);
        await waitPhase(page, FINAL_PHASE[step]);
        await sleep(450);
        await page.evaluate(`if (!document.querySelector('#deep-panel').open) document.querySelector('.deep').click()`);
        if (!await waitFor(page, `document.querySelector('#deep-panel')?.open === true`)) result.failures.push('deep did not open');
        await sleep(250);
        const expectedDeep = step === 2
          ? ['can_accept_stream_before_payload', 'scheduler.abort(A)', 'CompleteMessage(success=False)', 'test_stage_streaming.py:789-825']
          : step === 5
            ? ['copy_rows()', 'merge_excluded_rows()', 'talker_scheduler.py:185-216', 'test_talker.py:1290-1321']
            : step === 6
              ? ['handle_batch_failure()', 'merge_excluded_rows()', 'omni_scheduler.py:3297-3317', 'test_talker.py:1405-1416']
              : [];
        const deep = await page.evaluate(`(() => {
          const panel = document.querySelector('#deep-panel'), body = document.querySelector('.deep-body');
          return { expanded: document.querySelector('.deep').getAttribute('aria-expanded'), open: panel.open,
            focusInside: panel.contains(document.activeElement), deepOverflow: body.scrollWidth - body.clientWidth,
            pageOverflow: document.documentElement.scrollWidth - innerWidth, katexErrors: body.querySelectorAll('.katex-error').length,
            hasSemantics: ${JSON.stringify(expectedDeep)}.every((text) => body.textContent.includes(text)),
            wide: [...body.querySelectorAll('.katex-display, table, pre')].filter((el) => {
              const r = el.getBoundingClientRect(), b = body.getBoundingClientRect();
              return r.right > b.right + 1 || r.left < b.left - 1;
            }).map((el) => ({ tag: el.tagName, className: String(el.className), text: el.textContent.replace(/\s+/g, ' ').trim().slice(0, 120) })) };
        })()`);
        if (deep.expanded !== 'true' || !deep.open || !deep.focusInside || deep.deepOverflow || deep.pageOverflow || deep.katexErrors || !deep.hasSemantics || deep.wide.length) result.failures.push(`deep: ${JSON.stringify(deep)}`);
        const stage = await page.evaluate(STATE);
        if (stage.minFont < 10 || stage.outOfSvg.length || stage.overlaps.length) result.failures.push(`drawer stage: minFont=${stage.minFont}, out=${JSON.stringify(stage.outOfSvg)}, overlaps=${JSON.stringify(stage.overlaps)}`);
        for (let i = 0; i < 6; i++) {
          await page.press('Tab');
          if (!await page.evaluate(`document.querySelector('#deep-panel').contains(document.activeElement)`)) result.failures.push(`Tab ${i + 1} escaped`);
        }
        writeFileSync(`${outDir}/s${step}-${lang}-${width}-deep.png`, await page.screenshot());
        await page.press('Escape');
        await sleep(150);
        const focusReturned = await page.evaluate(`document.activeElement === document.querySelector('.deep')`);
        const closed = await page.evaluate(`!document.querySelector('#deep-panel').open`) && focusReturned;
        if (!closed) result.failures.push('Escape/focus return');
        result.states.push({ ...deep, minFont: stage.minFont, closed, focusReturned });
        results.push(result);
        await page.close();
      }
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
  minFont: Math.min(...results.filter((r) => r.kind === 'stage').flatMap((r) => r.states.map((s) => s.minFont))),
  negativeControlDetected,
  negativeRejoinControlDetected,
  negativeFeedbackControlDetected,
  negativeFailureControlDetected,
  failures: results.flatMap((r) => r.failures.map((f) => ({ kind: r.kind, step: r.step, combo: r.combo, entry: r.entry, failure: f }))).concat(!STEPS.includes(2) || negativeControlDetected ? [] : [{ kind: 'probe', failure: 'negative control was not detected' }]).concat(!STEPS.includes(5) || negativeRejoinControlDetected ? [] : [{ kind: 'probe', failure: 'rejoin negative control was not detected' }]).concat(!STEPS.includes(4) || negativeFeedbackControlDetected ? [] : [{ kind: 'probe', failure: 'feedback negative control was not detected' }]).concat(!STEPS.includes(6) || negativeFailureControlDetected ? [] : [{ kind: 'probe', failure: 'failure negative control was not detected' }]),
};
writeFileSync(`${outDir}/report.json`, JSON.stringify({ summary, results }, null, 2));
console.log(JSON.stringify(summary, null, 2));
process.exit(summary.failures.length ? 1 : 0);
