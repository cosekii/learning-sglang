import { mkdirSync, writeFileSync } from 'node:fs';
import { launch, sleep } from './lib/browser.mjs';

const BASE = process.env.BASE || 'http://localhost:5137/learning-sglang/omni/ch/37-voxcpm-streaming/';
const PREV_BASE = process.env.PREV_BASE || 'http://localhost:5137/learning-sglang/omni/ch/36-ming-omni-streaming/';
const STEP = Number(process.env.STEP || 1);
const TOTAL = Number(process.env.TOTAL || 5);
const NEGATIVE = process.env.NEGATIVE === '1';
const NEGATIVE_RENDER = process.env.NEGATIVE_RENDER === '1';
const FINAL_PHASE = [13, 6, 5, 6, 6][STEP - 1];
if (!Number.isInteger(FINAL_PHASE)) throw new Error(`No audit expectations for step ${STEP}`);
const OUT = `${(process.env.OUT || new URL(`../.bot/out/${NEGATIVE ? 'omni37-negative' : NEGATIVE_RENDER ? 'omni37-negative-render' : 'omni37-audit'}/`, import.meta.url).pathname).replace(/\/$/, '')}/`;
const COUNTER = `${String(STEP).padStart(2, '0')} / ${String(TOTAL).padStart(2, '0')}`;
const SCENES = ['budget', 'route', 'reference', 'feedback', 'stopping'];
const MECHANISMS = {
  1: {
    capReveal: [0, 0, 0, 1, 1, 1, 2, 2, 2, 3, 3, 3, 4, 4],
    visibleCaps: ['', '', '', '4096', '4096', '4096', '4096,4096', '4096,4096', '4096,4096', '4096,4096,4102', '4096,4096,4102', '4096,4096,4102', '4096,4096,4102,512', '4096,4096,4102,512'],
    lastCap: [0, 0, 0, 4096, 4096, 4096, 4096, 4096, 4096, 4102, 4102, 4102, 512, 512],
    budgetStates: ['0,0,0,0', '1,0,0,0', '2,0,0,0', '3,0,0,0', '3,1,0,0', '3,2,0,0', '3,3,0,0', '3,3,1,0', '3,3,2,0', '3,3,3,0', '3,3,3,1', '3,3,3,2', '3,3,3,3', '3,3,3,3'],
    activeBudgetRow: [-1, 0, 0, 0, 1, 1, 1, 2, 2, 2, 3, 3, 3, -1],
  },
  2: {
    routeConfigs: [0, 2, 2, 2, 2, 2, 2],
    routeStages: [0, 0, 2, 2, 2, 2, 2],
    routeState: [0, 0, 0, 1, 1, 1, 1],
    routePatches: [0, 0, 0, 0, 2, 2, 2],
    routeSound: [0, 0, 0, 0, 0, 2, 2],
    routeQuestion: [0, 0, 0, 0, 0, 0, 1],
  },
  3: {
    referenceModes: [0, 2, 2, 2, 2, 2],
    referenceAudio: [0, 0, 2, 2, 2, 2],
    referencePrompts: [0, 0, 0, 2, 2, 2],
    referenceGenerated: [0, 0, 0, 0, 2, 2],
    referenceQuestion: [0, 0, 0, 0, 0, 1],
  },
  4: {
    feedbackEncoded: [0, 1, 1, 1, 1, 1, 1],
    feedbackSaved: [0, 0, 1, 1, 1, 1, 1],
    feedbackBase: [0, 0, 0, 1, 1, 1, 1],
    feedbackResidual: [0, 0, 0, 0, 1, 1, 1],
    feedbackCondition: [0, 0, 0, 0, 0, 1, 1],
    feedbackQuestion: [0, 0, 0, 0, 0, 0, 1],
  },
  5: {
    stopVisibleRows: [0, 1, 2, 3, 4, 5, 6],
    stopQuestion: [0, 0, 0, 0, 0, 0, 1],
  },
};
mkdirSync(OUT, { recursive: true });
const browser = await launch({ port: 0 });
const failures = [], stageEntries = [], deepEntries = [];
const fail = (scope, message) => failures.push(`${scope}: ${message}`);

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
    for (let node = el; node; node = node.parentElement) {
      const style = getComputedStyle(node);
      if (style.display === 'none' || style.visibility === 'hidden' || +style.opacity < 0.05) return false;
      if (node === svg) break;
    }
    return true;
  };
  const sr = svg.getBoundingClientRect();
  const texts = [...svg.querySelectorAll('text')].filter((el) => shown(el) && el.textContent.trim()).map((el) => {
    const r = el.getBoundingClientRect(), ctm = el.getScreenCTM();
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
  const cardOverflow = [];
  for (const group of svg.querySelectorAll('g')) {
    if (!shown(group)) continue;
    const children = [...group.children];
    const rects = children.filter((el) => el.tagName.toLowerCase() === 'rect');
    if (rects.length !== 1 || !shown(rects[0])) continue;
    const card = rects[0].getBoundingClientRect();
    for (const el of [...group.querySelectorAll('text')].filter((el) => shown(el) && el.textContent.trim())) {
      const r = el.getBoundingClientRect();
      const sides = { left: card.left - r.left, right: r.right - card.right, top: card.top - r.top, bottom: r.bottom - card.bottom };
      if (Math.max(...Object.values(sides)) > 1) cardOverflow.push({ text: el.textContent.trim(), ...sides });
    }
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
  const connectorCollisions = [];
  const connectors = [...svg.querySelectorAll('path, line, polyline')].filter((el) => shown(el) && !el.closest('defs, marker'));
  for (const shape of connectors) {
    const r = shape.getBoundingClientRect();
    const b = { left: r.left - 1, right: r.right + 1, top: r.top - 1, bottom: r.bottom + 1 };
    for (const el of [...svg.querySelectorAll('text')].filter((el) => shown(el) && el.textContent.trim())) {
      const a = el.getBoundingClientRect();
      const x = Math.min(a.right, b.right) - Math.max(a.left, b.left);
      const y = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
      if (x > 1 && y > 1) connectorCollisions.push({ text: el.textContent.trim(), shape: shape.getAttribute('d') || shape.tagName, x, y });
    }
  }
  const vars = new Set(), blackFallbacks = [], unresolvedColors = [];
  for (const el of svg.querySelectorAll('*')) {
    const computed = getComputedStyle(el);
    for (const name of ['fill', 'stroke']) {
      const source = el.getAttribute(name) || '';
      for (const match of source.matchAll(/var\\((--[^,)]+)\\)/g)) vars.add(match[1]);
      if (shown(el) && source.includes('var(') && computed[name] === 'rgb(0, 0, 0)') blackFallbacks.push({ tag: el.tagName, name });
    }
    if ([computed.fill, computed.stroke, computed.color].some((value) => value.includes('var('))) unresolvedColors.push(el.tagName);
  }
  const undefinedVars = [...vars].filter((name) => !getComputedStyle(svg).getPropertyValue(name).trim());
  const caption = document.querySelector('.caption'), captionRect = caption?.getBoundingClientRect();
  const controls = document.querySelector('.controls')?.getBoundingClientRect();
  const counter = document.querySelector('.counter')?.getBoundingClientRect();
  const buttons = document.querySelector('.controls .buttons');
  const controlItems = [...document.querySelectorAll('.controls .buttons > button, .controls .buttons > a')].map((el) => {
    const r = el.getBoundingClientRect();
    return { text: el.textContent.replace(/\\s+/g, ' ').trim(), width: r.width, top: r.top, bottom: r.bottom, right: r.right };
  }).filter((item) => item.width > 0);
  const controlGap = buttons ? parseFloat(getComputedStyle(buttons).columnGap) || 0 : 0;
  const firstTop = controlItems.length ? Math.min(...controlItems.map((item) => item.top)) : 0;
  const firstRow = controlItems.filter((item) => Math.abs(item.top - firstTop) < 2);
  const firstRowWidth = firstRow.reduce((sum, item) => sum + item.width, 0) + Math.max(0, firstRow.length - 1) * controlGap;
  const budgetRows = [...svg.querySelectorAll('[data-cap-row]')].filter(shown).map((group) => ({
    index: +group.getAttribute('data-cap-row'),
    texts: [...group.querySelectorAll('text')].filter((el) => shown(el) && el.textContent.trim()).map((el) => el.textContent.trim()),
    highlighted: group.querySelector('rect')?.getAttribute('stroke') === 'var(--accent)',
  }));
  const budgetSwatch = svg.querySelector('[data-budget-swatch]');
  const budgetLegend = {
    visible: budgetSwatch ? shown(budgetSwatch) : false,
    label: svg.querySelector('[data-budget-legend-label]')?.textContent.trim(),
  };
  const groupText = (selector) => {
    const group = svg.querySelector(selector);
    return group && shown(group) ? [...group.querySelectorAll('text')].filter((el) => shown(el) && el.textContent.trim()).map((el) => el.textContent.trim()) : [];
  };
  const elementText = (selector) => {
    const element = svg.querySelector(selector);
    return element && shown(element) ? element.textContent.trim() : '';
  };
  const route = {
    cards: [...svg.querySelectorAll('[data-model-card]')].filter(shown).map((group) => ({
      index: +group.getAttribute('data-model-card'),
      texts: [...group.querySelectorAll('text')].filter((el) => shown(el) && el.textContent.trim()).map((el) => el.textContent.trim()),
    })),
    configs: [...svg.querySelectorAll('[data-model-config]')].filter(shown).map((group) => group.textContent.trim()),
    linksVisible: (() => { const group = svg.querySelector('[data-route-links]'); return group ? shown(group) : false; })(),
    links: groupText('[data-route-links]'),
    preprocessing: groupText('[data-preprocessing]'),
    engine: groupText('[data-engine]'),
    question: groupText('[data-route-question-label]'),
  };
  const reference = {
    a: groupText('[data-reference-card="A"]'),
    b: groupText('[data-reference-card="B"]'),
    rule: groupText('[data-reference-rule]'),
    question: groupText('[data-reference-question-label]'),
  };
  const feedback = {
    encoding: groupText('[data-feedback-encoding]'),
    row: groupText('[data-feedback-row]'),
    base: groupText('[data-feedback-base-input]'),
    residual: groupText('[data-feedback-residual-input]'),
    condition: elementText('[data-feedback-condition-path]'),
    question: elementText('[data-feedback-question-label]'),
  };
  const stopping = {
    rows: [...svg.querySelectorAll('[data-stop-row]')].filter(shown).map((group) => ({
      id: group.getAttribute('data-stop-row'),
      texts: [...group.querySelectorAll('text')].filter((el) => shown(el) && el.textContent.trim()).map((el) => el.textContent.trim()),
    })),
    question: elementText('[data-stop-question-label]'),
  };
  return {
    step: +fig.dataset.animationStep, phase: +fig.dataset.animationPhase, finalPhase: +fig.dataset.animationFinalPhase,
    scene: svg.dataset.scene, mechanism: { ...svg.dataset },
    counter: document.querySelector('.counter')?.textContent.replace(/\\s+/g, ' ').trim(),
    aria: svg.getAttribute('aria-label'), captionText: caption?.textContent.replace(/\\s+/g, ' ').trim(),
    captionOverflow: caption ? caption.scrollHeight - caption.clientHeight : null,
    visibleText: texts.map((r) => r.text).join(' | '), minFont: texts.length ? Math.min(...texts.map((r) => r.size)) : null,
    overflow, overlaps, cardOverflow, footnoteCollisions, connectorCollisions, undefinedVars, blackFallbacks, unresolvedColors, budgetRows, budgetLegend, route, reference, feedback, stopping,
    firstFill: fig.querySelector('rect') ? getComputedStyle(fig.querySelector('rect')).fill : null,
    controlItems, firstRowWidth, documentOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    controlsBottom: controls?.bottom, controlsRight: controls?.right, counterBottom: counter?.bottom, counterRight: counter?.right,
    captionTop: captionRect?.top, svgBottom: sr.bottom, controlsY: controls?.y, counterY: counter?.y,
    documentHeight: document.documentElement.scrollHeight, viewportHeight: innerHeight, viewportWidth: innerWidth,
  };
})()`;
new Function(stateExpression);

function expectedMechanism(phase) {
  const expected = Object.fromEntries(Object.entries(MECHANISMS[STEP]).map(([name, values]) => [name, String(values[phase])]));
  if (NEGATIVE && phase === Math.min(1, FINAL_PHASE)) {
    const name = Object.keys(expected)[0];
    expected[name] = `${expected[name]}-negative`;
  }
  return expected;
}

const budgetFixtures = [
  { target: 681, request: 'default 4096', bound: '4,096', cap: '4,096' },
  { target: 682, request: 'default 4096', bound: '4,102', cap: '4,096' },
  { target: 682, request: '5000', bound: '4,102', cap: '4,102' },
  { target: 682, request: '512', bound: '4,102', cap: '512' },
];
function checkBudget(scope, state) {
  if (STEP !== 1) return;
  const states = state.mechanism.budgetStates.split(',').map(Number);
  const active = +state.mechanism.activeBudgetRow;
  const rows = state.budgetRows;
  const expectedLegend = active >= 0;
  const expectedLabel = active >= 0 ? (state.aria === state.captionText && state.captionText.includes('。') ? '蓝框 = 正在计算这一行' : 'BLUE = evaluating this row') : null;
  if (state.budgetLegend.visible !== expectedLegend) fail(scope, `legend visibility ${state.budgetLegend.visible}, active ${active}`);
  if (expectedLabel && state.budgetLegend.label !== expectedLabel) fail(scope, `legend label ${state.budgetLegend.label}, expected ${expectedLabel}`);
  if (!expectedLegend && state.budgetLegend.label.includes('evaluating') || !expectedLegend && state.budgetLegend.label.includes('正在计算')) fail(scope, `dangling active legend ${state.budgetLegend.label}`);
  if (rows.length !== states.filter((value) => value > 0).length) fail(scope, `rendered row count ${rows.length}, states ${states}`);
  for (const row of rows) {
    const fixture = budgetFixtures[row.index], rowState = states[row.index];
    const expected = [`T=${fixture.target} · request=${fixture.request}`];
    if (rowState >= 2) expected.push(`6T+10=${fixture.bound}`);
    if (rowState >= 3) expected.push(`cap=${NEGATIVE_RENDER && state.phase === 3 && row.index === 0 ? '0' : fixture.cap}`);
    if (JSON.stringify(row.texts) !== JSON.stringify(expected)) fail(scope, `rendered row ${row.index} ${JSON.stringify({ actual: row.texts, expected })}`);
    if (row.highlighted !== (row.index === active)) fail(scope, `row ${row.index} highlight ${row.highlighted}, active ${active}`);
  }
}

function checkRoute(scope, state, lang, width) {
  if (STEP !== 2) return;
  const phase = state.phase;
  const models = [
    ['VoxCPM 1.0', 'openbmb/VoxCPM-0.5B', 'VoxCPMPipelineConfig'],
    ['VoxCPM 1.5', 'OpenBMB/VoxCPM1.5', 'VoxCPMPipelineConfig'],
    ['VoxCPM 2.0', 'openbmb/VoxCPM2', 'VoxCPM2PipelineConfig'],
  ];
  if (state.route.cards.length !== models.length) fail(scope, `model card count ${state.route.cards.length}`);
  for (const card of state.route.cards) {
    const model = models[card.index];
    const expected = width < 600
      ? [`${model[0]} · ${model[1]}`, ...(phase >= 1 ? [model[2]] : [])]
      : [model[0], model[1], ...(phase >= 1 ? [model[2]] : [])];
    if (JSON.stringify(card.texts) !== JSON.stringify(expected)) fail(scope, `model card ${card.index} ${JSON.stringify({ actual: card.texts, expected })}`);
  }
  const expectedConfigs = phase >= 1 ? models.map((model) => model[2]) : [];
  if (JSON.stringify(state.route.configs) !== JSON.stringify(expectedConfigs)) fail(scope, `rendered configs ${JSON.stringify(state.route.configs)}`);
  if (state.route.linksVisible !== (phase >= 2)) fail(scope, `route link visibility ${state.route.linksVisible}, phase ${phase}`);
  const expectedLinks = width < 600 && phase >= 2
    ? [lang === 'zh' ? '三个 config 都用相同的阶段布局' : 'all three configs → same stage layout']
    : [];
  if (JSON.stringify(state.route.links) !== JSON.stringify(expectedLinks)) fail(scope, `route links ${JSON.stringify(state.route.links)}`);

  const expectedPreprocessing = [];
  if (phase >= 2) expectedPreprocessing.push('preprocessing', lang === 'zh' ? '准备请求状态' : width < 600 ? 'prepare state' : 'prepare request state');
  if (phase >= 3) expectedPreprocessing.push(...(lang === 'zh'
    ? ['请求状态', '目标文本', 'request = 5,000', '示例录音？']
    : ['request state', 'target text', 'request = 5,000', 'voice recording?']));
  if (JSON.stringify(state.route.preprocessing) !== JSON.stringify(expectedPreprocessing)) {
    fail(scope, `preprocessing ${JSON.stringify({ actual: state.route.preprocessing, expected: expectedPreprocessing })}`);
  }

  const expectedEngine = [];
  if (phase >= 2) expectedEngine.push(phase >= 5 ? `tts_engine → ${lang === 'zh' ? '声音' : 'sound'}` : 'tts_engine', lang === 'zh' ? '生成 + 解码' : 'generate + decode');
  if (phase >= 4) {
    expectedEngine.push(`T=682 (${lang === 'zh' ? '直接输入' : 'direct'})`);
    expectedEngine.push(`${lang === 'zh' ? '第 1 步上限' : 'Step 1 cap'} = ${NEGATIVE_RENDER && phase === 4 ? '0' : '4,102'}`);
    expectedEngine.push(...(width < 600
      ? [lang === 'zh' ? '模型步 → p1 · p2 · …' : 'steps → p1 · p2 · …']
      : [lang === 'zh' ? '模型步 → patch' : 'model steps → patches', 'p1', 'p2', '…']));
  }
  if (phase >= 5) expectedEngine.push('1.0, 1.5: AudioVAE', '2.0: AudioVAEV2');
  if (JSON.stringify(state.route.engine) !== JSON.stringify(expectedEngine)) {
    fail(scope, `engine ${JSON.stringify({ actual: state.route.engine, expected: expectedEngine })}`);
  }
  const expectedQuestion = phase >= 6
    ? width < 600
      ? lang === 'zh' ? ['示例录音会怎样改变', '这种布局？'] : ['How does a voice recording', 'change this layout?']
      : [lang === 'zh' ? '示例录音会怎样改变这种布局？' : 'How does a voice recording change this layout?']
    : [];
  if (JSON.stringify(state.route.question) !== JSON.stringify(expectedQuestion)) fail(scope, `question ${JSON.stringify(state.route.question)}`);
}

function checkReference(scope, state, lang, width) {
  if (STEP !== 3) return;
  const phase = state.phase;
  const expectedA = ['A · ref_text=None'];
  const expectedB = ['B · ref_text="A red door.␣"'];
  if (phase >= 1) {
    expectedA.push(lang === 'zh' ? 'preprocessing: 独立参考（isolated）' : 'preprocessing: reference-only (isolated)');
    expectedB.push('preprocessing: continuation');
  }
  if (phase >= 2) {
    expectedA.push(lang === 'zh' ? 'tts_engine: VAE encode → 独立 patch' : 'tts_engine: VAE encode → separate patches');
    expectedB.push(lang === 'zh' ? 'tts_engine: VAE encode → 上下文 patch' : 'tts_engine: VAE encode → context patches');
  }
  if (phase >= 3) {
    expectedA.push(`${width < 600 ? '' : 'prompt: '}${lang === 'zh' ? '[独立 patch] + 目标文本' : '[separate patches] + target text'}`, '“It opens now.”');
    expectedB.push(`${width < 600 ? '' : 'prompt: '}${lang === 'zh' ? '[ref_text + 目标] + [上下文 patch]' : '[ref_text + target] + [context patches]'}`, '“A red door.␣It opens now.”');
  }
  if (phase >= 4) {
    expectedA.push(`generated = [${NEGATIVE_RENDER && phase === 4 ? 'wrong' : 'g1_A'}]`);
    expectedB.push('generated = [g1_B]');
  }
  if (JSON.stringify(state.reference.a) !== JSON.stringify(expectedA)) fail(scope, `reference A ${JSON.stringify({ actual: state.reference.a, expected: expectedA })}`);
  if (JSON.stringify(state.reference.b) !== JSON.stringify(expectedB)) fail(scope, `reference B ${JSON.stringify({ actual: state.reference.b, expected: expectedB })}`);
  const expectedRule = phase >= 1
    ? width < 600
      ? [lang === 'zh' ? 'None → isolated · 任何字符串 → continuation' : 'None → isolated · any string → continuation', lang === 'zh' ? '"" 或空格也算 continuation' : '"" or spaces also continuation']
      : [lang === 'zh' ? 'None → isolated · 任何字符串（包括 "" 或空格）→ continuation' : 'None → isolated · any string, even "" or spaces → continuation']
    : [];
  if (JSON.stringify(state.reference.rule) !== JSON.stringify(expectedRule)) fail(scope, `reference rule ${JSON.stringify(state.reference.rule)}`);
  const expectedQuestion = phase >= 5
    ? width < 600
      ? lang === 'zh' ? ['g1 怎样进入', '下一次模型计算？'] : ['How does g1 feed', 'the next model pass?']
      : [lang === 'zh' ? 'g1 怎样进入下一次模型计算？' : 'How does g1 feed the next model pass?']
    : [];
  if (JSON.stringify(state.reference.question) !== JSON.stringify(expectedQuestion)) fail(scope, `reference question ${JSON.stringify(state.reference.question)}`);
}

function checkFeedback(scope, state, lang, width) {
  if (STEP !== 4) return;
  const phase = state.phase;
  const phone = width < 600;
  const values = NEGATIVE_RENDER && phase === 3 ? '[0, 0, 0, 0]' : '[1, 2, 3, 4]';
  const expectedEncoding = phase >= 1
    ? [lang === 'zh' ? 'F = encode(g) · feedback = 保存的数字行' : 'F = encode(g) · feedback = saved numbers', `${lang === 'zh' ? '独立指定的测试 F' : 'independent test F'} = ${values}`]
    : [];
  const expectedRow = phase >= 2 ? ['patch = g1', `feedback F = ${values}`] : [];
  const baseReturn = lang === 'zh' ? '测试部分 1 原样返回 · 不重编码' : 'test part 1 returns it · no re-encode';
  const expectedBase = phase >= 3
    ? phone ? [`model part 1 input = ${values}`, baseReturn] : ['model part 1 input', values, baseReturn]
    : [];
  const expectedResidual = phase >= 4
    ? phone ? ['VoxCPM2 TEST: F + 3 × F', 'part 2 input = [4, 8, 12, 16]'] : ['VoxCPM2 TEST · part 2 input', 'F + 3 × F', '= [4, 8, 12, 16]']
    : [];
  const expectedCondition = phase >= 5
    ? phone
      ? `g1 → ${lang === 'zh' ? '下一个 patch 的输入' : 'next-patch input'} → g2`
      : lang === 'zh' ? '保存的 patch g1 → 下一个 patch 的输入 → g2' : 'saved patch g1 → next-patch input → g2'
    : '';
  const expectedQuestion = phase >= 6 ? (lang === 'zh' ? '这个循环何时可以停止？' : 'When may this loop stop?') : '';
  for (const [name, actual, expected] of [
    ['encoding', state.feedback.encoding, expectedEncoding],
    ['row', state.feedback.row, expectedRow],
    ['base', state.feedback.base, expectedBase],
    ['residual', state.feedback.residual, expectedResidual],
    ['condition', state.feedback.condition, expectedCondition],
    ['question', state.feedback.question, expectedQuestion],
  ]) {
    if (JSON.stringify(actual) !== JSON.stringify(expected)) fail(scope, `feedback ${name} ${JSON.stringify({ actual, expected })}`);
  }
}

function checkStopping(scope, state, lang, width) {
  if (STEP !== 5) return;
  const phone = width < 600;
  const rows = [
    { id: 'D', i: 1, gate: '1>0 ✓', limit: '2≥10 ✗', result: 'STOP · id 2', compact: '2' },
    { id: 'E0', i: 0, gate: '0>2 ✗', limit: '1≥10 ✗', result: 'CONTINUE · id 101', compact: '101' },
    { id: 'E2', i: 2, gate: NEGATIVE_RENDER ? '2>2 ✓' : '2>2 ✗', limit: '3≥10 ✗', result: 'CONTINUE · id 101', compact: '101' },
    { id: 'E3', i: 3, gate: '3>2 ✓', limit: '4≥10 ✗', result: 'STOP · id 2', compact: '2' },
    { id: 'F', i: 0, gate: 'flag=0 ✗', limit: '1≥1 ✓', result: 'STOP · id 2', compact: '2' },
    { id: 'D′', i: 1, gate: '1>0 ✓', limit: '2≥2 ✓', result: 'ONE STOP · id 2', compact: 'one 2' },
  ];
  const expectedRows = rows.slice(0, state.phase).map((row) => ({
    id: row.id,
    texts: phone
      ? [`${row.id} i${row.i} · ${row.gate} · ${row.limit} → ${row.compact}`]
      : [row.id, String(row.i), row.gate, row.limit, row.result],
  }));
  if (JSON.stringify(state.stopping.rows) !== JSON.stringify(expectedRows)) {
    fail(scope, `stop rows ${JSON.stringify({ actual: state.stopping.rows, expected: expectedRows })}`);
  }
  const expectedQuestion = state.phase >= 6
    ? (lang === 'zh' ? '解码器在 patch 之间记住什么？' : phone ? 'What does the decoder keep?' : 'What does the decoder remember between patches?')
    : '';
  if (state.stopping.question !== expectedQuestion) fail(scope, `stop question ${JSON.stringify({ actual: state.stopping.question, expected: expectedQuestion })}`);
}

function checkState(scope, state, lang, width, height, targetPhase) {
  const phase = state.phase;
  if (state.step !== STEP - 1 || phase !== targetPhase || state.finalPhase !== FINAL_PHASE || state.scene !== SCENES[STEP - 1]) {
    fail(scope, `phase identity ${JSON.stringify({ step: state.step, phase, targetPhase, finalPhase: state.finalPhase, scene: state.scene })}`);
  }
  const actual = Object.fromEntries(Object.keys(MECHANISMS[STEP]).map((name) => [name, state.mechanism[name]]));
  const expected = expectedMechanism(targetPhase);
  if (JSON.stringify(actual) !== JSON.stringify(expected)) fail(scope, `phase ${phase} mechanism ${JSON.stringify({ actual, expected })}`);
  checkBudget(scope, state);
  checkRoute(scope, state, lang, width);
  checkReference(scope, state, lang, width);
  checkFeedback(scope, state, lang, width);
  checkStopping(scope, state, lang, width);
  if (state.counter !== COUNTER) fail(scope, `counter ${state.counter}, expected ${COUNTER}`);
  if (state.aria !== state.captionText) fail(scope, `ARIA/caption mismatch phase ${phase}`);
  for (const item of state.overflow) fail(scope, `phase ${phase} overflow ${JSON.stringify(item)}`);
  for (const item of state.overlaps) fail(scope, `phase ${phase} overlap ${JSON.stringify(item)}`);
  for (const item of state.cardOverflow) fail(scope, `phase ${phase} card overflow ${JSON.stringify(item)}`);
  for (const item of state.footnoteCollisions) fail(scope, `phase ${phase} footnote collision ${JSON.stringify(item)}`);
  for (const item of state.connectorCollisions) fail(scope, `phase ${phase} connector collision ${JSON.stringify(item)}`);
  for (const name of state.undefinedVars) fail(scope, `undefined colour ${name}`);
  for (const item of state.blackFallbacks) fail(scope, `black colour fallback ${JSON.stringify(item)}`);
  if (state.unresolvedColors.length || state.firstFill === 'rgb(0, 0, 0)') fail(scope, `unresolved/black colours ${JSON.stringify({ unresolved: state.unresolvedColors, firstFill: state.firstFill })}`);
  if (state.documentOverflow > 1 || state.captionOverflow > 1) fail(scope, `page=${state.documentOverflow} caption=${state.captionOverflow}`);
  if (state.minFont < 10) fail(scope, `phase ${phase} font ${state.minFont}`);
  if (width < 600) {
    if (state.controlsBottom > height + 1 || state.counterBottom > height + 1 || state.controlsRight > width + 1 || state.counterRight > width + 1) {
      fail(scope, `phone controls/counter bounds ${JSON.stringify({ controlsBottom: state.controlsBottom, counterBottom: state.counterBottom, controlsRight: state.controlsRight, counterRight: state.counterRight, width, height })}`);
    }
    if (state.firstRowWidth > width - 24) fail(scope, `first control row ${state.firstRowWidth}>${width - 24}`);
    if (state.captionTop < state.svgBottom - 1) fail(scope, `phone vertical overlap ${JSON.stringify({ svgBottom: state.svgBottom, captionTop: state.captionTop })}`);
  }
  if (phase === FINAL_PHASE) {
    const required = STEP === 1
      ? ['4,102', '512', lang === 'zh' ? '哪些模型版本' : 'Which model versions']
      : STEP === 2
        ? ['VoxCPM 2.0', 'preprocessing', 'tts_engine', 'AudioVAEV2', lang === 'zh' ? '示例录音' : 'voice recording']
        : STEP === 3
          ? ['ref_text', 'isolated', 'continuation', 'g1_A', 'g1_B',
            lang === 'zh' ? '下一次模型计算' : 'next model pass', lang === 'zh' ? '未运行模型' : 'no model run', lang === 'zh' ? '解码历史未展开' : 'decoder history not drawn']
          : STEP === 4
            ? ['patch = g1', 'feedback F', '[4, 8, 12, 16]', lang === 'zh' ? '下一个 patch 的输入' : 'next-patch input',
              lang === 'zh' ? '何时可以停止' : 'When may this loop stop', lang === 'zh' ? '未运行模型' : 'no model run',
              lang === 'zh' ? '学习得到' : 'learned', 'V1']
            : ['2>2 ✗', '3>2 ✓', 'flag=0 ✗', '1≥1 ✓', 'D′', width < 600 ? 'one 2' : 'ONE STOP', 'output_ids',
              lang === 'zh' ? '反事实' : 'counterfactual', width < 600 ? '2 = stop' : 'configured stop', 'padding-row',
              lang === 'zh' ? '解码器' : width < 600 ? 'decoder keep' : 'decoder remember'];
    for (const text of required) if (!state.visibleText.toLowerCase().includes(text.toLowerCase())) fail(scope, `final missing ${text}`);
  }
  return JSON.stringify(actual);
}

async function stageEntry(lang, width, height, entry = 'direct', reduced = false) {
  const scope = `${lang}-${width}-${entry}${reduced ? '-reduced' : ''}`;
  const page = await browser.tab({ width, height, mobile: width < 600, reducedMotion: reduced });
  const states = [], signatures = new Set();
  let previousFinal = null;
  try {
    const startStep = entry === 'previous' && STEP > 1 ? STEP - 1 : STEP;
    const url = entry === 'previous' && STEP === 1 ? `${PREV_BASE}?step=last` : `${BASE}?step=${startStep}`;
    await page.goto(url);
    await page.evaluate(`localStorage.setItem('lang','${lang}'); localStorage.setItem('deep','0')`);
    await page.goto(url);
    if (entry === 'previous' && STEP === 1) {
      await waitFor(page, `(() => { const f = document.querySelector('figure.viz'); return f?.dataset.animationStep === '6' && f.dataset.animationPhase === f.dataset.animationFinalPhase; })()`);
      await sleep(350);
      previousFinal = await page.evaluate(stateExpression);
      if ((lang === 'en' && width === 1440) || (lang === 'zh' && width === 390)) writeFileSync(`${OUT}s${STEP}-${scope}-previous-final.png`, await page.screenshot());
      await page.evaluate(`document.querySelector('a.chapter.next').click()`);
    } else {
      await waitFor(page, `document.querySelector('figure.viz')?.dataset.animationStep === '${startStep - 1}'`);
      if (entry === 'previous') {
        await waitFor(page, `(() => { const f = document.querySelector('figure.viz'); return f?.dataset.animationStep === '${startStep - 1}' && f.dataset.animationPhase === f.dataset.animationFinalPhase; })()`);
        await sleep(350);
        previousFinal = await page.evaluate(stateExpression);
        const expectedPreviousCounter = `${String(STEP - 1).padStart(2, '0')} / ${String(TOTAL).padStart(2, '0')}`;
        if (previousFinal.counter !== expectedPreviousCounter) fail(scope, `previous final counter ${previousFinal.counter}, expected ${expectedPreviousCounter}`);
        const previousQuestion = STEP === 2
          ? lang === 'zh' ? '哪些模型版本' : 'Which model versions'
          : STEP === 3
            ? lang === 'zh' ? '示例录音' : 'voice recording'
            : STEP === 4
              ? lang === 'zh' ? '下一次模型计算' : 'next model pass'
              : lang === 'zh' ? '何时可以停止' : 'When may this loop stop';
        if (!previousFinal.visibleText.includes(previousQuestion)) fail(scope, `previous final missing ${previousQuestion}`);
        if ((lang === 'en' && width === 1440) || (lang === 'zh' && width === 390)) writeFileSync(`${OUT}s${STEP}-${scope}-previous-final.png`, await page.screenshot());
        await page.press('ArrowRight');
      }
    }
    if (previousFinal) {
      const expectedPreviousCounter = STEP === 1 ? '07 / 07' : `${String(STEP - 1).padStart(2, '0')} / ${String(TOTAL).padStart(2, '0')}`;
      if (previousFinal.counter !== expectedPreviousCounter) fail(scope, `previous final counter ${previousFinal.counter}, expected ${expectedPreviousCounter}`);
      writeFileSync(`${OUT}s${STEP}-${scope}-previous-final.json`, JSON.stringify(previousFinal, null, 2));
    }
    await waitFor(page, `document.querySelector('figure.viz')?.dataset.animationStep === '${STEP - 1}'`);
    const phases = reduced ? [FINAL_PHASE] : Array.from({ length: FINAL_PHASE + 1 }, (_, i) => i);
    for (const targetPhase of phases) {
      let state;
      while (!state || state.phase !== targetPhase) {
        await waitFor(page, `(() => { const f = document.querySelector('figure.viz'); return f?.dataset.animationStep === '${STEP - 1}' && f.dataset.animationPhase === '${targetPhase}'; })()`, 35000);
        await sleep(350);
        state = await page.evaluate(stateExpression);
        if (!state) throw new Error('missing figure');
      }
      states.push(state);
      writeFileSync(`${OUT}s${STEP}-${scope}-p${state.phase}.json`, JSON.stringify(state, null, 2));
      signatures.add(checkState(scope, state, lang, width, height, targetPhase));
      const representative = !reduced && entry === 'direct' && ((lang === 'en' && width === 1440) || (lang === 'zh' && width === 390));
      if (representative && (states.length === 1 || state.phase === FINAL_PHASE || (STEP === 2 && state.phase === 4) || (STEP === 3 && state.phase === 3) || (STEP === 4 && state.phase === 4) || (STEP === 5 && state.phase === 4))) {
        const label = states.length === 1 ? 'early' : state.phase === FINAL_PHASE ? 'final' : `p${state.phase}`;
        writeFileSync(`${OUT}s${STEP}-${scope}-${label}.png`, await page.screenshot());
      }
    }
    if (signatures.size < (reduced ? 1 : 2)) fail(scope, `mechanism signatures ${signatures.size}, expected at least ${reduced ? 1 : 2}`);
  } catch (error) {
    fail(scope, error.stack || error.message);
  } finally {
    stageEntries.push({ scope, lang, width, height, entry, reduced, mechanismChanges: signatures.size, previousFinal, states });
    await page.close();
  }
}

async function deepEntry(lang, width, height) {
  const scope = `deep-${lang}-${width}`;
  const page = await browser.tab({ width, height, mobile: width < 600, reducedMotion: true });
  let record;
  try {
    const url = `${BASE}?step=${STEP}`;
    await page.goto(url);
    await page.evaluate(`localStorage.setItem('lang','${lang}'); localStorage.setItem('deep','0')`);
    await page.goto(url);
    await waitFor(page, `(() => { const f = document.querySelector('figure.viz'); return f && f.dataset.animationPhase === f.dataset.animationFinalPhase; })()`);
    await page.press('D');
    await waitFor(page, `document.querySelector('#deep-panel')?.open === true`);
    await sleep(400);
    record = await page.evaluate(`(() => {
      const panel = document.querySelector('#deep-panel'), body = document.querySelector('.deep-body'), br = body.getBoundingClientRect(), pr = panel.getBoundingClientRect();
      const outside = (el) => { const r = el.getBoundingClientRect(); return Math.max(br.left - r.left, r.right - br.right, 0); };
      const shown = (el) => { for (let n = el; n; n = n.parentElement) { const s = getComputedStyle(n); if (s.display === 'none' || s.visibility === 'hidden' || +s.opacity < 0.05) return false; } return true; };
      const stageFonts = [...document.querySelectorAll('figure.viz svg text')].filter((el) => shown(el) && el.textContent.trim()).map((el) => {
        const ctm = el.getScreenCTM(); return parseFloat(getComputedStyle(el).fontSize) * (ctm ? Math.hypot(ctm.b, ctm.d) : 1);
      });
      const visibleBody = body.cloneNode(true); visibleBody.querySelectorAll('.katex-mathml').forEach((el) => el.remove());
      const caption = document.querySelector('.caption');
      return {
        expanded: document.querySelector('button.deep')?.getAttribute('aria-expanded'), open: panel.open, modal: panel.matches(':modal'),
        panelRect: { width: pr.width, height: pr.height, left: pr.left, right: pr.right, top: pr.top, bottom: pr.bottom, viewportHeight: innerHeight },
        focusInside: panel.contains(document.activeElement), heading: body.querySelector('h2')?.textContent,
        bodyOverflow: body.scrollWidth - body.clientWidth, bodyScrollHeight: body.scrollHeight, bodyClientHeight: body.clientHeight,
        documentOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        formulaOverflow: [...body.querySelectorAll('.katex-display')].map((el) => el.scrollWidth - el.clientWidth),
        mathOverflow: [...body.querySelectorAll('.katex')].map(outside), tableOverflow: [...body.querySelectorAll('table')].map(outside),
        rawMath: visibleBody.textContent.includes('$$'), katexErrors: body.querySelectorAll('.katex-error').length,
        minStageFont: stageFonts.length ? Math.min(...stageFonts) : null, captionOverflow: caption.scrollHeight - caption.clientHeight,
        counter: document.querySelector('.counter')?.textContent.replace(/\\s+/g, ' ').trim(),
      };
    })()`);
    if (record.expanded !== 'true' || !record.open || !record.modal || !record.focusInside || record.panelRect.width <= 0 || record.panelRect.height <= 0
      || record.panelRect.top < -1 || record.panelRect.bottom > record.panelRect.viewportHeight + 1) fail(scope, `drawer identity, modal, geometry or focus failed ${JSON.stringify({ expanded: record.expanded, open: record.open, modal: record.modal, focusInside: record.focusInside, panelRect: record.panelRect })}`);
    if (record.counter !== COUNTER || !record.heading?.includes(lang === 'zh' ? `第 ${STEP} 步` : `Step ${STEP}`)) fail(scope, `wrong drawer step ${record.counter} ${record.heading}`);
    if (record.bodyOverflow > 1 || record.documentOverflow > 1 || record.captionOverflow > 1) fail(scope, `drawer overflow body=${record.bodyOverflow} page=${record.documentOverflow} caption=${record.captionOverflow}`);
    if ([...record.formulaOverflow, ...record.mathOverflow, ...record.tableOverflow].some((n) => n > 1)) fail(scope, `formula/table bounds ${JSON.stringify({ formula: record.formulaOverflow, math: record.mathOverflow, table: record.tableOverflow })}`);
    if (record.rawMath || record.katexErrors) fail(scope, `raw math or KaTeX errors ${JSON.stringify({ rawMath: record.rawMath, katexErrors: record.katexErrors })}`);
    if (record.minStageFont < 10) fail(scope, `drawer-open stage font ${record.minStageFont}`);
    if ((lang === 'zh' && width === 390) || (lang === 'en' && width === 1440)) {
      writeFileSync(`${OUT}s${STEP}-${scope}.png`, await page.screenshot());
    }
    await page.press('Tab');
    record.tabInside = await page.evaluate(`document.querySelector('#deep-panel').contains(document.activeElement)`);
    if (!record.tabInside) fail(scope, 'Tab escaped drawer');
    await page.press('Shift+Tab');
    record.shiftTabInside = await page.evaluate(`document.querySelector('#deep-panel').contains(document.activeElement)`);
    if (!record.shiftTabInside) fail(scope, 'Shift+Tab escaped drawer');
    await page.press('Escape');
    await waitFor(page, `!document.querySelector('#deep-panel')?.open && document.activeElement?.classList.contains('deep')`);
    record.escapeClosed = true;
    record.focusReturned = true;
    record.expandedAfter = await page.evaluate(`document.querySelector('button.deep')?.getAttribute('aria-expanded')`);
    if (record.expandedAfter !== 'false') fail(scope, `aria-expanded after Escape ${record.expandedAfter}`);
    writeFileSync(`${OUT}s${STEP}-${scope}.json`, JSON.stringify(record, null, 2));
  } catch (error) {
    fail(scope, error.stack || error.message);
  } finally {
    deepEntries.push({ scope, lang, width, height, ...record });
    await page.close();
  }
}

const configs = [
  { lang: 'en', width: 1440, height: 900 }, { lang: 'zh', width: 1440, height: 900 },
  { lang: 'zh', width: 360, height: 844 }, { lang: 'zh', width: 390, height: 844 }, { lang: 'zh', width: 430, height: 844 },
  { lang: 'en', width: 360, height: 844 }, { lang: 'en', width: 390, height: 844 }, { lang: 'en', width: 430, height: 844 },
  { lang: 'en', width: 1440, height: 900, reduced: true }, { lang: 'zh', width: 390, height: 844, reduced: true },
  { lang: 'en', width: 1440, height: 900, entry: 'previous' }, { lang: 'zh', width: 1440, height: 900, entry: 'previous' }, { lang: 'zh', width: 390, height: 844, entry: 'previous' },
];
try {
  for (const config of NEGATIVE ? configs.slice(0, 1) : configs) await stageEntry(config.lang, config.width, config.height, config.entry || 'direct', !!config.reduced);
  if (!NEGATIVE) for (const lang of ['en', 'zh']) for (const width of [1440, 360, 390, 430]) await deepEntry(lang, width, width === 1440 ? 900 : 844);
} finally {
  await browser.close();
}

const stageStateCount = stageEntries.reduce((sum, entry) => sum + entry.states.length, 0);
const reducedStates = stageEntries.filter((entry) => entry.reduced).reduce((sum, entry) => sum + entry.states.length, 0);
const values = (entries, name) => entries.flatMap((entry) => entry.states.map((state) => state[name])).filter(Number.isFinite);
const desktop = stageEntries.filter((entry) => entry.width === 1440), phone = stageEntries.filter((entry) => entry.width < 600);
const phoneVertical = [360, 390, 430].map((width) => {
  const entries = stageEntries.filter((entry) => entry.width === width);
  return { width, states: values(entries, 'phase').length,
    maxCaptionTop: Math.max(...values(entries, 'captionTop')), maxSvgBottom: Math.max(...values(entries, 'svgBottom')),
    maxControlsBottom: Math.max(...values(entries, 'controlsBottom')), maxCounterBottom: Math.max(...values(entries, 'counterBottom')),
    maxFirstRowWidth: Math.max(...values(entries, 'firstRowWidth')), maxDocumentHeight: Math.max(...values(entries, 'documentHeight')),
    viewportHeight: 844 };
});
const report = { step: STEP, totalSteps: TOTAL, negative: NEGATIVE, base: BASE, stageEntryCount: stageEntries.length, stageStateCount, reducedStates,
  deepEntryCount: deepEntries.length, minDesktopFont: Math.min(...values(desktop, 'minFont')), minPhoneFont: Math.min(...values(phone, 'minFont')),
  maxPhoneControlsBottom: Math.max(...values(phone, 'controlsBottom')), phoneVertical, stageEntries, deepEntries, failures };
writeFileSync(`${OUT}report-s${STEP}.json`, JSON.stringify(report, null, 2));
console.log(JSON.stringify({ step: STEP, stageEntries: stageEntries.length, stageStateCount, reducedStates, deepEntries: deepEntries.length,
  minDesktopFont: report.minDesktopFont, minPhoneFont: report.minPhoneFont, maxPhoneControlsBottom: report.maxPhoneControlsBottom, phoneVertical, failures }, null, 2));
if (failures.length) process.exitCode = 1;
