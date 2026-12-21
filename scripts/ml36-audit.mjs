import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { launch, sleep } from './lib/browser.mjs';

const BASE = process.env.BASE || 'http://localhost:4321/learning-sglang/ml-sys/ch/36-staleness-aware-rollout/';
const TAG = process.env.TAG || 'all';
const OUT_DIR = fileURLToPath(new URL('../.bot/out/ml36-audit/', import.meta.url));
mkdirSync(OUT_DIR, { recursive: true });
const OUT = `${OUT_DIR}ml36-audit-${TAG}.json`;
const browser = await launch({ port: 0 });
const failures = [];
const stageEntries = [];
const deepEntries = [];
const fail = (scope, message) => failures.push(`${scope}: ${message}`);
const urlFor = (step) => `${BASE}?step=${step}`;

async function waitFor(page, expression, timeout = 8000) {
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
    const s = getComputedStyle(el);
    return s.display !== 'none' && s.visibility !== 'hidden' && +s.opacity >= 0.05 && el.getBoundingClientRect().width > 0;
  };
  const sr = svg.getBoundingClientRect();
  const texts = [...svg.querySelectorAll('text')].filter(shown).map((el) => {
    const r = el.getBoundingClientRect();
    const ctm = el.getScreenCTM();
    const size = parseFloat(getComputedStyle(el).fontSize) * (ctm ? Math.hypot(ctm.b, ctm.d) : 1);
    return { text: el.textContent.trim(), x: r.x, y: r.y, left: r.left, right: r.right, top: r.top, bottom: r.bottom, size };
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
  const tasks = [...fig.querySelectorAll('[data-task-id]')].map((el) => {
    const r = el.getBoundingClientRect();
    return { id: el.dataset.taskId, lane: el.dataset.lane, state: el.dataset.taskState, x: r.x, y: r.y, bottom: r.bottom };
  });
  const laneIds = [...fig.querySelectorAll('[data-lane-label]')].map((el) => ({ lane: el.dataset.laneLabel, ids: el.dataset.laneIds }));
  const versionTrace = [...fig.querySelectorAll('[data-trace-row]')].map((el) => el.dataset.traceRow + ':' + el.dataset.traceGenerated + ':' + el.dataset.traceRollout + ':' + el.dataset.traceLag).join('|');
  const toneKeys = [...fig.querySelectorAll('[data-tone-key]')].map((el) => ({
    tone: el.dataset.toneKey,
    label: el.nextSibling?.textContent,
  }));
  const mapNodes = [...fig.querySelectorAll('[data-map-node]')].map((el) => el.dataset.mapNode);
  const phoneLanes = [...fig.querySelectorAll('[data-phone-lane]')].map((el) => ({ lane: el.dataset.phoneLane, text: el.textContent.trim() }));
  const vars = new Set();
  for (const el of svg.querySelectorAll('*')) for (const name of ['fill', 'stroke']) {
    const match = (el.getAttribute(name) || '').match(/var\\((--[^,)]+)/);
    if (match) vars.add(match[1]);
  }
  const undefinedVars = [...vars].filter((name) => !getComputedStyle(svg).getPropertyValue(name).trim());
  const controls = document.querySelector('.controls')?.getBoundingClientRect();
  const caption = document.querySelector('.caption')?.getBoundingClientRect();
  return {
    step: +fig.dataset.animationStep + 1,
    phase: +fig.dataset.animationPhase,
    finalPhase: +fig.dataset.animationFinalPhase,
    accepted: fig.dataset.accepted,
    running: fig.dataset.running,
    rejected: fig.dataset.rejected,
    enqueued: fig.dataset.enqueued,
    version: fig.dataset.version,
    capacity: fig.dataset.capacity,
    paused: fig.dataset.paused,
    resultCount: fig.dataset.resultCount,
    selectedOrder: fig.dataset.selectedOrder,
    requeuedOrder: fig.dataset.requeuedOrder,
    consumerOrder: fig.dataset.consumerOrder,
    versionTrace,
    versionTraceData: fig.dataset.versionTrace,
    counter: document.querySelector('.counter')?.textContent.replace(/\s+/g, ' ').trim(),
    aria: svg.getAttribute('aria-label'),
    visibleText: texts.map((r) => r.text).join(' | '),
    minFont: texts.length ? Math.min(...texts.map((r) => r.size)) : null,
    overflow, overlaps, undefinedVars, tasks, laneIds, toneKeys, mapNodes, phoneLanes,
    documentOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    controlsBottom: controls?.bottom,
    captionText: document.querySelector('.caption')?.textContent.replace(/\\s+/g, ' ').trim(),
    captionTop: caption?.top,
    captionBottom: caption?.bottom,
    svgHeight: sr.height,
    documentHeight: document.documentElement.scrollHeight,
    viewportHeight: innerHeight,
  };
})()`;

async function stageEntry(step, lang, width, height, entry) {
  const scope = `s${step}-${lang}-${width}-${entry}`;
  console.log('stage', scope);
  const page = await browser.tab({ width, height, mobile: width < 600, reducedMotion: entry === 'reduced' });
  try {
    const direct = entry === 'direct' || entry === 'reduced' || step === 1;
    const startStep = direct ? step : step - 1;
    const url = entry === 'initial' ? BASE : urlFor(startStep);
    await page.goto(url);
    await page.evaluate(`localStorage.setItem('lang','${lang}'); localStorage.setItem('deep','0')`);
    await page.goto(url);
    await waitFor(page, `document.querySelector('figure.viz')?.dataset.animationStep === '${startStep - 1}'`);
    if (!direct) {
      await sleep(300);
      await page.press('ArrowRight');
    }
    await waitFor(page, `document.querySelector('figure.viz')?.dataset.animationStep === '${step - 1}'`);
    const states = [];
    const seen = new Set();
    const started = Date.now();
    while (Date.now() - started < 18000) {
      let state = await page.evaluate(stateExpression);
      if (!state) throw new Error('missing figure');
      if (state.step !== step) throw new Error(`wrong step ${state.step}`);
      if (!seen.has(state.phase)) {
        await sleep(180);
        state = await page.evaluate(stateExpression);
        seen.add(state.phase);
        states.push(state);
        if (state.counter !== `0${step} / 07`) fail(scope, `counter ${state.counter}`);
        for (const item of state.overflow) fail(scope, `phase ${state.phase} SVG overflow ${JSON.stringify(item)}`);
        for (const item of state.overlaps) fail(scope, `phase ${state.phase} text overlap ${JSON.stringify(item)}`);
        for (const name of state.undefinedVars) fail(scope, `undefined colour ${name}`);
        if (state.documentOverflow > 1) fail(scope, `document overflow ${state.documentOverflow}`);
        if (width >= 600 && state.minFont < 10) fail(scope, `phase ${state.phase} desktop font ${state.minFont}`);
        if ((step === 1 || step === 5 || step === 6 || step === 7) && width < 600 && state.minFont < 10) fail(scope, `phase ${state.phase} phone font ${state.minFont}`);
        if (step === 1) {
          const expectedMap = 'producer,gate,runner,results,trainer,update';
          if (state.mapNodes.join(',') !== expectedMap) fail(scope, `phase ${state.phase} async map ${state.mapNodes.join(',')}`);
          const definitions = width < 600
            ? (lang === 'zh' ? ['B=批大小 4', 'C=并发上限 10', 'eta=版本差 2', '无闸门：A+R 增长', 'A accepted = 累计已接受的完成结果', 'R running = 已提交，未完成', 'E enqueued = 待提交输入，尚未运行'] : ['B=batch 4', 'C=concurrent cap 10', 'eta=version lag 2', 'no gate: A+R grows', 'A accepted = completed and kept, cumulative', 'R running = submitted, unfinished', 'E enqueued = pending input, not running'])
            : (lang === 'zh' ? ['没有闸门', 'A + R 会在权重更新前不断增长', 'A accepted = 累计已接受的完成结果', 'R running = 已提交，未完成', 'E enqueued = 待提交输入，尚未运行'] : ['WITHOUT THE GATE', 'A + R CAN KEEP GROWING BEFORE A WEIGHT UPDATE', 'A accepted = completed and kept, cumulative', 'R running = submitted, unfinished', 'E enqueued = pending input, not running yet']);
          for (const text of definitions) if (!state.visibleText.includes(text)) fail(scope, `phase ${state.phase} missing definition ${text}`);
          if (state.controlsBottom > height + 1) fail(scope, `phase ${state.phase} controls below first screen ${state.controlsBottom} > ${height}`);
          if (state.captionTop >= state.controlsBottom) fail(scope, `phase ${state.phase} caption/control order`);
          if (state.phase === state.finalPhase) {
            if (state.accepted !== '5' || state.running !== '3' || state.enqueued !== '0' || state.rejected !== '0' || state.capacity !== '4') fail(scope, 'wrong Step 1 final ledger');
            const finalText = width < 600 ? (lang === 'zh' ? ['已准入 8/12 · 剩 4', 'accepted: t1,t2,t3,t4,t5', 'running: t6,t7,t8', '新请求: t9'] : ['8/12 admitted · 4 left', 'accepted: t1,t2,t3,t4,t5', 'running: t6,t7,t8', 'incoming: t9']) : (lang === 'zh' ? ['concurrent left', 'version left', 'accepted · 累计', 'running · 仍在生成', '新请求 · 尚未入队'] : ['concurrent left = C − R = 7', 'version left', 'capacity = min(7, 4) = 4', 'accepted · cumulative', 'running · still generating', 'incoming · not enqueued']);
            for (const text of finalText) if (!state.visibleText.includes(text)) fail(scope, `missing Step 1 final chain ${text}`);
            if (width < 600 && state.phoneLanes.length !== 3) fail(scope, `phone lane count ${state.phoneLanes.length}`);
          }
        }
        if (width < 600 && step >= 2) {
          if (state.controlsBottom > height + 1) fail(scope, `phase ${state.phase} controls below first screen ${state.controlsBottom} > ${height}`);
          if (state.captionTop >= state.controlsBottom) fail(scope, `phase ${state.phase} caption/control order`);
          if (state.captionTop > height + 1) fail(scope, `phase ${state.phase} caption below first screen ${state.captionTop} > ${height}`);
          for (const task of state.tasks) if (task.bottom > height + 1) fail(scope, `phase ${state.phase} ${task.id} card below first screen ${task.bottom} > ${height}`);
        }
        if (step === 2 && state.phase === 2) {
          if (!state.visibleText.includes('max_queue_size ≠ C')) fail(scope, 'missing constructed queue-limit distinction');
          const branch = width < 600 ? (lang === 'zh' ? '构造队列已满' : 'Constructed queue full') : (lang === 'zh' ? '构造的输入队列已满' : 'constructed input queue is full');
          if (!state.visibleText.includes(branch)) fail(scope, `missing constructed queue branch ${branch}`);
        }
        if (step === 2 && state.phase === state.finalPhase) {
          const submitted = state.tasks.find((task) => task.id === 't12');
          if (state.accepted !== '5' || state.running !== '7' || submitted?.lane !== 'running') fail(scope, 't12 did not finish Step 2 running with A=5,R=7');
          const expected = lang === 'zh' ? 't12 仍在 running，尚未 accepted · A 仍为 5' : 't12 is running, not accepted · A stays 5';
          if (!state.visibleText.includes(expected)) fail(scope, `missing t12 submission identity ${expected}`);
        }
        if (step === 3) {
          const expectedLanes = [
            { running: 't6,t7,t8,t9,t10,t11,t12' },
            { running: 't6,t7,t8,t9,t10,t11', rejected: 't12' },
            { running: 't6,t7,t8,t9,t10,t11', pending: 't13', rejected: 't12' },
            { running: 't6,t7,t8,t9,t10,t11,t13', rejected: 't12' },
            { accepted: 't6', running: 't7,t8,t9,t10,t11,t13', rejected: 't12' },
            { accepted: 't7,t6', running: 't8,t9,t10,t11,t13', rejected: 't12' },
            { accepted: 't8,t7,t6', running: 't9,t10,t11,t13', rejected: 't12' },
            { accepted: 't9,t8,t7,t6', running: 't10,t11,t13', rejected: 't12' },
            { accepted: 't10,t9,t8,t7,t6', running: 't11,t13', rejected: 't12' },
          ][state.phase];
          if (state.laneIds.length !== Object.keys(expectedLanes).length) fail(scope, `phase ${state.phase} lane count ${state.laneIds.length}`);
          for (const [laneName, ids] of Object.entries(expectedLanes)) {
            const actual = state.laneIds.find((lane) => lane.lane === laneName)?.ids;
            if (actual !== ids) fail(scope, `phase ${state.phase} ${laneName} ids ${actual} != ${ids}`);
          }
          if (state.phase === 1) {
            const gloss = width < 600
              ? (lang === 'zh' ? 'None = 没有可用于训练的结果' : 'None = no usable training result')
              : (lang === 'zh' ? 'None = 没有返回可用于训练的结果' : 'None = no usable training result was returned');
            if (!state.visibleText.includes(gloss)) fail(scope, `missing None gloss ${gloss}`);
          }
          if (state.phase === state.finalPhase) {
            const rejected = state.tasks.find((task) => task.id === 't12');
            const refill = state.tasks.find((task) => task.id === 't13');
            const accepted = state.tasks.find((task) => task.id === 't10');
            if (state.accepted !== '10' || state.running !== '2' || state.rejected !== '1') fail(scope, 'wrong Step 3 final counters');
            if (rejected?.lane !== 'rejected' || rejected?.state !== 'red') fail(scope, 't12 rejected None is not visible in the final state');
            if (refill?.lane !== 'running') fail(scope, 't13 refill is not visible in the final state');
            if (accepted?.lane !== 'accepted') fail(scope, 't10 acceptance is not visible in the final state');
            const expected = width < 600
              ? (lang === 'zh' ? 't12 提交 ✓ → 拒绝 None → t13 补入' : 't12 submit ✓ → rejected None → t13')
              : (lang === 'zh' ? 't12 提交成功 → 拒绝并返回 None → t13 补入' : 't12 submitted → rejected None → t13 refilled the slot');
            if (!state.visibleText.includes(expected)) fail(scope, `missing t12 to t13 causal chain ${expected}`);
            const finalGloss = lang === 'zh' ? 'None = 无可用训练结果 · t12' : 'None = no usable training result · t12';
            if (!state.visibleText.includes(finalGloss)) fail(scope, `missing final None gloss ${finalGloss}`);
          }
        }
        if (step === 4) {
          const expectedLanes = [
            { results: 't3,t1,t5,t2,t4,t12,t6,t7,t8,t9,t10' },
            { sorted: 't1,t2,t3,t4,t5,t6,t7,t8,t9,t10,t12' },
            { selected: 't1,t2,t3,t4', requeued: 't5,t6,t7,t8,t9,t10,t12' },
            { selected: 't3,t1,t4,t2', requeued: 't5,t6,t7,t8,t9,t10,t12' },
            { consumer: 't3,t1,t4,t2', requeued: 't5,t6,t7,t8,t9,t10,t12' },
          ][state.phase];
          if (state.laneIds.length !== Object.keys(expectedLanes).length) fail(scope, `phase ${state.phase} lane count ${state.laneIds.length}`);
          for (const [laneName, ids] of Object.entries(expectedLanes)) {
            const actual = state.laneIds.find((lane) => lane.lane === laneName)?.ids;
            if (actual !== ids) fail(scope, `phase ${state.phase} ${laneName} ids ${actual} != ${ids}`);
          }
          if (state.accepted !== '10') fail(scope, `phase ${state.phase} accepted changed to ${state.accepted}`);
          if (state.phase === 0 && (state.resultCount !== '11' || state.accepted !== '10')) fail(scope, 'Step 4 must start with 11 results and A=10');
          if (state.phase === state.finalPhase) {
            if (state.resultCount !== '7' || state.accepted !== '10' || state.consumerOrder !== 't3,t1,t4,t2') fail(scope, 'wrong Step 4 final result or accepted count');
            if (state.requeuedOrder !== 't5,t6,t7,t8,t9,t10,t12') fail(scope, `wrong requeued order ${state.requeuedOrder}`);
            const required = width < 600 ? (lang === 'zh' ? [
              '11 = 10 份 accepted + t12 None · 剩 7 份 · A = 10',
              '最老优先选结果 · 只打乱选中项',
              'direct wait 构造例 · trainer 取 1 份并跳过 None',
            ] : [
              '11 = 10 accepted + t12 None · 7 left · A = 10',
              'Oldest first selects · shuffle selected only',
              'Direct wait demo · trainer waits 1, skips None',
            ]) : (lang === 'zh' ? [
              '11 份结果 = 10 份 accepted + t12 None · 选 4 份 → 剩 7 份 · A = 10',
              '最老优先决定选谁 · 只打乱选中项的顺序',
              '构造 direct wait · trainer 通常每次取 1 份并跳过 None',
            ] : [
              '11 results = 10 accepted + t12 None · select 4 → 7 pending · A = 10',
              'Oldest first chooses members · shuffle changes only their order',
              'Constructed direct wait · trainer normally waits one at a time and skips None',
            ]);
            for (const text of required) if (!state.visibleText.includes(text)) fail(scope, `missing Step 4 final account ${text}`);
          }
        }
        if (step === 5) {
          const expected = [
            ['0', '10', '2', '0', '7', 'false'],
            ['0', '10', '2', '0', '7', 'false'],
            ['0', '10', '2', '0', '7', 'true'],
            ['0', '10', '2', '0', '7', 'true'],
            ['0', '11', '1', '0', '7', 'true'],
            ['0', '12', '0', '0', '7', 'true'],
            ['1', '12', '0', '4', '7', 'true'],
            ['1', '12', '0', '4', '7', 'false'],
            ['1', '12', '0', '4', '9', 'false'],
          ][state.phase];
          const actual = [state.version, state.accepted, state.running, state.capacity, state.resultCount, state.paused];
          if (actual.join(',') !== expected.join(',')) fail(scope, `phase ${state.phase} conflated timeline ${actual.join(',')} != ${expected.join(',')}`);
          const phaseText = width < 600 ? (lang === 'zh' ? [
            null, null, null,
            ['actor.update_weights', '仍为 v0'],
            ['t11', '完成待取出'],
            ['t13', '仍为 0'],
            ['set_version(1)', '仍暂停'],
            ['resume', '仍有 7 份'],
            ['resume', '7+2=9'],
          ][state.phase] : [
            null, null, null,
            ['actor.update_weights', 'still v0'],
            ['t11', 'done-awaiting-drain'],
            ['t13', 'zero capacity'],
            ['set_version(1)', 'paused'],
            ['resume', 'still 7 pending'],
            ['resume', '7+2=9'],
          ][state.phase]) : (lang === 'zh' ? [
            null, null, null,
            ['actor.update_weights', '仍为 v0'],
            ['t11', '完成待取出'],
            ['t13', '仍为 0'],
            ['set_version(1)', '仍暂停'],
            ['resume', '尚未取出'],
            ['resume', '7＋2＝9'],
          ][state.phase] : [
            null, null, null,
            ['actor.update_weights', 'still v0'],
            ['t11', 'done-awaiting-drain'],
            ['t13', 'zero capacity'],
            ['set_version(1)', 'paused'],
            ['resume', 'not drained yet'],
            ['resume', '7 + 2 = 9'],
          ][state.phase]);
          for (const text of phaseText ?? []) if (!state.visibleText.includes(text)) fail(scope, `phase ${state.phase} missing event ${text}`);
          if (state.phase === state.finalPhase) {
            const expectedLanes = { consumer: 't3,t1,t4,t2', version: 'v1', results: 't5,t6,t7,t8,t9,t10,t12,t11,t13' };
            for (const [laneName, ids] of Object.entries(expectedLanes)) {
              const actualIds = state.laneIds.find((lane) => lane.lane === laneName)?.ids;
              if (actualIds !== ids) fail(scope, `final ${laneName} ids ${actualIds} != ${ids}`);
            }
            if (state.consumerOrder !== 't3,t1,t4,t2') fail(scope, `final consumed identity ${state.consumerOrder}`);
            const finalText = width < 600 ? (lang === 'zh'
              ? ['direct wait：11→7', 'update：仍为 v0', 'set v1：12→16']
              : ['direct wait: 11→7', 'update: still v0', 'set v1: 12→16']) : (lang === 'zh'
              ? ['第一次 direct wait：11→7 份待取', 'update_weights 仍为 v0', 'set_version(1)：12→16']
              : ['First direct wait: 11 → 7 pending', 'update_weights kept v0', 'set_version(1): 12 → 16']);
            for (const text of finalText) if (!state.visibleText.includes(text)) fail(scope, `missing final timing chain ${text}`);
          }
        }
        if (step === 6) {
          const expectedCaption = lang === 'zh' ? '提交占满额度' : 'Submissions fill the allowance';
          if (!state.captionText.includes(expectedCaption)) fail(scope, `Step 6 caption misattributes capacity ${state.captionText}`);
          if (state.phase === 0) {
            const ids = state.laneIds.find((lane) => lane.lane === 'results')?.ids;
            const expectedIds = 't5,t6,t7,t8,t9,t10,t12,t11,t13';
            if (ids !== expectedIds) fail(scope, `Step 5→6 pending order ${ids} != ${expectedIds}`);
          }
        }
        if (step === 7) {
          const pending = `t9:0:${state.version}:${state.version}`;
          const expectedTrace = state.phase >= 5 ? `t1–t4:0:0:0|t5–t8:0:1:1|${pending}` : `t1–t4:0:0:0|${pending}`;
          if (state.versionTrace !== expectedTrace) fail(scope, `phase ${state.phase} version trace ${state.versionTrace} != ${expectedTrace}`);
          if (state.versionTraceData !== expectedTrace) fail(scope, `phase ${state.phase} figure trace ${state.versionTraceData} != ${expectedTrace}`);
        }
        if (step === 5 || step === 6 || step === 7) {
          const taskTones = [...new Set(state.tasks.map((task) => task.state))].sort().join(',');
          const keyTones = [...new Set(state.toneKeys.map((key) => key.tone))].sort().join(',');
          if (taskTones !== keyTones) fail(scope, `phase ${state.phase} tone key mismatch ${taskTones} != ${keyTones}`);
        }
      }
      if (state.phase === state.finalPhase) break;
      await sleep(90);
    }
    const first = states[0], last = states.at(-1);
    if (!first || !last || last.phase !== last.finalPhase) fail(scope, 'did not reach final phase');
    const expectedStateCount = entry === 'reduced' ? 1 : (last?.finalPhase ?? 0) + 1;
    if (seen.size !== expectedStateCount) fail(scope, `phase coverage ${seen.size}/${expectedStateCount}`);
    const signature = (s) => JSON.stringify([s.accepted, s.running, s.rejected, s.enqueued, s.version, s.capacity, s.resultCount, s.selectedOrder, s.consumerOrder, s.versionTrace, s.tasks]);
    if (entry !== 'reduced' && first && last && signature(first) === signature(last)) fail(scope, 'static mechanism');
    if (step === 7 && last) {
      if (last.version !== '2' || last.accepted !== '16' || last.running !== '0' || last.capacity !== '4' || last.resultCount !== '9') fail(scope, 'wrong final ledger');
      if (last.consumerOrder !== 't7,t5,t8,t6') fail(scope, `wrong consumer order ${last.consumerOrder}`);
      const finalTexts = width < 600
        ? ['trainer', 'version', 'pending', 'CONSTRUCTED TRACE', 't1–t4', 't5–t8', 'rollout v2', 'lag 2', 't12=None']
        : ['trainer input', 'version 2', 'pending results', 'A = cumulative accepted', 'v0: 12', 't12 = rejected None', 'CONSTRUCTED TRACE', 't1–t4', 't5–t8', 'rollout v2', 'lag 2'];
      const zhText = {
        trainer: 'trainer', version: 'version', pending: '待取', 't12=None': 't12=None',
        'trainer input': 'trainer 输入', 'version 2': 'version 2', 'pending results': '待取结果',
        'A = cumulative accepted': 'A 是累计 accepted', 'v0: 12': 'v0：12', 't12 = rejected None': 't12 是被拒绝的 None',
        'CONSTRUCTED TRACE': '构造 trace', 't1–t4': 't1–t4', 't5–t8': 't5–t8', 'rollout v2': 'rollout v2', 'lag 2': 'lag 2',
      };
      for (const text of finalTexts) {
        const expected = lang === 'zh' ? zhText[text] : text;
        if (!last.visibleText.includes(expected)) fail(scope, `missing final chain text ${expected}`);
      }
      const handoff = lang === 'zh' ? ['第 37 章第 1 步', 't9', 'token x', 'v0', 'v2', 'loss'] : ['Ch. 37 Step 1', 't9', 'token x', 'v0', 'v2', 'loss'];
      for (const text of handoff) if (!last.visibleText.includes(text)) fail(scope, `missing t9 token handoff ${text}`);
      for (const text of ['t9=x', 't9=token x']) if (last.visibleText.includes(text)) fail(scope, `task/token equality returned ${text}`);
    }
    stageEntries.push({ scope, step, lang, width, entry, changed: !!(first && last && signature(first) !== signature(last)), states });
  } catch (error) {
    fail(scope, error.stack || error.message);
  } finally {
    await page.close();
  }
}

async function deepEntry(step, lang, width, height) {
  const scope = `deep-s${step}-${lang}-${width}`;
  console.log('deep', scope);
  const page = await browser.tab({ width, height, mobile: width < 600 });
  try {
    await page.goto(urlFor(step));
    await page.evaluate(`localStorage.setItem('lang','${lang}'); localStorage.setItem('deep','0')`);
    await page.goto(urlFor(step));
    await waitFor(page, `document.querySelector('figure.viz')?.dataset.animationStep === '${step - 1}'`);
    await sleep(800);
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
      const tableOverflow = [...body.querySelectorAll('table')].map((el) => {
        const r = el.getBoundingClientRect();
        return Math.max(br.left - r.left, r.right - br.right, 0);
      });
      return {
        expanded: document.querySelector('button.deep')?.getAttribute('aria-expanded'),
        open: panel.open,
        focusInside: panel.contains(document.activeElement),
        bodyOverflow: body.scrollWidth - body.clientWidth,
        documentOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        formulaOverflow, tableOverflow,
        rawMath: /\\$\\$|\\\\\\[|\\\\\\]/.test(body.textContent),
        katexErrors: body.querySelectorAll('.katex-error').length,
        minStageFont: Math.min(...figures),
        heading: body.querySelector('h2')?.textContent,
        text: body.textContent.replace(/\\s+/g, ' ').trim(),
      };
    })()`);
    if (record.expanded !== 'true' || !record.open || !record.focusInside) fail(scope, 'drawer did not open with focus');
    if (record.bodyOverflow > 1 || record.documentOverflow > 1) fail(scope, `overflow body=${record.bodyOverflow} document=${record.documentOverflow}`);
    if (record.formulaOverflow.some((n) => n > 1)) fail(scope, `KaTeX overflow ${record.formulaOverflow}`);
    if (record.tableOverflow.some((n) => n > 1)) fail(scope, `table overflow ${record.tableOverflow}`);
    if (record.rawMath || record.katexErrors) fail(scope, 'raw math or KaTeX error');
    if (width >= 600 && record.minStageFont < 10) fail(scope, `drawer-open stage font ${record.minStageFont}`);
    if (!record.heading?.includes(`${step}`)) fail(scope, `wrong heading ${record.heading}`);
    if (step === 4) {
      if (!record.text.includes('actor.prepare_batch')) fail(scope, 'missing actor.prepare_batch call path');
      if (record.text.includes('PPOTrainer.prepare_batch')) fail(scope, 'nonexistent PPOTrainer.prepare_batch call path');
    }
    if (step === 5) {
      const required = lang === 'zh' ? ['第一次 direct wait', 'set_version(1)', 'resume', '7＋2＝9'] : ['first direct wait', 'set_version(1)', 'resume', '7+2=9'];
      for (const text of required) if (!record.text.includes(text)) fail(scope, `missing deep timing chain ${text}`);
    }
    if (step === 6) {
      const required = lang === 'zh' ? ['提交占满额度'] : ['submissions fill the allowance'];
      for (const text of required) if (!record.text.includes(text)) fail(scope, `missing deep submission account ${text}`);
    }
    if (step === 7) {
      const required = ['active_submit_and_wait', 'version 2', 't1–t4', 't5–t8', 't9', 'lag'];
      for (const text of required) if (!record.text.includes(text)) fail(scope, `missing deep content ${text}`);
      const scopeText = lang === 'zh' ? '不证明一般 staleness' : 'not a general proof about staleness';
      if (!record.text.includes(scopeText)) fail(scope, `missing constructed-trace boundary ${scopeText}`);
      const handoff = lang === 'zh' ? ['第 37 章第 1 步', 't9', 'token x'] : ['Ch. 37 Step 1', 't9', 'token x'];
      for (const text of handoff) if (!record.text.includes(text)) fail(scope, `missing deep t9 token handoff ${text}`);
    }
    await page.press('Escape');
    await waitFor(page, `document.querySelector('#deep-panel')?.open === false`);
    await waitFor(page, `document.activeElement?.classList.contains('deep')`);
    const focusReturned = await page.evaluate(`document.activeElement?.classList.contains('deep')`);
    if (!focusReturned) fail(scope, 'focus did not return');
    deepEntries.push({ scope, step, lang, width, ...record, focusReturned });
  } catch (error) {
    fail(scope, error.message);
  } finally {
    await page.close();
  }
}

const stageConfigs = TAG === 'ml214-debug' ? [['en', 1440, 900]]
  : TAG === 'stage-en' ? [['en', 1440, 900]]
  : TAG === 'stage-zh' ? [['zh', 1440, 900]]
  : TAG === 'stage-phone' ? [['zh', 390, 844]]
  : TAG === 'ml211' || TAG.startsWith('ml212') || TAG.startsWith('ml214') || TAG.startsWith('ml215') ? [['en', 1440, 900], ['zh', 1440, 900], ['en', 360, 780], ['zh', 360, 780], ['en', 390, 844], ['zh', 390, 844], ['en', 430, 932], ['zh', 430, 932]]
  : TAG === 'deep' ? []
  : [['en', 1440, 900], ['zh', 1440, 900], ['zh', 390, 844]];
const stepNumbers = TAG === 'ml211' ? [1, 2] : TAG === 'ml212-s2' ? [2] : TAG === 'ml212-s3' ? [3] : TAG === 'ml212-s4' ? [4] : TAG === 'ml212' ? [2, 3, 4] : TAG === 'ml214-final' ? [5, 6] : TAG.startsWith('ml214') ? [5] : TAG === 'ml215-final' ? [6, 7] : TAG.startsWith('ml215') || TAG.startsWith('ml252') ? [7] : [1, 2, 3, 4, 5, 6, 7];
for (const [lang, width, height] of stageConfigs) {
  for (const step of stepNumbers) {
    const entries = [
      stageEntry(step, lang, width, height, 'direct'),
      stageEntry(step, lang, width, height, step === 1 ? 'initial' : 'previous'),
    ];
    if ((TAG === 'ml211' && step === 1) || TAG.startsWith('ml212') || TAG.startsWith('ml214') || TAG.startsWith('ml215') || TAG.startsWith('ml252')) entries.push(stageEntry(step, lang, width, height, 'reduced'));
    await Promise.all(entries);
  }
}
if (TAG === 'all' || TAG === 'deep' || TAG === 'ml214-final' || TAG === 'ml215-final' || TAG === 'ml252-final') for (const step of TAG === 'ml214-final' ? [5, 6] : TAG === 'ml215-final' ? [6, 7] : TAG === 'ml252-final' ? [7] : [1, 2, 3, 4, 5, 6, 7]) {
  for (const lang of ['en', 'zh']) for (const [width, height] of [[1440, 900], [360, 780], [390, 844], [430, 932]]) {
    await deepEntry(step, lang, width, height);
  }
}
browser.close();
const report = {
  stageEntryCount: stageEntries.length,
  stageStateCount: stageEntries.reduce((n, entry) => n + entry.states.length, 0),
  mechanismAnimationSteps: new Set(stageEntries.filter((entry) => entry.changed).map((entry) => entry.step)).size,
  deepEntryCount: deepEntries.length,
  failures,
  stageEntries,
  deepEntries: deepEntries.map(({ text, ...entry }) => entry),
};
writeFileSync(OUT, JSON.stringify(report, null, 2));
console.log(JSON.stringify({ out: OUT, stageEntryCount: report.stageEntryCount, stageStateCount: report.stageStateCount, mechanismAnimationSteps: report.mechanismAnimationSteps, deepEntryCount: report.deepEntryCount, failures }, null, 2));
if (failures.length) process.exitCode = 1;
