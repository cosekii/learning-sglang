import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { launch, sleep } from './lib/browser.mjs';

const BASE = process.env.BASE || 'http://localhost:4321/learning-sglang/ml-sys/ch/40-benchmark-report/';
const TAG = process.env.TAG || 'all';
const ONLY_STEP = Number(process.env.STEP || 0);
const OUT_DIR = fileURLToPath(new URL('../.bot/out/ml40-audit/', import.meta.url));
mkdirSync(OUT_DIR, { recursive: true });
const browser = await launch({ port: 0 });
const failures = [];
const stageEntries = [];
const deepEntries = [];
const fail = (scope, message) => failures.push(`${scope}: ${message}`);
const urlFor = (step) => `${BASE}?step=${step}`;

async function waitFor(page, expression, timeout = 15000) {
  const start = Date.now();
  while (Date.now() - start < timeout) {
    if (await page.evaluate(expression)) return;
    await sleep(80);
  }
  throw new Error(`Timed out: ${expression}`);
}

const stateExpression = `(() => { try {
  const fig = document.querySelector('figure.viz');
  const svg = fig?.querySelector('svg');
  if (!fig || !svg) return null;
  const shown = (el) => {
    for (let node = el; node && node !== svg; node = node.parentElement) {
      const s = getComputedStyle(node);
      if (s.display === 'none' || s.visibility === 'hidden' || +s.opacity < 0.05) return false;
    }
    const s = getComputedStyle(svg);
    return s.display !== 'none' && s.visibility !== 'hidden' && +s.opacity >= 0.05;
  };
  const sr = svg.getBoundingClientRect();
  const texts = [...svg.querySelectorAll('text')].filter(shown).map((el) => {
    const r = el.getBoundingClientRect();
    const ctm = el.getScreenCTM();
    const size = parseFloat(getComputedStyle(el).fontSize) * (ctm ? Math.hypot(ctm.b, ctm.d) : 1);
    return { text: el.textContent.trim(), left: r.left, right: r.right, top: r.top, bottom: r.bottom, size };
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
  const noteCollisions = [];
  const noteShapes = [...svg.querySelectorAll('rect, path, line, circle, polygon, polyline, ellipse')].filter(shown).map((el) => el.getBoundingClientRect());
  for (const el of [...svg.querySelectorAll('text.note')].filter(shown)) {
    const a = el.getBoundingClientRect();
    for (const b of noteShapes) {
      const x = Math.min(a.right, b.right) - Math.max(a.left, b.left);
      const y = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
      if (x > 1 && y > 1) noteCollisions.push({ text: el.textContent.trim(), x, y });
    }
  }
  const mechanism = [...fig.querySelectorAll('[data-warmup], [data-fixture-row], [data-report-account], [data-counterfactual], [data-clock], [data-response-record], [data-event-row], [data-report-duration], [data-calculation], [data-itl-sample], [data-tpot-sample], [data-mean-comparison], [data-rate], [data-throughput-account], [data-throughput-rate], [data-report-handoff]')].map((el) => ({
    kind: [...el.attributes].find((a) => a.name.startsWith('data-') && a.name !== 'data-state')?.name,
    state: el.getAttribute('data-state'),
    populated: el.getAttribute('data-populated'),
    value: el.getAttribute('data-value'),
    numerator: el.getAttribute('data-numerator'),
    scale: el.getAttribute('data-scale'),
    trackWidth: el.getAttribute('data-track-width'),
    barWidth: el.getAttribute('data-bar-width'),
    visible: el.getAttribute('data-visible'),
    event: el.getAttribute('data-event-row'),
    comparison: el.getAttribute('data-mean-comparison'),
    text: el.textContent.replace(/\\s+/g, ' ').trim(),
  }));
  const vars = new Set();
  for (const el of svg.querySelectorAll('*')) for (const name of ['fill', 'stroke']) {
    const match = (el.getAttribute(name) || '').match(/var\\((--[^,)]+)/);
    if (match) vars.add(match[1]);
  }
  const undefinedVars = [...vars].filter((name) => !getComputedStyle(svg).getPropertyValue(name).trim());
  const controls = document.querySelector('.controls')?.getBoundingClientRect();
  const captionEl = document.querySelector('.caption');
  const caption = captionEl?.getBoundingClientRect();
  return {
    step: +fig.dataset.animationStep + 1,
    phase: +fig.dataset.animationPhase,
    finalPhase: +fig.dataset.animationFinalPhase,
    counter: document.querySelector('.counter')?.textContent.replace(/\\s+/g, ' ').trim(),
    aria: svg.getAttribute('aria-label'),
    captionText: captionEl?.textContent.replace(/\\s+/g, ' ').trim(),
    captionOverflow: captionEl ? captionEl.scrollHeight - captionEl.clientHeight : null,
    visibleText: texts.map((r) => r.text).join(' | '),
    minFont: texts.length ? Math.min(...texts.map((r) => r.size)) : null,
    overflow, overlaps, noteCollisions, undefinedVars, mechanism,
    documentOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    controlsBottom: controls?.bottom,
    captionBottom: caption?.bottom,
    svgHeight: sr.height,
    documentHeight: document.documentElement.scrollHeight,
    viewportHeight: innerHeight,
  };
} catch (error) { return { debugError: String(error.stack) }; } })()`;
new Function(stateExpression);

async function stageEntry(step, lang, width, height, entry, reduced = false) {
  const scope = `s${step}-${lang}-${width}-${entry}${reduced ? '-reduced' : ''}`;
  const page = await browser.tab({ width, height, mobile: width < 600, reducedMotion: reduced });
  const states = [];
  try {
    const direct = entry === 'direct' || step === 1;
    const startStep = direct ? step : step - 1;
    const url = entry === 'initial' ? BASE : urlFor(startStep);
    await page.goto(url);
    await page.evaluate(`localStorage.setItem('lang','${lang}'); localStorage.setItem('deep','0')`);
    await page.goto(url);
    await waitFor(page, `document.querySelector('figure.viz')?.dataset.animationStep === '${startStep - 1}'`);
    if (!direct) {
      await sleep(250);
      await page.press('ArrowRight');
    }
    await waitFor(page, `document.querySelector('figure.viz')?.dataset.animationStep === '${step - 1}'`);
    const seen = new Set();
    const started = Date.now();
    while (Date.now() - started < 20000) {
      let state = await page.evaluate(stateExpression);
      if (!state) throw new Error('missing figure');
      if (state.debugError) throw new Error(state.debugError);
      if (state.step !== step) throw new Error(`wrong step ${state.step}`);
      if (!seen.has(state.phase)) {
        await sleep(180);
        state = await page.evaluate(stateExpression);
        seen.add(state.phase);
        states.push(state);
        const expectedCounter = `${String(step).padStart(2, '0')} / ${String(totalSteps).padStart(2, '0')}`;
        if (state.counter !== expectedCounter) fail(scope, `counter ${state.counter}, expected ${expectedCounter}`);
        if (state.aria !== state.captionText) fail(scope, `ARIA/caption mismatch phase ${state.phase}`);
        for (const item of state.overflow) fail(scope, `phase ${state.phase} SVG overflow ${JSON.stringify(item)}`);
        for (const item of state.overlaps) fail(scope, `phase ${state.phase} text overlap ${JSON.stringify(item)}`);
        for (const item of state.noteCollisions) fail(scope, `phase ${state.phase} note/shape collision ${JSON.stringify(item)}`);
        for (const name of state.undefinedVars) fail(scope, `undefined colour ${name}`);
        if (state.documentOverflow > 1 || state.captionOverflow > 1) fail(scope, `page=${state.documentOverflow} caption=${state.captionOverflow}`);
        if (state.minFont < 10) fail(scope, `phase ${state.phase} font ${state.minFont}`);
        if (width < 600 && state.controlsBottom > height + 1) fail(scope, `controls below viewport ${state.controlsBottom}>${height}`);
        if (step === 1 && state.phase === 0) {
          if (lang === 'en' && (!state.captionText.includes('same A–D responses') || !state.captionText.includes('different reports'))) fail(scope, 'opening does not motivate different reports from the same responses');
          if (lang === 'zh' && (!state.captionText.includes('同一批 A–D 响应') || !state.captionText.includes('不同报告'))) fail(scope, '中文开场没有说明同一批响应能得到不同报告');
          const choiceMap = lang === 'en' ? 'warmup · clock · averaging' : 'warmup · 计时 · 平均';
          if (!state.visibleText.includes(choiceMap)) fail(scope, `opening report-choice map missing: ${choiceMap}`);
          const warmupDefinition = lang === 'en' ? 'warmup = one practice request before measurement' : 'warmup = 正式测量前的 1 个练习请求';
          if (!state.visibleText.includes(warmupDefinition)) fail(scope, `opening warmup definition missing: ${warmupDefinition}`);
          if (width < 600) {
            const persistentDefinition = lang === 'en' ? '1 PRACTICE REQUEST · THEN MEASURE' : '正式测量前的 1 个练习请求';
            if (!state.visibleText.includes(persistentDefinition)) fail(scope, `persistent phone warmup definition missing: ${persistentDefinition}`);
          }
          if (state.mechanism.some((m) => m.kind === 'data-warmup' && m.state === 'excluded')) fail(scope, 'negative control: warmup excluded too early');
          if (state.mechanism.some((m) => m.kind === 'data-report-account' && m.populated === 'true')) fail(scope, 'negative control: report populated too early');
          if (state.mechanism.some((m) => m.kind === 'data-counterfactual')) fail(scope, 'negative control: counterfactual visible too early');
          if (state.mechanism.filter((m) => m.kind === 'data-fixture-row').length !== 4) fail(scope, 'complete fixture is not visible before summaries');
          for (const summary of ['Σ returned', '88 returned', 'Same 24', '24 output', '≠']) {
            if (state.visibleText.includes(summary) || state.captionText.includes(summary)) fail(scope, `summary or false inequality visible too early: ${summary}`);
          }
          if (state.visibleText.includes('0 measured') || state.visibleText.includes('0 responses') || state.visibleText.includes('0 个')) fail(scope, 'zero-response placeholder contradicts the four completed fixture rows');
        }
        if (step === 2) {
          const mechanism = (kind, value) => state.mechanism.find((m) => m.kind === kind && (!value || Object.values(m).includes(value)));
          const clock = state.mechanism.find((m) => m.kind === 'data-clock');
          const gather = state.mechanism.find((m) => m.kind === 'data-response-record');
          const serverInfo = state.mechanism.find((m) => m.event === 'server-info');
          if (state.phase === 0 && (clock?.state !== 'running' || gather?.state !== 'waiting')) fail(scope, 'negative control: clock or gather advanced too early');
          if (state.phase === 1 && gather?.state !== 'complete') fail(scope, 'gather did not complete at 1,840 ms');
          if (state.phase === 2 && serverInfo?.state !== 'waiting') fail(scope, 'server info completed before the final phase');
          if (state.phase >= 3 && (clock?.state !== 'stopped' || serverInfo?.state !== 'complete' || !mechanism('data-report-duration', 'stopped'))) fail(scope, 'report clock did not stop after server info');
          const comparison = state.mechanism.find((m) => m.kind === 'data-counterfactual' && m.text.includes('1.840'));
          if (state.phase < 4 && comparison) fail(scope, 'negative control: gather-stop comparison appeared before the official duration');
          if (state.phase === 4 && !comparison) fail(scope, 'gather-stop comparison missing from the final phase');
        }
        if (step === 3) {
          if (lang === 'en' && !state.captionText.includes('then B, C and D')) fail(scope, 'caption does not lead from A into B–D');
          if (lang === 'zh' && !state.captionText.includes('依次看 A、B、C、D')) fail(scope, '中文 caption 没有按 A、B、C、D 顺序承接');
          const samples = state.mechanism.filter((m) => m.kind === 'data-itl-sample');
          const done = state.mechanism.find((m) => m.kind === 'data-response-record' && m.state !== 'waiting');
          const mean = state.mechanism.find((m) => m.kind === 'data-rate');
          if (state.phase === 0 && samples.some((m) => m.state === 'visible')) fail(scope, 'negative control: ITL samples visible before a later text event');
          for (let i = 0; i < 3; i++) {
            const sample = samples.find((m) => m.text.includes(`${[180, 260, 320][i]}`));
            if (state.phase === i + 1 && sample?.state !== 'visible') fail(scope, `ITL group ${i} did not appear with its text event`);
          }
          if (!state.visibleText.includes('completion_tokens')) fail(scope, 'cumulative completion_tokens explanation missing');
          if (!/no per-token arrival times|看不到各 token 的到达时刻|各 token 到达时刻未知/.test(state.visibleText)) fail(scope, 'per-token arrival observability boundary missing');
          if (state.phase >= 1) {
            const first = samples.find((m) => m.text.includes('180'));
            if (!first || !/(?:1|one) event|同一事件/.test(first.text) || !first.text.includes('3')) fail(scope, '180 ms group does not keep three tokens on one event');
            if (width >= 600 && !first?.text.includes('[20, 20, 20]')) fail(scope, '180 ms assigned sample list missing');
            if (width < 600 && !first?.text.includes('60÷3=20×3')) fail(scope, 'phone 180 ms assigned derivation missing');
          }
          if (state.visibleText.includes('three 20 ms gaps') || state.visibleText.includes('A · ITL SAMPLES')) fail(scope, 'stale independent-arrival wording remains');
          for (const value of ['700(1)→1000(3)', '1180(1)→1260(3)', '1380(8)', '1580(1)→1660(2)', '1780(5)']) {
            if (!state.visibleText.includes(value)) fail(scope, `raw B–D event missing before its ITL result: ${value}`);
          }
          for (const [event, revealPhase] of [['raw-B', 5], ['raw-C', 6], ['raw-D', 7]]) {
            const record = state.mechanism.find((m) => m.event === event);
            if (!record) fail(scope, `missing ${event} record`);
            else if (state.phase < revealPhase && record.state !== 'waiting') fail(scope, `${event} result appeared before phase ${revealPhase}`);
            else if (state.phase >= revealPhase && record.state !== 'complete') fail(scope, `${event} did not complete in phase ${revealPhase}`);
          }
          if (state.phase < 8 && mean?.state !== 'waiting') fail(scope, 'negative control: pooled mean appeared before all four ITL lists');
          if (state.phase === 8 && (mean?.state !== 'after-clock' || !mean?.text.includes('2,000'))) fail(scope, 'pooled report result is not anchored after the 2,000 ms clock');
          if (state.phase === 4 && done?.state !== 'complete') fail(scope, '[DONE] did not preserve E2E while closing the ITL list');
        }
        if (step === 4) {
          const samples = state.mechanism.filter((m) => m.kind === 'data-tpot-sample');
          const comparison = state.mechanism.filter((m) => m.kind === 'data-mean-comparison');
          const mean = state.mechanism.find((m) => m.kind === 'data-rate');
          const complete = samples.filter((m) => m.state === 'complete');
          if (samples.length !== (state.phase < 6 ? 4 : 0)) fail(scope, `unexpected TPOT card count ${samples.length} in phase ${state.phase}`);
          if (state.phase === 0 && complete.length) fail(scope, 'negative control: TPOT result appeared before its response');
          if (state.phase >= 1 && state.phase <= 4) {
            if (complete.length !== state.phase) fail(scope, `expected ${state.phase} completed TPOT cards, got ${complete.length}`);
            if (samples[state.phase - 1]?.state !== 'complete') fail(scope, `TPOT card ${state.phase} did not compute in order`);
          }
          if (state.phase < 5 && mean?.state !== 'waiting') fail(scope, 'negative control: mean TPOT appeared before all four responses');
          if (state.phase === 5 && (complete.length !== 4 || mean?.state !== 'after-clock')) fail(scope, 'mean TPOT did not follow all four response values');
          if (state.phase < 6 && comparison.length) fail(scope, 'negative control: four-way comparison appeared before the shipped mean');
          if (state.phase === 6) {
            if (comparison.length !== 4 || mean?.state !== 'after-clock') fail(scope, 'four-way comparison did not follow the shipped mean');
            const expected = { 'pooled-open': 45, 'pooled-done': 57, 'response-open': 64.28571428571429, 'response-done': 85.17857142857143 };
            for (const cell of comparison) {
              const value = expected[cell.comparison];
              if (value === undefined || Math.abs(Number(cell.value) - value) > 1e-9) fail(scope, `wrong comparison value ${cell.comparison}=${cell.value}`);
              if (Math.abs(Number(cell.barWidth) / Number(cell.trackWidth) - value / Number(cell.scale)) > 1e-9) fail(scope, `bar scale mismatch ${cell.comparison}`);
              const expectedState = cell.comparison === 'pooled-open' || cell.comparison === 'response-done' ? 'shipped' : 'counterfactual';
              if (cell.state !== expectedState) fail(scope, `${cell.comparison} has state ${cell.state}, expected ${expectedState}`);
              if (expectedState === 'counterfactual' && !cell.text.includes('what-if') && !cell.text.includes('反事实')) fail(scope, `${cell.comparison} is not labelled as a counterfactual`);
            }
          }
        }
        if (step === 5) {
          const rates = state.mechanism.filter((m) => m.kind === 'data-throughput-rate');
          const handoff = state.mechanism.find((m) => m.kind === 'data-report-handoff');
          const complete = rates.filter((m) => m.state === 'complete');
          if (rates.length !== 4) fail(scope, `expected four throughput cards, got ${rates.length}`);
          if (state.phase === 0 && complete.length) fail(scope, 'negative control: throughput result appeared before its numerator');
          for (const rate of rates) {
            const expected = Number(rate.numerator) / 2;
            if (rate.state === 'waiting' && rate.value !== null) fail(scope, `waiting ${rate.kind} exposed result ${rate.value}`);
            if (rate.state === 'complete' && Number(rate.value) !== expected) fail(scope, `${rate.kind} computed ${rate.value}, expected ${expected}`);
            if (rate.state === 'complete' && !rate.text.includes(String(expected))) fail(scope, `${rate.kind} hides computed result ${expected}`);
          }
          if (state.phase >= 1 && state.phase <= 4) {
            if (complete.length !== state.phase) fail(scope, `expected ${state.phase} throughput cards, got ${complete.length}`);
            if (rates[state.phase - 1]?.state !== 'complete') fail(scope, `throughput card ${state.phase} did not compute in order`);
          }
          if (state.phase < 5 && handoff?.state !== 'waiting') fail(scope, 'negative control: report handoff appeared before all four rates');
          if (state.phase === 5 && (complete.length !== 4 || handoff?.state !== 'ready')) fail(scope, 'report handoff did not follow all four throughput rates');
        }
        if (seen.size === 1 || state.phase === state.finalPhase) {
          writeFileSync(`${OUT_DIR}${scope}-p${state.phase}.png`, await page.screenshot());
        }
      }
      if (state.phase === state.finalPhase) break;
      await sleep(90);
    }
    const first = states[0], last = states.at(-1);
    if (!first || !last || last.phase !== last.finalPhase) fail(scope, 'did not reach final phase');
    const expectedStates = reduced ? 1 : (last?.finalPhase ?? 0) + 1;
    if (seen.size !== expectedStates) fail(scope, `phase coverage ${seen.size}/${expectedStates}`);
    const signature = (s) => JSON.stringify(s.mechanism);
    const changed = reduced ? !!last?.mechanism.length : !!(first && last && signature(first) !== signature(last));
    if (!changed) fail(scope, reduced ? 'missing reduced-motion final mechanism' : 'static mechanism');
    if (step === 1 && last) {
      if (width < 600) {
        const persistentDefinition = lang === 'en' ? '1 PRACTICE REQUEST · THEN MEASURE' : '正式测量前的 1 个练习请求';
        if (!last.visibleText.includes(persistentDefinition)) fail(scope, `final phone warmup definition missing: ${persistentDefinition}`);
      }
      if (!last.mechanism.some((m) => m.kind === 'data-warmup' && m.state === 'excluded')) fail(scope, 'warmup not excluded in final phase');
      if (!last.mechanism.some((m) => m.kind === 'data-report-account' && m.populated === 'true' && m.text.includes('88'))) fail(scope, 'measured 88-token account missing');
      if (!last.mechanism.some((m) => m.kind === 'data-counterfactual') || !last.visibleText.includes('112')) fail(scope, '112-token counterfactual missing');
      const fixtureRows = last.mechanism.filter((m) => m.kind === 'data-fixture-row');
      const expectedFixture = ['A 16/8 · 20→120→340', 'B 16/3 · 500→700→1120', 'C 16/8 · 1060→1180→1420', 'D 16/5 · 1500→1580→1840'];
      if (fixtureRows.map((m) => m.text).join('|') !== expectedFixture.join('|')) fail(scope, `incomplete A–D fixture ${fixtureRows.map((m) => m.text).join('|')}`);
      if (!last.visibleText.includes('16 + 8 = 24') && !last.visibleText.includes('16 input + 8 output = 24')) fail(scope, 'warmup 24 returned-token derivation missing');
      if (!last.visibleText.includes('24 out') && !last.visibleText.includes('output (A–D) = 24')) fail(scope, 'measured 24 output-token label missing');
      if (!last.visibleText.includes('successful') && !last.visibleText.includes('success') && !last.visibleText.includes('成功')) fail(scope, '4/4 success state missing');
      if (last.visibleText.includes('≠')) fail(scope, 'false numerical inequality between the two 24-token accounts');
      if (width >= 600 && !last.visibleText.includes(lang === 'zh' ? '同是 24' : 'Same 24')) fail(scope, 'same-number different-account label missing');
    }
    if (step === 2 && last) {
      for (const value of ['1,840', '1,900', '2,000', '60', '100', '160', 'calculate_metrics', '2.17', '34.78', '13.04', '47.83']) {
        if (!last.visibleText.includes(value)) fail(scope, `missing final clock value ${value}`);
      }
      if (!last.visibleText.includes(lang === 'zh' ? '不是纯服务器生成时间' : 'not server-only generation')) fail(scope, 'client wall-clock scope missing');
      if (!last.mechanism.some((m) => m.kind === 'data-report-duration' && m.state === 'stopped')) fail(scope, 'final 2.000 s duration missing');
      if (!last.mechanism.some((m) => m.kind === 'data-calculation' && (m.state === 'after-clock' || m.text.includes('outside this clock') || m.text.includes('不进入这段计时')))) fail(scope, 'calculator is not outside the stopped clock');
      const comparison = last.mechanism.find((m) => m.kind === 'data-counterfactual' && m.text.includes('1.840'));
      if (!comparison || comparison.state !== 'comparison') fail(scope, 'final gather-stop comparison missing');
      else {
        for (const value of ['2.000', '1.840', '2.17', '34.78', '13.04', '47.83', '4/64/24/88']) {
          if (!comparison.text.replace(/\s+/g, '').includes(value)) fail(scope, `gather-stop comparison missing ${value}`);
        }
        if (!comparison.text.includes(lang === 'zh' ? '不是另一份报告' : 'not another report')) fail(scope, 'counterfactual is not distinguished from another report');
      }
    }
    if (step === 3 && last) {
      for (const value of ['180', '260', '320', '60', '80', '20', '40', '30', '700(1)→1000(3)', '1120', '150×2', '1180(1)→1260(3)', '1380(8)', '1420', '40×2', '24×5', '1580(1)→1660(2)', '1780(5)', '1840', '40×3', '900', '45', '[DONE]', '320 ms']) {
        if (!last.visibleText.includes(value)) fail(scope, `missing final ITL value ${value}`);
      }
      if (!last.visibleText.includes('stream: true') || !last.visibleText.includes('/generate')) fail(scope, 'streaming protocol or native path missing');
      if (width >= 600 && !last.visibleText.includes('A · ASSIGNED ITL SAMPLES')) fail(scope, 'desktop assigned ITL sample-column label missing');
      if (!last.visibleText.includes('stream finished') && !last.visibleText.includes('流结束') && !last.visibleText.includes('=end') && !last.visibleText.includes('=结束')) fail(scope, '[DONE] plain-language meaning missing');
      const visibleSamples = last.mechanism.filter((m) => m.kind === 'data-itl-sample' && m.state === 'visible');
      if (visibleSamples.length !== 3) fail(scope, `expected 3 visible ITL event groups, got ${visibleSamples.length}`);
      for (const event of ['raw-B', 'raw-C', 'raw-D']) {
        if (!last.mechanism.some((m) => m.event === event && m.state === 'complete')) fail(scope, `${event} did not retain its final derivation`);
      }
      if (!last.mechanism.some((m) => m.kind === 'data-rate' && m.state === 'after-clock' && m.text.includes('45') && m.text.includes('2,000'))) fail(scope, 'final 45 ms report mean or its 2,000 ms anchor missing');
      if (width >= 600 && !last.visibleText.includes('ALL 7+2+7+4=20 TOGETHER · no [DONE] tail')) fail(scope, 'desktop pooled-without-done label missing');
      if (width < 600 && !last.visibleText.includes('20 gaps · no DONE')) fail(scope, 'phone pooled-without-done label missing');
    }
    if (step === 4 && last) {
      for (const value of ['220', '420', '240', '260', '31.43', '210', '34.29', '65', '85.18', '45', '57', '64.29', '900', '1,140', '200/7 + 300/2 + 200/7 + 200/4', '220/7 + 420/2 + 240/7 + 260/4', '[DONE]', '2,000']) {
        if (!last.visibleText.includes(value)) fail(scope, `missing final TPOT comparison value ${value}`);
      }
      if (!last.visibleText.includes('A 31.43 · B 210 · C 34.29 · D 65 ms')) fail(scope, 'final per-response TPOT chain missing');
      const comparison = last.mechanism.filter((m) => m.kind === 'data-mean-comparison');
      if (comparison.length !== 4 || comparison.map((m) => m.state).join(',') !== 'shipped,counterfactual,counterfactual,shipped') fail(scope, 'final 2×2 shipped/counterfactual identities missing');
      if (!last.mechanism.some((m) => m.kind === 'data-rate' && m.state === 'after-clock' && m.text.includes('85.18') && m.text.includes('2,000'))) fail(scope, 'final 85.18 ms mean TPOT or its 2,000 ms anchor missing');
    }
    if (step === 5 && last) {
      for (const value of ['64', '24', '88', '2.000', '45', '85.18', '32', '12', '44', 'Ch. 14 Step 7']) {
        if (!last.visibleText.includes(value)) fail(scope, `missing final report value ${value}`);
      }
      if (!last.visibleText.includes('4 / 4')) fail(scope, 'successful/total count missing from throughput report');
      if (!/mean ITL 45 ms · mean TPOT 85.18 ms/.test(last.visibleText)) fail(scope, 'standalone report does not retain both latency means');
      if (!/output (?:throughput )?= generation speed|输出吞吐 = 生成速度|输出 = 生成速度/.test(last.visibleText)) fail(scope, 'output-throughput meaning missing');
      if (!/total (?:throughput )?= input \+ output|总吞吐 = 输入 \+ 输出|总数 = 输入 \+ 输出/.test(last.visibleText)) fail(scope, 'total-throughput input+output meaning missing');
      if (!/not model performance|不代表模型性能/.test(last.visibleText)) fail(scope, 'constructed values are not distinguished from model performance');
      const rates = last.mechanism.filter((m) => m.kind === 'data-throughput-rate' && m.state === 'complete');
      if (rates.map((m) => m.value).join(',') !== '2,32,12,44') fail(scope, `wrong throughput values ${rates.map((m) => m.value).join(',')}`);
      if (!last.mechanism.some((m) => m.kind === 'data-report-handoff' && m.state === 'ready' && m.text.includes('Ch. 14 Step 7') && m.text.includes('calculate_metrics') && m.text.includes('2.000 s'))) fail(scope, 'final producer, window or experiment-record handoff missing');
      const handoff = last.mechanism.find((m) => m.kind === 'data-report-handoff');
      for (const value of ['4', '64', '24', '88']) {
        if (!handoff?.text.includes(value)) fail(scope, `final handoff does not retain numerator ${value}`);
      }
      if (!/req(?:uests)?\/s/.test(last.visibleText) || !/(?:tokens|tok)\/s/.test(last.visibleText)) fail(scope, 'request or token throughput units missing');
    }
    stageEntries.push({ scope, step, lang, width, height, entry, reduced, changed, states });
  } catch (error) {
    fail(scope, error.stack || error.message);
  } finally {
    await page.close();
  }
}

async function deepEntry(step, lang, width, height) {
  const scope = `deep-s${step}-${lang}-${width}`;
  const page = await browser.tab({ width, height, mobile: width < 600 });
  try {
    await page.goto(urlFor(step));
    await page.evaluate(`localStorage.setItem('lang','${lang}'); localStorage.setItem('deep','0')`);
    await page.goto(urlFor(step));
    await waitFor(page, `document.querySelector('figure.viz')?.dataset.animationStep === '${step - 1}'`);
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
      const mathNodes = [...body.querySelectorAll('.katex')];
      const mathOverflow = mathNodes.map((el) => {
        const r = el.getBoundingClientRect();
        return Math.max(br.left - r.left, r.right - br.right, 0);
      });
      const tableOverflow = [...body.querySelectorAll('table')].map((el) => {
        const r = el.getBoundingClientRect();
        return Math.max(br.left - r.left, r.right - br.right, 0);
      });
      const caption = document.querySelector('.caption');
      return {
        expanded: document.querySelector('button.deep')?.getAttribute('aria-expanded'),
        open: panel.open,
        focusInside: panel.contains(document.activeElement),
        bodyOverflow: body.scrollWidth - body.clientWidth,
        documentOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        formulaOverflow, mathOverflow, mathCount: mathNodes.length, tableOverflow,
        rawMath: /\\$\\$|\\\\\\[|\\\\\\]/.test(body.textContent),
        katexErrors: body.querySelectorAll('.katex-error').length,
        minStageFont: Math.min(...figures),
        captionOverflow: caption.scrollHeight - caption.clientHeight,
        heading: body.querySelector('h2')?.textContent,
        text: body.textContent.replace(/\\s+/g, ' ').trim(),
        counter: document.querySelector('.counter')?.textContent.replace(/\\s+/g, ' ').trim(),
      };
    })()`);
    if (record.expanded !== 'true' || !record.open || !record.focusInside) fail(scope, 'drawer identity or focus failed');
    if (record.bodyOverflow > 1 || record.documentOverflow > 1 || record.captionOverflow > 1) fail(scope, `drawer overflow body=${record.bodyOverflow} page=${record.documentOverflow} caption=${record.captionOverflow}`);
    if (!record.mathCount || record.formulaOverflow.some((n) => n > 1) || record.mathOverflow.some((n) => n > 1) || record.tableOverflow.some((n) => n > 1)) fail(scope, `formula/table overflow count=${record.mathCount} display=${record.formulaOverflow} math=${record.mathOverflow} table=${record.tableOverflow}`);
    if (record.rawMath || record.katexErrors) fail(scope, 'raw math or KaTeX error');
    if (step === 3) {
      if (!record.text.includes('ASSIGNED ITL SAMPLES')) fail(scope, 'deep assigned-sample label missing');
      if (lang === 'en') {
        for (const value of ['one timestamp', 'independent per-token arrival times', 'not three observed token arrivals']) {
          if (!record.text.includes(value)) fail(scope, `deep observability explanation missing ${value}`);
        }
      } else {
        for (const value of ['一个到达时刻', '每个 token 各自的到达时刻', '不是三次分别测到的 token 到达']) {
          if (!record.text.includes(value)) fail(scope, `中文 deep 观测边界缺失 ${value}`);
        }
      }
    }
    if (step === 4) {
      for (const value of ['2×2', '57', '64.29', '85.18', '45', '0–90']) {
        if (!record.text.includes(value)) fail(scope, `deep comparison value missing ${value}`);
      }
      if (!record.text.includes(lang === 'zh' ? '反事实' : 'counterfactual')) fail(scope, 'deep counterfactual boundary missing');
      if (!record.text.includes(lang === 'zh' ? '不是新增的 SGLang 指标' : 'not additional SGLang metrics')) fail(scope, 'deep non-metric warning missing');
    }
    if (record.minStageFont < 10) fail(scope, `drawer-open stage font ${record.minStageFont}`);
    writeFileSync(`${OUT_DIR}${scope}.png`, await page.screenshot());
    await page.press('Escape');
    await waitFor(page, `!document.querySelector('#deep-panel')?.open && document.activeElement?.classList.contains('deep')`);
    const closed = await page.evaluate(`(() => ({ open: document.querySelector('#deep-panel')?.open, focus: document.activeElement?.classList.contains('deep') }))()`);
    if (closed.open || !closed.focus) fail(scope, 'Escape or focus return failed');
    deepEntries.push({ scope, step, lang, width, height, ...record, closed });
  } catch (error) {
    fail(scope, error.stack || error.message);
  } finally {
    await page.close();
  }
}

let totalSteps = 1;
try {
  const page = await browser.tab();
  await page.goto(BASE);
  await waitFor(page, `document.querySelector('.counter')`);
  totalSteps = Number((await page.evaluate(`document.querySelector('.counter')?.textContent || ''`)).split('/')[1].trim());
  await page.close();
  const steps = ONLY_STEP ? [ONLY_STEP] : Array.from({ length: totalSteps }, (_, i) => i + 1);
  if (TAG === 'all' || TAG === 'stage') {
    for (const step of steps) for (const config of [
      { lang: 'en', width: 1440, height: 900, entry: 'direct' },
      { lang: 'en', width: 1440, height: 900, entry: 'previous' },
      { lang: 'zh', width: 1440, height: 900, entry: 'direct' },
      { lang: 'zh', width: 1440, height: 900, entry: 'previous' },
      { lang: 'zh', width: 360, height: 844, entry: 'direct' },
      { lang: 'zh', width: 360, height: 844, entry: 'previous' },
      { lang: 'zh', width: 390, height: 844, entry: 'direct' },
      { lang: 'zh', width: 390, height: 844, entry: 'previous' },
      { lang: 'zh', width: 430, height: 844, entry: 'direct' },
      { lang: 'zh', width: 430, height: 844, entry: 'previous' },
      { lang: 'en', width: 1440, height: 900, entry: 'direct', reduced: true },
      { lang: 'zh', width: 390, height: 844, entry: 'direct', reduced: true },
    ]) await stageEntry(step, config.lang, config.width, config.height, config.entry, !!config.reduced);
  }
  if (TAG === 'all' || TAG === 'deep') {
    for (const step of steps) for (const lang of ['en', 'zh']) for (const width of [1440, 360, 390, 430]) {
      await deepEntry(step, lang, width, width === 1440 ? 900 : 844);
    }
  }
} finally {
  await browser.close();
}

const report = { totalSteps, stageEntries, deepEntries, failures };
const suffix = ONLY_STEP ? `-s${ONLY_STEP}` : '';
writeFileSync(`${OUT_DIR}ml40-audit-${TAG}${suffix}.json`, JSON.stringify(report, null, 2));
console.log(JSON.stringify({ totalSteps, stageEntries: stageEntries.length, stageStates: stageEntries.reduce((n, e) => n + e.states.length, 0), deepEntries: deepEntries.length, failures }, null, 2));
if (failures.length) process.exitCode = 1;
