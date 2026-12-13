import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { launch, sleep } from './lib/browser.mjs';

const BASE = process.env.BASE || 'http://localhost:4321/learning-sglang/ml-sys/ch/25-over-sampling-rollout/';
const STEPS = (process.env.STEPS || '1,2,3,4,5,6,7').split(',').map(Number);
const TAG = process.env.TAG || 'all';
const OUT_DIR = fileURLToPath(new URL('../.bot/out/ml25-audit/', import.meta.url));
mkdirSync(OUT_DIR, { recursive: true });
const browser = await launch({ port: 0 });
const failures = [];
const stageEntries = [];
const deepEntries = [];
const finalSignatures = new Map();
const fail = (scope, message) => failures.push(`${scope}: ${message}`);
const ATTENTION_CHAIN = 'response_attention_mask | 0 0 0 0 | → attention_mask → model';
const LOSS_CHAIN = 'response_loss_mask | 0 0 0 0 | → final response_mask | → training loss';
const forbiddenClaims = [
  'Zero masks hide pads from model attention and training loss',
  'Zero masks make every loss aggregator drop whole rows.',
  '两种 0 mask 让 model 和 training loss 跳过补格',
  'every request uses response_length=4', 'all requests use response_length=4',
  '所有请求的 response_length 都是 4', '所有请求都补 4 格',
];
const checkForbiddenClaims = (scope, text) => {
  const lower = text.toLowerCase();
  for (const value of forbiddenClaims) if (lower.includes(value.toLowerCase())) fail(scope, `forbidden claim: ${value}`);
  for (const statement of text.split(/(?<=[.!?。！？])\s+|\n+/)) {
    const universalAggregator = /(?:every|all)\s+loss\s+aggregators?|每种\s*loss\s*聚合/i.test(statement);
    const disclaimer = /(?:do\s+not|does\s+not|not)\s+prove|not\s+a\s+claim|not\s+evidence|不证明|不能证明|不代表|不声称/i.test(statement);
    if (universalAggregator && !disclaimer) fail(scope, `forbidden universal-aggregator claim: ${statement}`);
  }
};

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
    if (!el) return false;
    for (let node = el; node && node !== svg; node = node.parentElement) {
      const style = getComputedStyle(node);
      if (style.display === 'none' || style.visibility === 'hidden' || +style.opacity < 0.05) return false;
    }
    const style = getComputedStyle(svg);
    return style.display !== 'none' && style.visibility !== 'hidden' && +style.opacity >= 0.05;
  };
  const sr = svg.getBoundingClientRect();
  const texts = [...svg.querySelectorAll('text')].filter(shown).map((el) => {
    const r = el.getBoundingClientRect();
    const ctm = el.getScreenCTM();
    return {
      text: el.textContent.trim(), left: r.left, right: r.right, top: r.top, bottom: r.bottom,
      chrome: el.classList.contains('loops'),
      userSize: parseFloat(getComputedStyle(el).fontSize),
      size: parseFloat(getComputedStyle(el).fontSize) * (ctm ? Math.hypot(ctm.b, ctm.d) : 1),
    };
  });
  const overflow = texts.filter((r) => !r.chrome && (r.left < sr.left - 1 || r.right > sr.right + 1 || r.top < sr.top - 1 || r.bottom > sr.bottom + 1));
  const overlaps = [];
  for (let i = 0; i < texts.length; i++) for (let j = i + 1; j < texts.length; j++) {
    const a = texts[i], b = texts[j];
    const x = Math.min(a.right, b.right) - Math.max(a.left, b.left);
    const y = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
    if (x > 1 && y > 1) overlaps.push([a.text, b.text, x, y]);
  }
  const vars = new Set();
  for (const el of svg.querySelectorAll('*')) for (const name of ['fill', 'stroke']) {
    const match = (el.getAttribute(name) || '').match(/var\\((--[^,)]+)/);
    if (match) vars.add(match[1]);
  }
  const controls = document.querySelector('.controls')?.getBoundingClientRect();
  const captionEl = document.querySelector('.caption');
  const captionRect = captionEl?.getBoundingClientRect();
  const purpose = svg.querySelector('[data-purpose-flow]');
  const purposeRect = purpose?.getBoundingClientRect();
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
    minText: texts.length ? texts.reduce((a, b) => a.size < b.size ? a : b).text : null,
    minUserFont: texts.length ? texts.reduce((a, b) => a.size < b.size ? a : b).userSize : null,
    overflow, overlaps,
    undefinedVars: [...vars].filter((name) => !getComputedStyle(svg).getPropertyValue(name).trim()),
    bars: [...svg.querySelectorAll('[data-request-bar]')].map((el) => ({ id: el.getAttribute('data-request-bar'), width: +el.getAttribute('width') })),
    tasks: [...svg.querySelectorAll('[data-task-status]')].map((el) => ({ id: el.getAttribute('data-task-status'), text: el.textContent.trim() })),
    failures: [...svg.querySelectorAll('[data-failure-status]')].map((el) => ({ id: el.getAttribute('data-failure-status'), text: el.textContent.trim() })),
    results: [...svg.querySelectorAll('[data-result-status]')].map((el) => ({ id: el.getAttribute('data-result-status'), text: el.textContent.trim() })),
    cancellations: [...svg.querySelectorAll('[data-cancel-status]')].map((el) => ({ id: el.getAttribute('data-cancel-status'), text: el.textContent.trim() })),
    resultCount: svg.querySelector('[data-result-count]')?.textContent.trim(),
    lateRaceState: svg.querySelector('[data-late-race]')?.getAttribute('data-state'),
    lateRaceVisible: shown(svg.querySelector('[data-late-race]')),
    mainSummaryVisible: shown(svg.querySelector('[data-main-result-summary]')),
    gatherCompleteVisible: shown(svg.querySelector('[data-gather-complete]')),
    paddingAttentionVisible: shown(svg.querySelector('[data-padding-attention]')),
    paddingLossVisible: shown(svg.querySelector('[data-padding-loss]')),
    attentionConsumerVisible: shown(svg.querySelector('[data-attention-consumer]')),
    lossConsumerVisible: shown(svg.querySelector('[data-loss-consumer]')),
    maskReferenceVisible: shown(svg.querySelector('[data-mask-reference]')),
    monitorVisible: shown(svg.querySelector('[data-monitor-task]')),
    countRuleVisible: shown(svg.querySelector('[data-count-rule]')),
    completedCount: svg.querySelector('[data-completed-count]')?.textContent.trim(),
    failureSummaryVisible: shown(svg.querySelector('[data-failure-summary]')),
    rewardFilters: [...svg.querySelectorAll('[data-reward-filter]')].map((el) => ({ id: el.getAttribute('data-reward-filter'), text: el.textContent.trim() })),
    responseTokens: [...svg.querySelectorAll('[data-response-tokens]')].map((el) => ({ id: el.getAttribute('data-response-tokens'), text: el.textContent.trim() })),
    rewardSumVisible: shown(svg.querySelector('[data-reward-sum]')),
    rewardMeanVisible: shown(svg.querySelector('[data-reward-mean]')),
    zeroFilledMeanVisible: shown(svg.querySelector('[data-zero-filled-mean]')),
    purposeVisible: shown(purpose),
    documentOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    controlsTop: controls?.top,
    controlsBottom: controls?.bottom,
    captionTop: captionRect?.top,
    purposeTop: purposeRect?.top,
    purposeBottom: purposeRect?.bottom,
    purposeInViewport: purpose ? shown(purpose) && purposeRect.top >= 0 && purposeRect.bottom <= innerHeight : null,
    svgHeight: sr.height,
    documentHeight: document.documentElement.scrollHeight,
    viewportHeight: innerHeight,
  };
})()`;
new Function(stateExpression);

function requireText(scope, state, en, zh, label) {
  if (!state.visibleText.includes(en) && !state.visibleText.includes(zh)) fail(scope, `${label} missing`);
}

async function stageEntry(step, lang, width, height, entry) {
  const scope = `s${step}-${lang}-${width}-${entry}`;
  const page = await browser.tab({ width, height, mobile: width < 600 });
  const states = [];
  try {
    const previous = entry === 'previous' && step > 1;
    const startStep = previous ? step - 1 : step;
    const url = entry === 'direct' || step > 1 ? `${BASE}?step=${startStep}` : BASE;
    await page.goto(url);
    await page.evaluate(`localStorage.setItem('lang','${lang}'); localStorage.setItem('deep','0')`);
    await page.goto(url);
    await waitFor(page, `document.querySelector('figure.viz')?.dataset.animationStep === '${startStep - 1}'`);
    if (previous) {
      await sleep(250);
      await page.press('ArrowRight');
    }
    await waitFor(page, `document.querySelector('figure.viz')?.dataset.animationStep === '${step - 1}'`);
    const seen = new Set();
    const started = Date.now();
    while (Date.now() - started < 20000) {
      let state = await page.evaluate(stateExpression);
      if (!seen.has(state.phase)) {
        await sleep(450);
        state = await page.evaluate(stateExpression);
        seen.add(state.phase);
        states.push(state);
        const expectedCounter = `${String(step).padStart(2, '0')} / 08`;
        if (state.counter !== expectedCounter) fail(scope, `counter ${state.counter}, expected ${expectedCounter}`);
        if (state.aria !== state.captionText) fail(scope, `ARIA/caption mismatch phase ${state.phase}`);
        for (const item of state.overflow) fail(scope, `phase ${state.phase} SVG overflow ${JSON.stringify(item)}`);
        for (const item of state.overlaps) fail(scope, `phase ${state.phase} text overlap ${JSON.stringify(item)}`);
        for (const name of state.undefinedVars) fail(scope, `undefined colour ${name}`);
        if (state.documentOverflow > 1 || state.captionOverflow > 1) fail(scope, `page=${state.documentOverflow} caption=${state.captionOverflow}`);
        if (state.minFont < 10) fail(scope, `phase ${state.phase} font ${state.minFont}`);
        if (step === 1) {
          requireText(scope, state, 'over-sampling', '超额采样', 'over-sampling definition');
          requireText(scope, state, 'rollout =', 'rollout =', 'rollout definition');
          requireText(scope, state, 'request =', 'request =', 'request definition');
          if (state.phase === 0 && (state.purposeVisible || state.bars.some((bar) => bar.width !== 0))) fail(scope, 'purpose or completion revealed too early');
        }
        if (step === 2) {
          requireText(scope, state, 'completed_count', 'completed_count', 'completed_count definition');
          requireText(scope, state, 'ordinary exception', '普通异常', 'ordinary exception definition');
          requireText(scope, state, 'default 1 = all 6', '默认 1 = 全部 6 个', 'default-rate meaning');
          if (state.phase === 0 && (state.tasks.some((task) => task.text !== 'waiting' && task.text !== '等待启动') || state.monitorVisible || state.countRuleVisible)) fail(scope, 'task, monitor or counting rule advanced too early');
        }
        if (step === 3) {
          if (state.visibleText.includes('late E') || state.visibleText.includes('晚到 E')) fail(scope, 'late-E identity collision remains');
          for (const id of ['E', 'F']) {
            const row = state.results.find((result) => result.id === id);
            if (row?.text !== 'running' && row?.text !== '运行中') fail(scope, `${id} does not stay running at phase ${state.phase}`);
          }
          if (state.phase < 5 && state.lateRaceVisible) fail(scope, 'L appeared before its late-success phase');
          if (state.phase === 4 && (state.resultCount !== 'completed_count = 4 / 4' || state.lateRaceVisible)) fail(scope, 'D completion and L appearance share a phase');
          if (state.phase === 5 && (!state.lateRaceVisible || state.lateRaceState !== 'late-success' || state.mainSummaryVisible || (!state.visibleText.includes('late success') && !state.visibleText.includes('晚到成功')))) fail(scope, 'L late-success phase missing or mixed with the summary');
          if (state.phase === 5 && state.visibleText.includes('padding =')) fail(scope, 'L became padding before the final phase');
          if (state.phase === 6 && (!state.lateRaceVisible || !state.mainSummaryVisible || state.lateRaceState !== 'padding' || (!state.visibleText.includes('padding = placeholder') && !state.visibleText.includes('padding = 占位')))) fail(scope, 'L padding transition or placeholder explanation missing');
          if (state.phase === 0 && state.resultCount !== 'completed_count = 0 / 4') fail(scope, 'count advanced too early');
        }
        if (step === 4) {
          if (state.visibleText.includes('late L') || state.visibleText.includes('晚到 L')) fail(scope, 'late L leaked into the main cancellation step');
          const expected = (id) => state.cancellations.find((result) => result.id === id)?.text;
          const requested = (id) => expected(id) === 'cancel requested' || expected(id) === '已请求取消';
          if (state.phase === 0) {
            for (const id of ['E', 'F', 'X']) if (expected(id) !== 'running' && expected(id) !== '运行中') fail(scope, `${id} is not running at phase 0`);
            if (state.gatherCompleteVisible) fail(scope, 'gather completed too early');
          }
          if (state.phase === 1 && (!requested('E') || expected('F') !== 'running' && expected('F') !== '运行中')) fail(scope, 'E cancellation request order wrong');
          if (state.phase === 2 && (!requested('E') || !requested('F'))) fail(scope, 'F cancellation request order wrong');
          if (state.phase === 3 && expected('X') !== 'aborted' && expected('X') !== '已中止') fail(scope, 'X abort order wrong');
          if (state.phase === 4 && (expected('E') !== 'padding' || !requested('F'))) fail(scope, 'E padding order wrong');
          if (state.phase === 5 && (expected('E') !== 'padding' || expected('F') !== 'padding')) fail(scope, 'F padding order wrong');
          if (state.phase === 6 && !state.gatherCompleteVisible) fail(scope, 'gather did not complete in final phase');
        }
        if (step === 5) {
          if (state.phase < 2 && (state.paddingAttentionVisible || state.attentionConsumerVisible)) fail(scope, 'attention mask or consumer revealed too early');
          if (state.phase < 3 && (state.paddingLossVisible || state.lossConsumerVisible)) fail(scope, 'loss mask or consumer revealed too early');
          if (state.phase < 4 && state.maskReferenceVisible) fail(scope, 'Ch. 21 reference revealed too early');
          if (state.phase === 2 && (!state.paddingAttentionVisible || !state.attentionConsumerVisible || state.paddingLossVisible || state.lossConsumerVisible)) fail(scope, 'attention consumer phase is incomplete or mixed with loss');
          if (state.phase === 3 && (!state.paddingLossVisible || !state.lossConsumerVisible || state.maskReferenceVisible)) fail(scope, 'loss consumer phase is incomplete or mixed with the reference');
          if (state.phase >= 2) requireText(scope, state, ATTENTION_CHAIN, ATTENTION_CHAIN, 'exact attention values and chain order');
          if (state.phase >= 3) requireText(scope, state, `${ATTENTION_CHAIN} | ${LOSS_CHAIN}`, `${ATTENTION_CHAIN} | ${LOSS_CHAIN}`, 'exact mask values and full chain order');
          if (state.phase === 4) requireText(scope, state, 'Ch. 21 Step 6', 'Ch. 21 Step 6', 'consumer reference step');
          if (width > 600) requireText(scope, state, 'constructed response_length=4', '构造 response_length=4', 'constructed response-length scope');
          else requireText(scope, state, '4 pads here', '本例补 4 格', 'constructed response-length scope');
          checkForbiddenClaims(scope, `${state.visibleText} | ${state.captionText} | ${state.aria}`);
        }
        if (step === 6) {
          requireText(scope, state, 'task endings, not real results', 'task 结束数，不是真实结果数', 'counter versus real-result definition');
          requireText(scope, state, 'ordinary exception', '普通异常', 'ordinary exception rule');
          if (state.phase === 0 && (state.completedCount !== 'completed_count = 0 / 4' || state.failureSummaryVisible)) fail(scope, 'failure counter or summary advanced too early');
        }
        if (step === 7) {
          requireText(scope, state, 'reward 1/0 = constructed answer quality', 'reward 1/0 = 构造的回答质量分', 'constructed answer-quality rewards');
          requireText(scope, state, 'answer + label → reward', 'answer + label → reward', 'answer-plus-label reward source');
          requireText(scope, state, 'Ch. 6 Step 4', '第 6 章第 4 步', 'reward source step');
          requireText(scope, state, 'log label · not critic output or loss', '日志指标键 · 不是 critic 输出或 loss', 'logging-key boundary');
          if (state.phase < 2 && (state.rewardSumVisible || state.rewardMeanVisible || state.zeroFilledMeanVisible)) fail(scope, 'reward calculation revealed too early');
          if (state.phase === 1 && state.responseTokens.some((row) => row.text.includes('?'))) fail(scope, 'response-token counts did not form');
          if (state.phase >= 2) {
            if (!state.rewardSumVisible) fail(scope, 'reward sum did not form');
            for (const id of ['E', 'F']) {
              const row = state.rewardFilters.find((item) => item.id === id);
              if (row?.text !== 'excluded' && row?.text !== '排除') fail(scope, `${id} was not excluded at phase ${state.phase}`);
            }
          }
          if (state.phase < 3 && state.rewardMeanVisible) fail(scope, 'reward mean revealed before its sum');
          if (state.phase >= 3 && !state.rewardMeanVisible) fail(scope, 'reward mean did not form');
          if (state.phase < 4 && state.zeroFilledMeanVisible) fail(scope, 'counterfactual mean revealed too early');
          if (state.phase === 4 && !state.zeroFilledMeanVisible) fail(scope, 'counterfactual mean did not form');
        }
        if (seen.size === 1 || state.phase === state.finalPhase) writeFileSync(`${OUT_DIR}${scope}-p${state.phase}.png`, await page.screenshot());
      }
      if (state.phase === state.finalPhase) break;
      await sleep(90);
    }
    const first = states[0], last = states.at(-1);
    if (!first || !last || seen.size !== (last?.finalPhase ?? 0) + 1) fail(scope, `phase coverage ${seen.size}/${(last?.finalPhase ?? 0) + 1}`);
    const signature = (s) => JSON.stringify({ bars: s?.bars, tasks: s?.tasks, failures: s?.failures, results: s?.results, cancellations: s?.cancellations, resultCount: s?.resultCount, lateRace: s?.lateRaceState, mainSummary: s?.mainSummaryVisible, gather: s?.gatherCompleteVisible, paddingAttention: s?.paddingAttentionVisible, paddingLoss: s?.paddingLossVisible, attentionConsumer: s?.attentionConsumerVisible, lossConsumer: s?.lossConsumerVisible, maskReference: s?.maskReferenceVisible, monitor: s?.monitorVisible, rule: s?.countRuleVisible, count: s?.completedCount, summary: s?.failureSummaryVisible, rewardFilters: s?.rewardFilters, responseTokens: s?.responseTokens, rewardSum: s?.rewardSumVisible, rewardMean: s?.rewardMeanVisible, zeroFilledMean: s?.zeroFilledMeanVisible, purpose: s?.purposeVisible });
    if (first && last && signature(first) === signature(last)) fail(scope, 'static mechanism');
    if (last && step === 1) {
      if (!last.purposeVisible || !last.purposeInViewport || last.bars.some((bar) => bar.width <= 0)) fail(scope, 'purpose or bars did not complete');
      for (const value of ['PROMPT BATCH', 'ROLLOUT', 'REWARD', 'TRAINER', '4.1', '9 s']) if (!last.visibleText.includes(value)) fail(scope, `missing purpose or time value ${value}`);
      const chain = ['PROMPT BATCH', 'ROLLOUT', 'REWARD', 'TRAINER'].map((value) => last.visibleText.indexOf(value));
      if (chain.some((index, i) => index < 0 || (i > 0 && index <= chain[i - 1]))) fail(scope, 'consumer chain order missing');
      requireText(scope, last, 'Ch. 6 Steps 1–4, 7', '第 6 章第 1–4、7 步', 'Ch. 6 references');
      requireText(scope, last, 'TARGET 4 ENDINGS', '目标 4 次结束', 'target ending wording');
      requireText(scope, last, 'all real here', '全部为真实结果', 'failure-free real-result scope');
      requireText(scope, last, 'only this rule waits for E and F', '只有这种规则要等 E、F', 'wait-for-all scope');
    }
    if (last && step === 2) {
      if (!last.monitorVisible || !last.countRuleVisible || last.tasks.some((task) => task.text !== 'running' && task.text !== '运行中')) fail(scope, 'tasks, monitor or rule did not reach final state');
      requireText(scope, last, 'success + ordinary exception count', '成功 + 普通异常', 'counted event set');
      requireText(scope, last, 'late success + cancellation = not counted', '晚到成功 + 取消 = 不计数', 'uncounted event set');
      requireText(scope, last, 'count 0 / 4', 'count 0 / 4', 'initial counter');
    }
    if (last && step === 3) {
      if (last.resultCount !== 'completed_count = 4 / 4' || !last.lateRaceVisible || !last.mainSummaryVisible || last.lateRaceState !== 'padding') fail(scope, 'count or independent L race did not complete');
      for (const id of ['A', 'B', 'C', 'D']) {
        const row = last.results.find((result) => result.id === id);
        if (row?.text !== 'real result' && row?.text !== '真实结果') fail(scope, `${id} did not stay real`);
      }
      for (const id of ['E', 'F']) {
        const row = last.results.find((result) => result.id === id);
        if (row?.text !== 'running' && row?.text !== '运行中') fail(scope, `${id} does not stay running in the main example`);
      }
      requireText(scope, last, 'SEPARATE RACE · L', '独立竞态 · L', 'independent L identity');
      requireText(scope, last, 'padding = placeholder', 'padding = 占位', 'padding explanation');
      requireText(scope, last, 'E/F running', 'E/F 运行中', 'main E/F continuity');
    }
    if (last && step === 4) {
      for (const id of ['E', 'F']) {
        const row = last.cancellations.find((result) => result.id === id);
        if (row?.text !== 'padding') fail(scope, `${id} did not reach padding in the main cancellation example`);
      }
      if (!last.gatherCompleteVisible) fail(scope, 'main gather did not complete');
      requireText(scope, last, '4 real + 2 padding', '4 real + 2 padding', 'main gathered rows');
    }
    if (last && step === 5) {
      if (!last.paddingAttentionVisible || !last.paddingLossVisible || !last.attentionConsumerVisible || !last.lossConsumerVisible || !last.maskReferenceVisible) fail(scope, 'mask consumer chain did not complete');
      requireText(scope, last, `${ATTENTION_CHAIN} | ${LOSS_CHAIN}`, `${ATTENTION_CHAIN} | ${LOSS_CHAIN}`, 'final exact mask values and chain order');
      for (const value of ['Ch. 21 Step 6', '4 real + 2 padding = 6 rows']) {
        if (!last.visibleText.includes(value)) fail(scope, `missing final mask consumer ${value}`);
      }
      checkForbiddenClaims(scope, `${last.visibleText} | ${last.captionText} | ${last.aria}`);
    }
    if (last && step === 6) {
      if (last.completedCount !== 'completed_count = 4 / 4' || !last.failureSummaryVisible) fail(scope, 'failure count or summary did not complete');
      const b = last.failures.find((row) => row.id === 'B');
      if (b?.text !== 'exception → padding') fail(scope, `B outcome ${b?.text}`);
      requireText(scope, last, '3 real + 3 padding', '3 real + 3 padding', 'real and padding totals');
      requireText(scope, last, '4 task ends = 3 real + 1 exception', '4 task ends = 3 real + 1 exception', 'terminal-event versus real-result account');
    }
    if (last && step === 7) {
      if (!last.rewardSumVisible || !last.rewardMeanVisible || !last.zeroFilledMeanVisible) fail(scope, 'reward calculations did not complete');
      requireText(scope, last, '2 ÷ 4 = 0.50', '2 ÷ 4 = 0.50', 'implemented reward mean');
      requireText(scope, last, '2 ÷ 6 ≈ 0.33', '2 ÷ 6 ≈ 0.33', 'zero-filled counterfactual');
      requireText(scope, last, 'reward 1/0 = constructed answer quality', 'reward 1/0 = 构造的回答质量分', 'final constructed-reward definition');
      requireText(scope, last, 'answer + label → reward', 'answer + label → reward', 'final reward source');
      requireText(scope, last, 'log label · not critic output or loss', '日志指标键 · 不是 critic 输出或 loss', 'final logging-key boundary');
    }
    if (last) {
      const key = `${step}/${lang}/${width}`;
      if (finalSignatures.has(key) && finalSignatures.get(key) !== last.visibleText) fail(scope, 'direct and previous final states differ');
      finalSignatures.set(key, finalSignatures.get(key) ?? last.visibleText);
    }
    stageEntries.push({ scope, step, lang, width, height, entry, states });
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
    await page.goto(`${BASE}?step=${step}`);
    await page.evaluate(`localStorage.setItem('lang','${lang}'); localStorage.setItem('deep','0')`);
    await page.goto(`${BASE}?step=${step}`);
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
      return {
        expanded: document.querySelector('button.deep')?.getAttribute('aria-expanded'),
        open: panel.open,
        focusInside: panel.contains(document.activeElement),
        bodyOverflow: body.scrollWidth - body.clientWidth,
        documentOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        formulaOverflow: [...body.querySelectorAll('.katex')].map((el) => { const r = el.getBoundingClientRect(); return Math.max(br.left - r.left, r.right - br.right, 0); }),
        tableOverflow: [...body.querySelectorAll('table')].map((el) => { const r = el.getBoundingClientRect(); return Math.max(br.left - r.left, r.right - br.right, 0); }),
        rawMath: /\\$\\$|\\\\\\[|\\\\\\]/.test(body.textContent),
        katexErrors: body.querySelectorAll('.katex-error').length,
        minStageFont: Math.min(...figures),
        captionOverflow: document.querySelector('.caption').scrollHeight - document.querySelector('.caption').clientHeight,
        text: body.textContent.replace(/\\s+/g, ' ').trim(),
      };
    })()`);
    if (record.expanded !== 'true' || !record.open || !record.focusInside) fail(scope, 'drawer identity or focus failed');
    if (record.bodyOverflow > 1 || record.documentOverflow > 1 || record.captionOverflow > 1) fail(scope, `drawer overflow body=${record.bodyOverflow} page=${record.documentOverflow} caption=${record.captionOverflow}`);
    if (!record.formulaOverflow.length) fail(scope, 'KaTeX containment measured no nodes');
    if (record.formulaOverflow.some((n) => n > 1) || record.tableOverflow.some((n) => n > 1)) fail(scope, 'formula or table overflow');
    if (record.rawMath || record.katexErrors) fail(scope, 'raw math or KaTeX error');
    if (record.minStageFont < 10) fail(scope, `drawer-open stage font ${record.minStageFont}`);
    const textState = { visibleText: record.text };
    if (step === 1) {
      for (const value of ['PROMPT BATCH → ROLLOUT → REWARD → TRAINER', '4.1']) if (!record.text.includes(value)) fail(scope, `deep missing ${value}`);
      requireText(scope, textState, 'Ch. 6 Step 7', '第 7 步', 'trainer source step');
      requireText(scope, textState, 'four task endings', '4 次 task 结束', 'deep target-ending semantics');
      if (record.text.includes('target of four results') || record.text.includes('目标 4 份') || record.text.includes('第 4 份结果到达目标的时刻')) fail(scope, 'deep still calls the target real results');
      requireText(scope, textState, 'does not say that reward or training starts', '不表示 reward 或 trainer', 'consumer timing boundary');
    }
    if (step === 2) {
      for (const value of ['0.8', 'completed_count', 'CancelledError']) if (!record.text.includes(value)) fail(scope, `deep missing ${value}`);
      requireText(scope, textState, 'default', '默认', 'default-rate explanation');
      requireText(scope, textState, 'not a claim', '不证明', 'article-intent boundary');
    }
    if (step === 3) {
      for (const value of ['L', 'E', 'F', 'padding']) if (!record.text.includes(value)) fail(scope, `deep missing ${value}`);
      if (record.text.includes('late E') || record.text.includes('晚到 E')) fail(scope, 'deep late-E identity collision remains');
      requireText(scope, textState, 'E and F stay running', 'E 和 F 在主例中继续运行', 'main E/F deep continuity');
      requireText(scope, textState, 'Step 4 continues with main-example E and F, not L', '第 4 步接着处理主例的 E 和 F，不是 L', 'next-step identity bridge');
    }
    if (step === 4) {
      for (const value of ['E', 'F', 'padding', 'gather']) if (!record.text.includes(value)) fail(scope, `deep missing ${value}`);
      if (record.text.includes('late L') || record.text.includes('晚到 L')) fail(scope, 'late L leaked into the main cancellation deep dive');
    }
    if (step === 5) {
      for (const value of ['response_attention_mask → attention_mask → model', 'response_loss_mask → final response_mask → training loss', 'Ch. 21 Step 6', 'dp_actor.py:237-263,405-434', 'core_algos.py:703-736,764-765']) {
        if (!record.text.includes(value)) fail(scope, `deep missing ${value}`);
      }
      requireText(scope, textState, 'not a universal request length', '不是所有请求的固定长度', 'response-length scope');
      requireText(scope, textState, 'does not claim another mask multiplication', '不声称这里又做了一次 mask 相乘', 'multiplication boundary');
      requireText(scope, textState, 'do not prove every loss aggregator ignores the whole row', '不能证明每种 loss 聚合都会忽略整行', 'loss aggregation boundary');
      checkForbiddenClaims(scope, record.text);
    }
    if (step === 6) {
      for (const value of ['completed_count', 'success', 'exception']) if (!record.text.includes(value)) fail(scope, `deep missing ${value}`);
      requireText(scope, textState, 'not evidence', '不证明', 'article-intent boundary');
      requireText(scope, textState, '4 terminal events, not 4 real results', '4 次结束事件，不是 4 份真实结果', 'counter versus real-result explanation');
    }
    if (step === 7) {
      requireText(scope, textState, 'constructed answer-quality scores', '构造的回答质量分', 'deep constructed-reward definition');
      requireText(scope, textState, 'answer + label → reward', 'answer + label → reward', 'deep answer-plus-label source');
      requireText(scope, textState, 'Ch. 6 Step 4', '第 6 章第 4 步', 'deep reward source step');
      requireText(scope, textState, 'logging metric key', '日志指标键', 'deep logging-key definition');
      requireText(scope, textState, 'not critic output or loss', '不是 critic 输出或 loss', 'deep critic-output and loss boundary');
      requireText(scope, textState, 'does not run that checker', '没有运行这个检查器', 'constructed-value boundary');
    }
    writeFileSync(`${OUT_DIR}${scope}.png`, await page.screenshot());
    await page.press('Escape');
    await waitFor(page, `!document.querySelector('#deep-panel')?.open && document.activeElement?.classList.contains('deep')`);
    deepEntries.push({ scope, step, lang, width, height, ...record });
  } catch (error) {
    fail(scope, error.stack || error.message);
  } finally {
    await page.close();
  }
}

try {
  if (TAG === 'all' || TAG === 'stage') {
    for (const step of STEPS) for (const config of [
      { lang: 'en', width: 1440, height: 900 },
      { lang: 'zh', width: 1440, height: 900 },
      { lang: 'zh', width: 390, height: 844 },
    ]) for (const entry of ['direct', 'previous']) await stageEntry(step, config.lang, config.width, config.height, entry);
  }
  if (TAG === 'all' || TAG === 'deep') {
    for (const step of STEPS) for (const lang of ['en', 'zh']) for (const width of [1440, 360, 390, 430]) {
      await deepEntry(step, lang, width, width === 1440 ? 900 : 844);
    }
  }
} finally {
  await browser.close();
}

const transcript = readFileSync(fileURLToPath(new URL('../transcript/ml-sys/25-over-sampling-rollout.md', import.meta.url)), 'utf8');
const tutorialSources = [
  transcript,
  readFileSync(fileURLToPath(new URL('../src/pages/ml-sys/ch/25-over-sampling-rollout.mdx', import.meta.url)), 'utf8'),
  readFileSync(fileURLToPath(new URL('../src/deep/ml-sys-25-over-sampling-rollout.en.md', import.meta.url)), 'utf8'),
  readFileSync(fileURLToPath(new URL('../src/deep/ml-sys-25-over-sampling-rollout.zh.md', import.meta.url)), 'utf8'),
].join('\n');
checkForbiddenClaims('tutorial-sources', tutorialSources);
for (const value of ['TARGET 4 ENDINGS → REWARD → TRAINER', 'SEPARATE RACE · L', 'padding = placeholder', 'The fourth task ending arrives', 'response_attention_mask', '→ attention_mask → model', 'response_loss_mask', '→ final response_mask', '→ training loss', 'Ch. 21 Step 6', 'Zero masks exclude pads from attention and per-token loss terms.', '两种 0 mask 让补格不参与 model attention 和逐 token loss。', 'reward 1/0 = constructed answer quality', 'answer + label → reward', 'Ch. 6 Step 4', 'log label · not critic output or loss']) {
  if (!transcript.includes(value)) fail('transcript', `stale or missing ${value}`);
}
for (const value of ['TARGET 4 REAL', 'SEPARATE RACE · late L = padding', 'The fourth result arrives']) {
  if (transcript.includes(value)) fail('transcript', `stale wording remains: ${value}`);
}

const report = { stageEntries, deepEntries, failures };
writeFileSync(`${OUT_DIR}ml25-s${STEPS.join('-')}-${TAG}-audit.json`, JSON.stringify(report, null, 2));
console.log(JSON.stringify({ stageEntries: stageEntries.length, stageStates: stageEntries.reduce((n, e) => n + e.states.length, 0), deepEntries: deepEntries.length, failures }, null, 2));
if (failures.length) process.exitCode = 1;
