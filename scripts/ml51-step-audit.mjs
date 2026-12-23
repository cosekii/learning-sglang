import { mkdirSync, writeFileSync } from 'node:fs';
import { launch, sleep } from './lib/browser.mjs';

const BASE = process.env.BASE || 'http://localhost:5124/learning-sglang/ml-sys/ch/51-w4afp8-lifecycle/';
const STEP = Number(process.env.STEP || 1);
if (![1, 2, 3, 4, 5, 6, 7].includes(STEP)) throw new Error('STEP must be 1, 2, 3, 4, 5, 6 or 7');
const TOTAL_STEPS = 7;
const OUT = (process.env.OUT || new URL(`../.bot/out/ml51-step${STEP}-audit/`, import.meta.url).pathname).replace(/\/?$/, '/');
const NEGATIVE = process.env.NEGATIVE === '1';
const FINAL_PHASE = STEP === 7 ? 6 : STEP === 6 ? 8 : STEP === 5 ? 3 : STEP === 4 ? 4 : STEP === 3 ? 7 : 4;
const EXPECTED_COUNTER = `${String(STEP).padStart(2, '0')} / ${String(TOTAL_STEPS).padStart(2, '0')}`;
mkdirSync(OUT, { recursive: true });
const browser = await launch({ port: 0 });
const failures = [];
const stageEntries = [];
const deepEntries = [];
const fail = (scope, message) => failures.push(`${scope}: ${message}`);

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
  const visibleRecordText = (el) => [...el.querySelectorAll('text')].filter(shown).map((node) => node.textContent).join(' ').replace(/\\s+/g, ' ').trim();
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
  const mechanism = [...fig.querySelectorAll('[data-mech]')].filter(shown).map((el) => ({
    kind: el.getAttribute('data-mech'), id: el.getAttribute('data-record') || el.getAttribute('data-mech'),
    state: el.getAttribute('data-state'), value: el.getAttribute('data-values'),
    highlighted: el.classList.contains('current-field'), text: visibleRecordText(el),
  }));
  const records = [...fig.querySelectorAll('[data-record]')].filter(shown).map((el) => ({
    id: el.getAttribute('data-record'), state: el.getAttribute('data-state'), value: el.getAttribute('data-values'),
    packedShape: el.getAttribute('data-packed-shape'), packedBytes: el.getAttribute('data-packed-bytes'),
    method: el.getAttribute('data-method'), highlighted: el.classList.contains('current-field'), text: visibleRecordText(el),
    paint: el.querySelector('text') ? getComputedStyle(el.querySelector('text')).fill : '',
    stroke: el.querySelector('rect') ? getComputedStyle(el.querySelector('rect')).stroke : '',
  }));
  const probe = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
  probe.style.fill = 'var(--accent)';
  svg.appendChild(probe);
  const accentPaint = getComputedStyle(probe).fill;
  probe.remove();
  const vars = new Set();
  for (const el of svg.querySelectorAll('*')) for (const name of ['fill', 'stroke']) {
    const match = (el.getAttribute(name) || '').match(/var\\((--[^,)]+)\\)/);
    if (match) vars.add(match[1]);
  }
  const undefinedVars = [...vars].filter((name) => !getComputedStyle(svg).getPropertyValue(name).trim());
  const controls = document.querySelector('.controls')?.getBoundingClientRect();
  const counter = document.querySelector('.counter')?.getBoundingClientRect();
  const captionEl = document.querySelector('.caption');
  return {
    phase: +fig.dataset.animationPhase, finalPhase: +fig.dataset.animationFinalPhase,
    counter: document.querySelector('.counter')?.textContent.replace(/\\s+/g, ' ').trim(),
    aria: svg.getAttribute('aria-label'), captionText: captionEl?.textContent.replace(/\\s+/g, ' ').trim(),
    captionOverflow: captionEl ? captionEl.scrollHeight - captionEl.clientHeight : null,
    visibleText: texts.map((r) => r.text).join(' | '),
    minFont: texts.length ? Math.min(...texts.map((r) => r.size)) : null,
    overflow, overlaps, undefinedVars, mechanism, records, accentPaint,
    documentOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    controlsBottom: controls?.bottom, counterBottom: counter?.bottom,
    svgHeight: sr.height, documentHeight: document.documentElement.scrollHeight, viewportHeight: innerHeight,
  };
})()`;
new Function(stateExpression);

const tensors = [
  { id: 'w13', at: 1, refShape: '[2,256,256]', refBytes: '262144', packedShape: '[2,256,128]', packedBytes: '65536', packedText: '65,536 B', packedKib: '64 KiB' },
  { id: 'w2', at: 2, refShape: '[2,256,128]', refBytes: '131072', packedShape: '[2,256,64]', packedBytes: '32768', packedText: '32,768 B', packedKib: '32 KiB' },
];

function checkPayloadStep(scope, state, width) {
  for (const tensor of tensors) {
    const reference = state.records.find((record) => record.id === `${tensor.id}-reference`);
    const expectedReference = `logicalShape=${tensor.refShape};bf16Bytes=${tensor.refBytes};referenceOnly=true`;
    if (reference?.value !== expectedReference) fail(scope, `${tensor.id} reference=${reference?.value}`);
    const record = state.records.find((item) => item.id === tensor.id);
    const expectedState = state.phase < tensor.at ? 'waiting' : state.phase === tensor.at ? 'current' : 'complete';
    if (record?.state !== expectedState) fail(scope, `${tensor.id} state=${record?.state}, expected ${expectedState}`);
    const expectedValues = state.phase < tensor.at
      ? 'packedShape=pending;packedBytes=pending;directAllocation=true'
      : `packedShape=${tensor.packedShape};packedBytes=${tensor.packedBytes};directAllocation=true`;
    if (record?.value !== expectedValues) fail(scope, `${tensor.id} values=${record?.value}, expected ${expectedValues}`);
    if (record?.packedShape !== (state.phase < tensor.at ? 'pending' : tensor.packedShape)) fail(scope, `${tensor.id} packedShape=${record?.packedShape}`);
    if (record?.packedBytes !== (state.phase < tensor.at ? 'pending' : tensor.packedBytes)) fail(scope, `${tensor.id} packedBytes=${record?.packedBytes}`);
    if (record?.highlighted !== (state.phase === tensor.at)) fail(scope, `${tensor.id} highlight=${record?.highlighted}`);
    if (state.phase >= tensor.at) {
      for (const required of [tensor.packedShape, tensor.packedText, scope.startsWith('zh') ? '编码 ÷ 2' : 'codes ÷ 2']) {
        if (!record?.text.includes(required)) fail(scope, `${tensor.id} missing ${required}: ${record?.text}`);
      }
    }
  }
  const total = state.records.find((record) => record.id === 'payload-total');
  const expectedTotal = [
    'bf16Bytes=393216',
    `packedBytes=${state.phase >= 2 ? '98304' : 'pending'}`,
    `savedBytes=${state.phase >= 3 ? '294912' : 'pending'}`,
    `savedShare=${state.phase >= 3 ? '0.75' : 'pending'}`,
  ].join(';');
  if (total?.value !== expectedTotal) fail(scope, `total values=${total?.value}, expected ${expectedTotal}`);
  const roadmap = state.records.filter((record) => record.id.startsWith('roadmap-'));
  if (roadmap.length !== 7 || roadmap.filter((record) => record.state === 'implemented').length !== 1 || roadmap.filter((record) => record.state === 'planned').length !== 6) {
    fail(scope, `roadmap states=${roadmap.map((record) => `${record.id}:${record.state}`).join(',')}`);
  }
  if (!state.visibleText.includes(scope.startsWith('zh') ? '直接分配' : 'direct allocation')) fail(scope, 'direct-allocation disclaimer missing');
  if (state.visibleText.includes('192 KiB') || state.visibleText.includes('running account')) fail(scope, 'conversion-like running account present');
  if (state.phase === 0) {
    for (const tensor of tensors) {
      const record = state.records.find((item) => item.id === tensor.id);
      if (!record?.text.includes(scope.startsWith('zh') ? (width < 600 ? '等待分配 W4 槽' : '等待直接分配') : 'waiting for')) fail(scope, `${tensor.id} initial allocation state=${record?.text}`);
    }
  }
  if (!state.visibleText.includes(width < 600 ? '262,144+131,072' : '262,144 + 131,072')) fail(scope, 'reference-total addition missing');
  if (state.phase >= 2 && !state.visibleText.includes(width < 600 ? '65,536+32,768' : '65,536 + 32,768')) fail(scope, 'packed-total addition missing');
  if (state.phase >= 3 && !state.visibleText.includes('294,912')) fail(scope, 'saved arithmetic missing');
  if (state.phase === FINAL_PHASE) {
    if (state.records.some((record) => record.highlighted)) fail(scope, 'stale current highlight at final phase');
    for (const record of state.records) {
      if (record.paint === state.accentPaint || record.stroke === state.accentPaint) fail(scope, `${record.id} retains current blue at final phase`);
    }
    const final = state.records.find((record) => record.id === 'allocation-final');
    if (final?.value !== 'savedBytes=294912;savedShare=0.75;ratioSource=Ch10.1,6;next=config-routing') fail(scope, `final values=${final?.value}`);
    for (const required of ['294,912', '288 KiB', '75%', scope.startsWith('zh') ? 'Ch. 10 Steps 1、6' : 'Ch. 10 Steps 1 and 6', scope.startsWith('zh') ? '下一步' : 'Next']) {
      if (!state.visibleText.includes(required)) fail(scope, `final missing ${required}`);
    }
  }
}

function checkConfigStep(scope, state, width) {
  const config = state.records.find((record) => record.id === 'w4afp8-config');
  const expectedConfigState = state.phase < 1 ? 'waiting' : state.phase === 1 ? 'current' : 'complete';
  const expectedConfig = state.phase < 1
    ? 'quantMethod=w4afp8;config=pending'
    : 'quantMethod=w4afp8;checkpointFp8Serialized=true;checkpointW4afp8Serialized=true;linearActivationScheme=dynamic;moeActivationScheme=static';
  if (config?.state !== expectedConfigState) fail(scope, `config state=${config?.state}, expected ${expectedConfigState}`);
  if (config?.value !== expectedConfig) fail(scope, `config values=${config?.value}`);
  if (config?.highlighted !== (state.phase === 1)) fail(scope, `config highlight=${config?.highlighted}`);
  if (state.phase >= 1) {
    for (const required of ['FP8=true', 'W4AFp8=true', 'linear=dynamic', 'moe=static']) {
      if (!config?.text.includes(required)) fail(scope, `config missing ${required}: ${config?.text}`);
    }
    const derivation = scope.startsWith('zh')
      ? (width < 600 ? '名字含两者' : '名字同时含有')
      : (width < 600 ? 'both in name' : 'contains both');
    if (!config?.text.includes(derivation) || !config.text.includes('W4AFp8Config')) fail(scope, `flag derivation or config identity missing: ${config?.text}`);
  }

  const routes = [
    { id: 'linear', layer: 'LinearBase', prefix: 'mlp.q_proj', method: 'Fp8LinearMethod', at: 2, scheme: 'dynamic' },
    { id: 'moe', layer: 'FusedMoE', prefix: 'mlp.experts', method: 'W4AFp8MoEMethod', at: 3, scheme: 'static' },
  ];
  for (const route of routes) {
    const record = state.records.find((item) => item.id === `route-${route.id}`);
    const expectedState = state.phase < route.at ? 'waiting' : state.phase === route.at ? 'current' : 'complete';
    const expectedValues = state.phase < route.at
      ? `layer=${route.layer};prefix=${route.prefix};method=pending`
      : `layer=${route.layer};prefix=${route.prefix};method=${route.method};activationScheme=${route.scheme}`;
    if (record?.state !== expectedState) fail(scope, `${route.id} state=${record?.state}, expected ${expectedState}`);
    if (record?.value !== expectedValues) fail(scope, `${route.id} values=${record?.value}`);
    if (record?.method !== (state.phase < route.at ? 'pending' : route.method)) fail(scope, `${route.id} method=${record?.method}`);
    if (record?.highlighted !== (state.phase === route.at)) fail(scope, `${route.id} highlight=${record?.highlighted}`);
    if (!record?.text.includes(route.layer) || !record.text.includes(route.prefix)) fail(scope, `${route.id} input missing: ${record?.text}`);
    if (state.phase >= route.at) {
      const visibleScheme = scope.startsWith('zh') && route.id === 'moe' ? '静态' : route.scheme;
      for (const required of [route.method, visibleScheme]) {
        if (!record?.text.includes(required)) fail(scope, `${route.id} missing ${required}: ${record?.text}`);
      }
      if (route.id === 'moe') {
        const standardScope = scope.startsWith('zh') ? (width < 600 ? '标准路径' : '标准 MoE 路径') : (width < 600 ? 'standard' : 'standard MoE path');
        if (!record?.text.includes(standardScope)) fail(scope, `standard MoE scope missing: ${record?.text}`);
      }
    } else if (!record?.text.includes(scope.startsWith('zh') ? '方法：等待' : 'method: pending')) {
      fail(scope, `${route.id} pending output missing: ${record?.text}`);
    }
  }

  const roadmap = state.records.filter((record) => record.id.startsWith('roadmap-'));
  if (roadmap.length !== 7 || roadmap.filter((record) => record.state === 'implemented').length !== 2 || roadmap.filter((record) => record.state === 'planned').length !== 5) {
    fail(scope, `roadmap states=${roadmap.map((record) => `${record.id}:${record.state}`).join(',')}`);
  }
  if (state.visibleText.includes('96 KiB') || state.visibleText.includes('BF16 REFERENCE')) fail(scope, 'Step 1 byte account leaked into config routing');
  if (state.phase === FINAL_PHASE) {
    if (state.records.some((record) => record.highlighted)) fail(scope, 'stale current highlight at final phase');
    for (const record of state.records) {
      if (record.paint === state.accentPaint || record.stroke === state.accentPaint) fail(scope, `${record.id} retains current blue at final phase`);
    }
    const final = state.records.find((record) => record.id === 'routing-final');
    if (final?.state !== 'complete' || final.value !== 'linearMethod=Fp8LinearMethod;moeMethod=W4AFp8MoEMethod;next=create_weights') {
      fail(scope, `routing handoff=${final?.state} ${final?.value}`);
    }
    for (const required of ['mlp.q_proj', 'mlp.experts', 'Fp8LinearMethod', 'W4AFp8MoEMethod', 'create_weights']) {
      if (!state.visibleText.includes(required)) fail(scope, `final missing ${required}`);
    }
  }
}

function checkCreateStep(scope, state, width) {
  const method = state.records.find((record) => record.id === 'create-method');
  const expectedMethod = 'method=W4AFp8MoEMethod.create_weights;E=2;H=256;I=128;group=128';
  if (method?.state !== 'complete' || method.value !== expectedMethod) fail(scope, `create method=${method?.state} ${method?.value}`);
  const floatGloss = scope.startsWith('zh') ? '每 scale 32 位' : (width < 600 ? '32-bit scales' : '32 bits per scale');
  if (!state.visibleText.includes(floatGloss)) fail(scope, `float32 gloss missing: ${floatGloss}`);
  if (state.visibleText.includes('empty int8 Parameter') || state.visibleText.includes('空 int8 Parameter')) fail(scope, 'unexplained Parameter wording remains');

  const parameters = [
    { id: 'w13_weight', at: 1, shape: '[2,256,128]', dtype: 'int8', initializer: 'torch.empty' },
    { id: 'w2_weight', at: 2, shape: '[2,256,64]', dtype: 'int8', initializer: 'torch.empty' },
    { id: 'w13_weight_scale_inv', at: 3, shape: '[2,256,2]', dtype: 'float32', initializer: 'torch.zeros', formula: '256÷128=2' },
    { id: 'w2_weight_scale_inv', at: 4, shape: '[2,256,1]', dtype: 'float32', initializer: 'torch.zeros', formula: '128÷128=1' },
    { id: 'w13_input_scale', at: 5, shape: '[2,2]', dtype: 'bfloat16', initializer: 'torch.ones', detail: 'gate' },
    { id: 'w2_input_scale', at: 6, shape: '[2]', dtype: 'bfloat16', initializer: 'torch.ones', detail: 'down' },
  ];
  for (const parameter of parameters) {
    const record = state.records.find((item) => item.id === parameter.id);
    const expectedState = state.phase < parameter.at ? 'waiting' : state.phase === parameter.at ? 'current' : 'complete';
    const expectedValues = state.phase < parameter.at
      ? 'registered=pending'
      : `registered=true;shape=${parameter.shape};dtype=${parameter.dtype};initializer=${parameter.initializer};checkpointLoaded=false`;
    if (record?.state !== expectedState) fail(scope, `${parameter.id} state=${record?.state}, expected ${expectedState}`);
    if (record?.value !== expectedValues) fail(scope, `${parameter.id} values=${record?.value}`);
    if (record?.highlighted !== (state.phase === parameter.at)) fail(scope, `${parameter.id} highlight=${record?.highlighted}`);
    if (!record?.text.includes(parameter.id)) fail(scope, `${parameter.id} name missing: ${record?.text}`);
    if (state.phase >= parameter.at) {
      for (const required of [parameter.shape, parameter.dtype, parameter.initializer]) {
        if (!record?.text.includes(required)) fail(scope, `${parameter.id} missing ${required}: ${record?.text}`);
      }
      if (parameter.formula && !record?.text.replace(/\s+/g, '').includes(parameter.formula)) fail(scope, `${parameter.id} formula missing: ${record?.text}`);
      if (parameter.detail && !record?.text.includes(parameter.detail)) fail(scope, `${parameter.id} detail missing: ${record?.text}`);
    } else if (!record?.text.includes(scope.startsWith('zh') ? '注册：等待' : 'registered: pending')) {
      fail(scope, `${parameter.id} pending state missing: ${record?.text}`);
    }
  }

  const roadmap = state.records.filter((record) => record.id.startsWith('roadmap-'));
  if (roadmap.length !== 7 || roadmap.filter((record) => record.state === 'implemented').length !== 3 || roadmap.filter((record) => record.state === 'planned').length !== 4) {
    fail(scope, `roadmap states=${roadmap.map((record) => `${record.id}:${record.state}`).join(',')}`);
  }
  if (state.phase === FINAL_PHASE) {
    if (state.records.some((record) => record.highlighted)) fail(scope, 'stale current highlight at final phase');
    for (const record of state.records) {
      if (record.paint === state.accentPaint || record.stroke === state.accentPaint) fail(scope, `${record.id} retains current blue at final phase`);
    }
    const final = state.records.find((record) => record.id === 'create-final');
    if (final?.state !== 'complete' || final.value !== 'registered=6;checkpointLoaded=false;next=model.load_weights') {
      fail(scope, `create handoff=${final?.state} ${final?.value}`);
    }
    for (const parameter of parameters) {
      const record = state.records.find((item) => item.id === parameter.id);
      if (record?.state !== 'complete' || !record.value.includes('checkpointLoaded=false')) fail(scope, `${parameter.id} final loaded state=${record?.state} ${record?.value}`);
    }
    const handoff = scope.startsWith('zh') ? '下一步' : (width < 600 ? 'Next: load values' : 'model.load_weights');
    if (!state.visibleText.includes(handoff)) fail(scope, `loading handoff missing: ${handoff}`);
  }
}

function checkProcessStep(scope, state, width) {
  const loader = state.records.find((record) => record.id === 'load-weights');
  const expectedLoaderState = state.phase < 1 ? 'waiting' : state.phase === 1 ? 'current' : 'complete';
  const expectedLoaderValues = `${state.phase < 1 ? 'checkpointLoaded=false' : 'checkpointLoaded=true'};parameters=6;packedWeightShapes=unchanged`;
  if (loader?.state !== expectedLoaderState || loader.value !== expectedLoaderValues) fail(scope, `loader=${loader?.state} ${loader?.value}`);
  if (loader?.highlighted !== (state.phase === 1)) fail(scope, `loader highlight=${loader?.highlighted}`);
  if (state.phase >= 1) {
    for (const required of ['6', scope.startsWith('zh') ? '已装入' : 'loaded', 'int8']) {
      if (!loader?.text.includes(required)) fail(scope, `loader missing ${required}: ${loader?.text}`);
    }
  }

  for (const tensor of tensors) {
    const record = state.records.find((item) => item.id === `loaded-${tensor.id}-weight`);
    const expectedState = state.phase < 1 ? 'waiting' : 'complete';
    const expectedValues = `checkpointLoaded=${state.phase >= 1};dtype=int8;shape=${tensor.packedShape};repacked=false`;
    if (record?.state !== expectedState || record.value !== expectedValues) fail(scope, `${tensor.id} weight=${record?.state} ${record?.value}`);
    if (!record?.text.includes('int8') || !record.text.includes(tensor.packedShape)) fail(scope, `${tensor.id} weight identity missing: ${record?.text}`);
    const expectedValueText = state.phase < 1
      ? (scope.startsWith('zh') ? '等待加载' : 'values: pending')
      : (scope.startsWith('zh') ? '已装入' : 'loaded');
    if (!record?.text.includes(expectedValueText)) fail(scope, `${tensor.id} weight load state missing: ${record?.text}`);
  }

  const weightScales = [
    { id: 'w13', at: 2, before: '[2,256,2]', after: '[2,2,256]', layout: 'interleaved' },
    { id: 'w2', at: 3, before: '[2,256,1]', after: '[2,1,256]', layout: 'single-group' },
  ];
  for (const scale of weightScales) {
    const record = state.records.find((item) => item.id === `process-${scale.id}-weight-scale`);
    const expectedState = state.phase < scale.at ? 'waiting' : state.phase === scale.at ? 'current' : 'complete';
    const expectedValues = state.phase < 1
      ? 'checkpointLoaded=false;processed=false'
      : state.phase < scale.at
        ? `checkpointLoaded=true;processed=false;dtype=float32;shape=${scale.before}`
        : `checkpointLoaded=true;processed=true;dtype=bfloat16;beforeShape=${scale.before};afterShape=${scale.after};layout=${scale.layout}`;
    if (record?.state !== expectedState || record.value !== expectedValues) fail(scope, `${scale.id} weight scale=${record?.state} ${record?.value}, expected ${expectedState} ${expectedValues}`);
    if (record?.highlighted !== (state.phase === scale.at)) fail(scope, `${scale.id} weight-scale highlight=${record?.highlighted}`);
    if (!record?.text.includes(scale.before)) fail(scope, `${scale.id} loaded shape missing: ${record?.text}`);
    if (state.phase >= scale.at) {
      for (const required of ['BF16', scale.after]) {
        if (!record?.text.includes(required)) fail(scope, `${scale.id} processed result missing ${required}: ${record?.text}`);
      }
    }
  }
  const w13Weight = state.records.find((record) => record.id === 'process-w13-weight-scale');
  if (state.phase === 1) {
    const beforeExample = width < 600 ? 'rows 1,2|3,4' : 'rows [[1,2],[3,4]] · before interleave';
    if (!w13Weight?.text.includes(beforeExample)) fail(scope, `loaded order input missing: ${w13Weight?.text}`);
  }
  if (state.phase >= 2) {
    const orderExample = width < 600 ? '1,2|3,4 → 1,3|2,4' : 'rows [[1,2],[3,4]] → groups [[1,3],[2,4]]';
    if (!w13Weight?.text.includes(orderExample)) fail(scope, `interleave example missing: ${w13Weight?.text}`);
  }
  const w2Weight = state.records.find((record) => record.id === 'process-w2-weight-scale');
  if (state.phase >= 3 && !w2Weight?.text.includes(scope.startsWith('zh') ? '行序不变' : 'same row order')) fail(scope, `single-group order missing: ${w2Weight?.text}`);

  const roadmap = state.records.filter((record) => record.id.startsWith('roadmap-'));
  if (roadmap.length !== 7 || roadmap.filter((record) => record.state === 'implemented').length !== 4 || roadmap.filter((record) => record.state === 'planned').length !== 3) {
    fail(scope, `roadmap states=${roadmap.map((record) => `${record.id}:${record.state}`).join(',')}`);
  }
  if (state.phase === FINAL_PHASE) {
    if (state.records.some((record) => record.highlighted)) fail(scope, 'stale current highlight at final phase');
    for (const record of state.records) {
      if (record.paint === state.accentPaint || record.stroke === state.accentPaint) fail(scope, `${record.id} retains current blue at final phase`);
    }
    const final = state.records.find((record) => record.id === 'process-final');
    if (final?.state !== 'complete' || final.value !== 'checkpointLoaded=true;packedWeights=int8;preparedScales=2;next=input-scales') fail(scope, `process handoff=${final?.state} ${final?.value}`);
    for (const tensor of tensors) {
      const record = state.records.find((item) => item.id === `loaded-${tensor.id}-weight`);
      if (record?.state !== 'complete' || !record.text.includes(tensor.packedShape)) fail(scope, `${tensor.id} final packed-weight record missing`);
    }
    for (const required of ['int8', '[2,2,256]', '[2,1,256]', scope.startsWith('zh') ? '下一步' : 'Next', scope.startsWith('zh') ? '输入 scale' : 'input-scale']) {
      if (!state.visibleText.includes(required)) fail(scope, `final missing ${required}`);
    }
  }
}

function checkInputStep(scope, state, width) {
  const context = state.records.find((record) => record.id === 'input-step-context');
  if (context?.value !== 'checkpointLoaded=true;weightScalesPrepared=2;next=input-scale-max') fail(scope, `input context=${context?.value}`);
  const inputScales = [
    { id: 'w13', at: 1, values: '0.25,0.5|0.75,0.125', max: '0.75', fullText: '[[0.25,0.5],[0.75,0.125]]', phoneText: '[[.25,.5],[.75,.125]]', beforeShape: '[2,2]' },
    { id: 'w2', at: 2, values: '0.5,0.25', max: '0.5', fullText: '[0.5,0.25]', phoneText: '[.5,.25]', beforeShape: '[2]' },
  ];
  for (const scale of inputScales) {
    const record = state.records.find((item) => item.id === `process-${scale.id}-input-scale`);
    const expectedState = state.phase < scale.at ? 'waiting' : state.phase === scale.at ? 'current' : 'complete';
    const expectedValues = state.phase < scale.at
      ? `checkpointLoaded=true;processed=false;values=${scale.values}`
      : `checkpointLoaded=true;processed=true;max=${scale.max};dtype=float32;shape=[1]`;
    if (record?.state !== expectedState || record.value !== expectedValues) fail(scope, `${scale.id} input scale=${record?.state} ${record?.value}, expected ${expectedState} ${expectedValues}`);
    if (record?.highlighted !== (state.phase === scale.at)) fail(scope, `${scale.id} input-scale highlight=${record?.highlighted}`);
    if (!record?.text.includes(`loaded ${scale.beforeShape}`)) fail(scope, `${scale.id} loaded shape missing: ${record?.text}`);
    if (!record?.text.includes(width < 600 ? scale.phoneText : scale.fullText)) fail(scope, `${scale.id} loaded values missing: ${record?.text}`);
    if (state.phase >= scale.at) {
      for (const required of [`max = ${scale.max}`, `FP32 [${scale.max}]`]) {
        if (!record?.text.includes(required)) fail(scope, `${scale.id} maximum result missing ${required}: ${record?.text}`);
      }
    }
  }
  const wholeTensorScope = scope.startsWith('zh')
    ? (width < 600 ? '全张量最大值' : '整个输入 scale 张量里的最大值')
    : (width < 600 ? 'largest of all scales' : 'whole input-scale tensor');
  if (!state.visibleText.includes(wholeTensorScope)) fail(scope, `whole-tensor scope missing: ${wholeTensorScope}`);
  const roadmap = state.records.filter((record) => record.id.startsWith('roadmap-'));
  if (roadmap.length !== 7 || roadmap.filter((record) => record.state === 'implemented').length !== 5 || roadmap.filter((record) => record.state === 'planned').length !== 2) {
    fail(scope, `roadmap states=${roadmap.map((record) => `${record.id}:${record.state}`).join(',')}`);
  }
  if (state.phase === FINAL_PHASE) {
    if (state.records.some((record) => record.highlighted)) fail(scope, 'stale current highlight at final phase');
    for (const record of state.records) {
      if (record.paint === state.accentPaint || record.stroke === state.accentPaint) fail(scope, `${record.id} retains current blue at final phase`);
    }
    const final = state.records.find((record) => record.id === 'input-process-final');
    if (final?.state !== 'complete' || final.value !== 'checkpointLoaded=true;packedWeights=int8;preparedScales=4;next=apply') fail(scope, `input handoff=${final?.state} ${final?.value}`);
    for (const required of ['0.75', '0.5', scope.startsWith('zh') ? '下一步' : 'Next', 'apply']) {
      if (!state.visibleText.includes(required)) fail(scope, `final missing ${required}`);
    }
  }
}

function checkApplyStep(scope, state, width) {
  const context = state.records.find((record) => record.id === 'apply-context');
  if (context?.value !== 'previousStep=5;preparedTensors=6') fail(scope, `apply context=${context?.value}`);
  const input = state.records.find((record) => record.id === 'apply-input');
  const expectedInputState = state.phase < 1 ? 'waiting' : state.phase === 1 ? 'current' : 'complete';
  const expectedInput = state.phase < 1
    ? 'input=pending'
    : 'xShape=[1,256];topkIds=0,1;topkWeights=0.25,0.75';
  if (input?.state !== expectedInputState || input.value !== expectedInput) fail(scope, `apply input=${input?.state} ${input?.value}`);
  if (input?.value.includes('routedScalingFactor')) fail(scope, 'runner config leaked into StandardDispatchOutput metadata');
  if (input?.highlighted !== (state.phase === 1)) fail(scope, `apply input highlight=${input?.highlighted}`);
  const prepared = state.records.find((record) => record.id === 'apply-prepared');
  if (prepared?.value !== 'packedWeights=2;weightScales=2;inputScaleMax=0.75,0.5') fail(scope, `apply prepared=${prepared?.value}`);
  if (width < 600) {
    for (const required of ['Standard', 'DispatchOutput']) {
      if (!input?.text.includes(required)) fail(scope, `input wrapper missing ${required}: ${input?.text}`);
    }
    for (const required of ['w13,w2: int8', 'w scales: BF16', 'in: FP32 .75,.5']) {
      if (!prepared?.text.includes(required)) fail(scope, `phone prepared identity missing ${required}: ${prepared?.text}`);
    }
  } else if (!input?.text.includes('StandardDispatchOutput')) fail(scope, `input wrapper missing: ${input?.text}`);
  if (state.phase >= 1) {
    for (const required of [width < 600 ? 'x BF16 [1,256]' : 'x: BF16 [1,256]', 'topk_ids=[0,1]']) {
      if (!input?.text.includes(required)) fail(scope, `apply input missing ${required}: ${input?.text}`);
    }
    const weightText = width < 600 ? 'weights=[.25,.75]' : 'topk_weights=[0.25,0.75]';
    if (!input?.text.includes(weightText)) fail(scope, `apply routing weights missing: ${input?.text}`);
  }

  const operations = [
    { id: 'apply-call', at: 2, en: 'apply → cutlass_w4a8_moe · token + routing + six tensors', zh: 'apply → cutlass_w4a8_moe · token + 路由 + 六份张量', phone: 'apply → CUTLASS', detail: '', detailZh: '', extra: '', phoneExtra: '', values: 'kernel=cutlass_w4a8_moe;tokens=1;packedWeights=2;preparedScales=4' },
    { id: 'apply-quantize', at: 3, en: '1 expand: BF16 x [1,256] + [0.75] → FP8 [2,256]', zh: '1 展开：BF16 x [1,256] + [0.75] → FP8 [2,256]', phone: '1 x2 + [.75] → FP8 [2,256]', detail: '', detailZh: '', extra: '', phoneExtra: '', values: 'input=x[1,256]bf16;inputScale=0.75;output=gateupInput[2,256]fp8;producer=pre_reorder' },
    { id: 'apply-gate-up', at: 4, en: '2 gate/up GEMM: FP8 [2,256] → BF16 c1 [2,256]', zh: '2 gate/up GEMM：FP8 [2,256] → BF16 c1 [2,256]', phone: '2 gate/up · c1 BF16 [2,256]', detail: '', detailZh: '', extra: '', phoneExtra: '', values: 'input=gateupInput[2,256]fp8;output=c1[2,256]bf16;producer=w13' },
    { id: 'apply-activate', at: 5, en: '3 SiLU(gate) × up + [0.5]: c1 [2,256] → FP8 q [2,128]', zh: '3 SiLU(gate) × up + [0.5]：c1 [2,256] → FP8 q [2,128]', phone: '3 SiLU(gate)×up + [.5]', detail: '', detailZh: '', extra: '', phoneExtra: 'c1 → q FP8 [2,128]', values: 'input=c1[2,256]bf16;inputScale=0.5;output=intermediateQ[2,128]fp8' },
    { id: 'apply-down', at: 6, en: '4 down GEMM: FP8 q [2,128] → BF16 c2 [2,256]', zh: '4 down GEMM：FP8 q [2,128] → BF16 c2 [2,256]', phone: '4 down · c2 BF16 [2,256]', detail: '', detailZh: '', extra: '', phoneExtra: '', values: 'input=intermediateQ[2,128]fp8;output=c2[2,256]bf16;producer=w2' },
    { id: 'apply-output', at: 7, en: '5 combine: 1 × (0.25 × E0 + 0.75 × E1)', zh: '5 合成：1 ×（0.25 × E0 + 0.75 × E1）', phone: scope.startsWith('zh') ? '5 合成 · moe_runner_config' : '5 combine · moe_runner_config', detail: 'moe_runner_config.routed_scaling_factor=1', detailZh: 'moe_runner_config.routed_scaling_factor=1', extra: scope.startsWith('zh') ? 'BF16 c2 [2,256] → 输出 BF16 [1,256]' : 'BF16 c2 [2,256] → output BF16 [1,256]', phoneExtra: '1×(.25E0+.75E1)', values: 'input=c2[2,256]bf16;topkWeights=0.25,0.75;routedScalingFactor=1;routedScalingFactorSource=moe_runner_config;output=[1,256]bf16;consumer=StandardCombineInput' },
  ];
  for (const operation of operations) {
    const record = state.records.find((item) => item.id === operation.id);
    const expectedState = state.phase < operation.at ? 'waiting' : state.phase === operation.at ? 'current' : 'complete';
    const expectedValues = state.phase < operation.at ? 'completed=false' : `completed=true;${operation.values}`;
    if (record?.state !== expectedState || record.value !== expectedValues) fail(scope, `${operation.id}=${record?.state} ${record?.value}, expected ${expectedState} ${expectedValues}`);
    if (record?.highlighted !== (state.phase === operation.at)) fail(scope, `${operation.id} highlight=${record?.highlighted}`);
    if (state.phase >= operation.at) {
      const title = width < 600 ? operation.phone : scope.startsWith('zh') ? operation.zh : operation.en;
      if (!record?.text.includes(title)) fail(scope, `${operation.id} title missing ${title}: ${record?.text}`);
      if (width >= 600) {
        const detail = scope.startsWith('zh') ? operation.detailZh : operation.detail;
        if (!record?.text.includes(detail)) fail(scope, `${operation.id} detail missing ${detail}: ${record?.text}`);
        if (operation.extra && !record?.text.includes(operation.extra)) fail(scope, `${operation.id} shape detail missing ${operation.extra}: ${record?.text}`);
      } else if (operation.phoneExtra && !record?.text.includes(operation.phoneExtra)) {
        fail(scope, `${operation.id} combine arithmetic missing ${operation.phoneExtra}: ${record?.text}`);
      }
    }
  }

  const roadmap = state.records.filter((record) => record.id.startsWith('roadmap-'));
  if (width >= 600 && (roadmap.length !== 7 || roadmap.filter((record) => record.state === 'implemented').length !== 6 || roadmap.filter((record) => record.state === 'planned').length !== 1)) {
    fail(scope, `roadmap states=${roadmap.map((record) => `${record.id}:${record.state}`).join(',')}`);
  }
  if (state.phase === FINAL_PHASE) {
    if (state.records.some((record) => record.highlighted)) fail(scope, 'stale current highlight at final phase');
    for (const record of state.records) {
      if (record.paint === state.accentPaint || record.stroke === state.accentPaint) fail(scope, `${record.id} retains current blue at final phase`);
    }
    const final = state.records.find((record) => record.id === 'apply-final');
    if (final?.state !== 'complete' || final.value !== 'outputShape=[1,256];consumer=StandardDispatcher.combine;result=hiddenStates') fail(scope, `apply handoff=${final?.state} ${final?.value}`);
    const consumer = state.records.find((record) => record.id === 'apply-consumer');
    if (consumer?.state !== 'complete' || consumer.value !== 'input=StandardCombineInput;consumer=StandardDispatcher.combine;result=hiddenStates') fail(scope, `apply consumer=${consumer?.state} ${consumer?.value}`);
    for (const required of ['[2,256]', '[2,128]', '[1,256]', 'BF16', 'FP8', 'StandardCombineInput', 'StandardDispatcher.combine', 'hidden states', 'moe_runner_config']) {
      if (!state.visibleText.includes(required)) fail(scope, `final missing ${required}`);
    }
    const terminal = width < 600 ? (scope.startsWith('zh') ? '→ 模型' : '→ model') : (scope.startsWith('zh') ? '交给模型后续部分' : 'rest of the model');
    if (!state.visibleText.includes(terminal)) fail(scope, `terminal model consumer missing: ${terminal}`);
    if (width >= 600 && !state.visibleText.includes(scope.startsWith('zh') ? '7 回顾 · 同一层' : '7 RECAP · same layer')) {
      fail(scope, 'recap roadmap entry missing');
    }
  }
}

function checkRecapStep(scope, state, width) {
  const layer = state.records.find((record) => record.id === 'recap-layer');
  const expectedLayerState = state.phase === FINAL_PHASE ? 'complete' : 'current';
  const expectedLayer = [
    'layer=mlp.experts', `completedCards=${Math.min(state.phase, 6)}`,
    `preparedTensors=${state.phase >= 4 ? 6 : 'pending'}`,
    `outputShape=${state.phase >= 5 ? '[1,256]' : 'pending'}`,
    `consumer=${state.phase >= 6 ? 'modelForward' : 'pending'}`,
  ].join(';');
  if (layer?.state !== expectedLayerState || layer.value !== expectedLayer) {
    fail(scope, `recap layer=${layer?.state} ${layer?.value}, expected ${expectedLayerState} ${expectedLayer}`);
  }
  const cards = [
    { id: 'recap-payload', at: 0, title: 'DIRECT W4 ACCOUNT', titleZh: '直接 W4 账', phoneTitle: '1 DIRECT W4 · 96 KiB',
      values: 'packedTargetKiB=96;savedShare=0.75;runtimeConversion=false',
      lines: ['w13 + w2 = 65,536 + 32,768 B', '= 98,304 B = 96 KiB', '75% below the BF16 reference'],
      linesZh: ['w13 + w2 = 65,536 + 32,768 B', '= 98,304 B = 96 KiB', '比 BF16 参照少 75%'],
      phoneLines: ['75% < BF16 reference'], phoneLinesZh: ['比 BF16 参照少 75%'] },
    { id: 'recap-config', at: 1, title: 'CONFIG', titleZh: 'CONFIG', phoneTitle: '2 CONFIG',
      values: 'method=W4AFp8MoEMethod;activationScheme=static;path=standardMoE',
      lines: ['mlp.experts', '→ W4AFp8MoEMethod', 'standard MoE · static scales'],
      linesZh: ['mlp.experts', '→ W4AFp8MoEMethod', '标准 MoE · 静态 scale'],
      phoneLines: ['W4AFp8MoEMethod', 'standard · static'], phoneLinesZh: ['W4AFp8MoEMethod', '标准 · 静态'] },
    { id: 'recap-create', at: 2, title: 'CREATE_WEIGHTS', titleZh: 'CREATE_WEIGHTS', phoneTitle: '3 CREATE',
      values: 'packedWeights=2;scaleSlots=4;checkpointLoaded=false',
      lines: ['2 packed weights + 4 scale slots', 'empty weights · zero weight scales', 'one input scales'],
      linesZh: ['2 个打包权重 + 4 个 scale 槽', '空权重 · 权重 scale 为零', '输入 scale 为一'],
      phoneLines: ['2 weights + 4 scales', 'empty · zeros · ones'], phoneLinesZh: ['两个权重 + 四个 scale', 'empty · zeros · ones'] },
    { id: 'recap-process', at: 3, title: 'LOAD + PROCESS', titleZh: '加载 + 后处理', phoneTitle: '4 LOAD',
      values: 'checkpointLoaded=true;packedWeights=int8;repacked=false;weightScales=2;weightScaleDtype=bfloat16',
      lines: ['weights: int8 · no repacking', 'weight scales: BF16', 'w13 [2,2,256] · w2 [2,1,256]'],
      linesZh: ['权重：int8 · 不重新打包', '权重 scale：BF16', 'w13 [2,2,256] · w2 [2,1,256]'],
      phoneLines: ['int8 · no repack', 'BF16 · w13[2,2,256]', 'w2[2,1,256]'], phoneLinesZh: ['int8 · 不重打包', 'BF16 · w13[2,2,256]', 'w2[2,1,256]'] },
    { id: 'recap-input', at: 4, title: 'INPUT-SCALE MAXIMA', titleZh: '输入 scale 最大值', phoneTitle: '5 INPUT MAX',
      values: 'inputScaleMax=0.75,0.5;inputScaleDtype=float32;preparedTensors=6',
      lines: ['w13 input: FP32 [0.75]', 'w2 input: FP32 [0.5]', '2 + 2 + 2 = 6 tensors ready'],
      linesZh: ['w13 输入：FP32 [0.75]', 'w2 输入：FP32 [0.5]', '2 + 2 + 2 = 六份张量备好'],
      phoneLines: ['FP32 [.75] + [.5]', '6 tensors ready'], phoneLinesZh: ['FP32 [.75] + [.5]', '六份张量备好'] },
    { id: 'recap-apply', at: 5, title: 'APPLY + COMBINE', titleZh: 'APPLY + 合成', phoneTitle: '6 APPLY',
      values: 'topkIds=0,1;topkWeights=0.25,0.75;routedScalingFactor=1;outputShape=[1,256];outputDtype=bfloat16',
      lines: ['topk_ids=[0,1]', '1 × (0.25 × E0 + 0.75 × E1)', 'output: BF16 [1,256]'],
      linesZh: ['topk_ids=[0,1]', '1 ×（0.25 × E0 + 0.75 × E1）', '输出：BF16 [1,256]'],
      phoneLines: ['topk_ids=[0,1]', '1×(.25E0+.75E1)', 'BF16 [1,256]'], phoneLinesZh: ['topk_ids=[0,1]', '1×(.25E0+.75E1)', 'BF16 [1,256]'] },
  ];
  for (const [index, card] of cards.entries()) {
    const record = state.records.find((item) => item.id === card.id);
    const expectedState = state.phase < card.at ? 'waiting' : state.phase === card.at && state.phase < FINAL_PHASE ? 'current' : 'complete';
    const expectedValues = state.phase < card.at ? 'layer=mlp.experts;result=pending' : `layer=mlp.experts;${card.values}`;
    if (record?.state !== expectedState || record.value !== expectedValues) {
      fail(scope, `${card.id}=${record?.state} ${record?.value}, expected ${expectedState} ${expectedValues}`);
    }
    const expectedHighlight = state.phase === card.at && state.phase < FINAL_PHASE;
    if (record?.highlighted !== expectedHighlight) fail(scope, `${card.id} highlight=${record?.highlighted}`);
    const title = width < 600 ? card.phoneTitle : `${index + 1} · ${scope.startsWith('zh') ? card.titleZh : card.title}`;
    if (!record?.text.includes(title)) fail(scope, `${card.id} title missing ${title}: ${record?.text}`);
    if (state.phase < card.at) {
      const pending = scope.startsWith('zh') ? `第 ${index + 1} 步结果：等待` : `Step ${index + 1} result: pending`;
      if (!record?.text.includes(pending)) fail(scope, `${card.id} pending state missing: ${record?.text}`);
    } else {
      const lines = width < 600
        ? (scope.startsWith('zh') ? card.phoneLinesZh : card.phoneLines)
        : (scope.startsWith('zh') ? card.linesZh : card.lines);
      for (const required of lines) if (!record?.text.includes(required)) fail(scope, `${card.id} missing ${required}: ${record?.text}`);
    }
  }
  const roadmap = state.records.filter((record) => record.id.startsWith('roadmap-'));
  if (width >= 600 && (roadmap.length !== 7 || roadmap.some((record) => record.state !== 'implemented'))) {
    fail(scope, `roadmap states=${roadmap.map((record) => `${record.id}:${record.state}`).join(',')}`);
  }
  const final = state.records.find((record) => record.id === 'recap-final');
  if (state.phase < FINAL_PHASE) {
    if (final?.state !== 'waiting' || final.value !== 'consumer=pending') fail(scope, `premature recap consumer=${final?.state} ${final?.value}`);
  } else {
    if (state.records.some((record) => record.highlighted)) fail(scope, 'stale current highlight at final phase');
    for (const record of state.records) {
      if (record.paint === state.accentPaint || record.stroke === state.accentPaint) fail(scope, `${record.id} retains current blue at final phase`);
    }
    if (final?.state !== 'complete' || final.value !== 'packedKiB=96;preparedTensors=6;outputShape=[1,256];input=StandardCombineInput;consumer=StandardDispatcher.combine;result=modelForward') {
      fail(scope, `recap consumer=${final?.state} ${final?.value}`);
    }
    const terminal = scope.startsWith('zh') ? '模型' : 'model';
    for (const required of ['StandardCombineInput', 'StandardDispatcher.combine', '[1,256]', 'hidden states', '96 KiB', terminal]) {
      if (!state.visibleText.includes(required)) fail(scope, `final missing ${required}`);
    }
    if (state.visibleText.includes('96 KiB + six prepared tensors')) fail(scope, 'packed weights are double-counted in the final summary');
  }
}

async function stageEntry(lang, width, height, reduced = false, entry = 'direct') {
  const scope = `${lang}-${width}-${entry}${reduced ? '-reduced' : ''}`;
  const page = await browser.tab({ width, height, mobile: width < 600, reducedMotion: reduced });
  const states = [];
  const signatures = new Set();
  try {
    const initialStep = entry === 'previous' ? STEP - 1 : STEP;
    await page.goto(`${BASE}?step=${initialStep}`);
    await page.evaluate(`localStorage.setItem('lang','${lang}'); localStorage.setItem('deep','0')`);
    await page.goto(`${BASE}?step=${initialStep}`);
    await sleep(800);
    await waitFor(page, `document.querySelector('figure.viz')?.dataset.animationStep === '${initialStep - 1}'`);
    if (entry === 'previous') {
      await page.press('ArrowRight');
      await waitFor(page, `document.querySelector('figure.viz')?.dataset.animationStep === '${STEP - 1}' && document.querySelector('.counter')?.textContent.includes('${EXPECTED_COUNTER}')`);
    }
    const seen = new Set();
    const started = Date.now();
    while (Date.now() - started < 40000) {
      let state = await page.evaluate(stateExpression);
      if (!state) throw new Error('missing figure');
      if (!seen.has(state.phase)) {
        await sleep(600);
        if (NEGATIVE) await page.evaluate(`(() => {
          if (${STEP} === 1) {
            for (const el of document.querySelectorAll('[data-record="w13"] text')) {
              if (el.textContent.includes('65,536 B')) el.textContent = el.textContent.replace('65,536 B', '65,999 B');
            }
          } else if (${STEP} === 2) {
            for (const el of document.querySelectorAll('[data-record="route-linear"] text')) {
              if (el.textContent.includes('Fp8LinearMethod')) el.textContent = el.textContent.replace('Fp8LinearMethod', 'W4AFp8MoEMethod');
            }
          } else if (${STEP} === 3) {
            for (const el of document.querySelectorAll('[data-record="w13_weight"] text')) {
              if (el.textContent.includes('[2,256,128]')) el.textContent = el.textContent.replace('[2,256,128]', '[2,256,999]');
            }
          } else if (${STEP} === 4) {
            for (const el of document.querySelectorAll('[data-record="loaded-w13-weight"] text')) {
              if (el.textContent.includes('[2,256,128]')) el.textContent = el.textContent.replace('[2,256,128]', '[2,256,999]');
            }
          } else if (${STEP} === 5) {
            for (const el of document.querySelectorAll('[data-record="process-w13-input-scale"] text')) {
              if (el.textContent.includes('max = 0.75')) el.textContent = el.textContent.replace('max = 0.75', 'max = 0.99');
            }
          } else if (${STEP} === 6) {
            for (const el of document.querySelectorAll('[data-record="apply-gate-up"] text')) {
              if (el.textContent.includes('[2,256]')) el.textContent = el.textContent.replaceAll('[2,256]', '[2,999]');
            }
          } else {
            for (const el of document.querySelectorAll('[data-record="recap-apply"] text')) {
              el.textContent = el.textContent.replace('0.25', '0.99').replace('.25', '.99');
            }
          }
        })()`);
        state = await page.evaluate(stateExpression);
        seen.add(state.phase);
        states.push(state);
        signatures.add(state.mechanism.map((item) => `${item.kind}:${item.id}:${item.state}:${item.value}:${item.highlighted}:${item.text}`).join('|'));
        if (state.counter !== EXPECTED_COUNTER) fail(scope, `counter ${state.counter}`);
        if (state.aria !== state.captionText) fail(scope, `ARIA/caption mismatch phase ${state.phase}`);
        for (const item of state.overflow) fail(scope, `phase ${state.phase} overflow ${JSON.stringify(item)}`);
        for (const item of state.overlaps) fail(scope, `phase ${state.phase} overlap ${JSON.stringify(item)}`);
        for (const name of state.undefinedVars) fail(scope, `undefined colour ${name}`);
        if (state.documentOverflow > 1 || state.captionOverflow > 1) fail(scope, `page=${state.documentOverflow} caption=${state.captionOverflow}`);
        if (state.minFont < 10) fail(scope, `phase ${state.phase} font ${state.minFont}`);
        if (width < 600 && (state.controlsBottom > height + 1 || state.counterBottom > height + 1)) {
          fail(scope, `controls below viewport controls=${state.controlsBottom} counter=${state.counterBottom} height=${height}`);
        }
        if (STEP === 1) checkPayloadStep(scope, state, width);
        else if (STEP === 2) checkConfigStep(scope, state, width);
        else if (STEP === 3) checkCreateStep(scope, state, width);
        else if (STEP === 4) checkProcessStep(scope, state, width);
        else if (STEP === 5) checkInputStep(scope, state, width);
        else if (STEP === 6) checkApplyStep(scope, state, width);
        else checkRecapStep(scope, state, width);
        for (const record of state.records.filter((item) => item.highlighted)) {
          if (record.paint !== state.accentPaint) fail(scope, `${record.id} current-field paint=${record.paint}, expected ${state.accentPaint}`);
        }
        if ((lang === 'en' && width === 1440) || (lang === 'zh' && width === 390)) {
          writeFileSync(`${OUT}s${STEP}-${scope}-p${state.phase}.png`, await page.screenshot());
        }
      }
      if (reduced ? seen.has(FINAL_PHASE) : seen.size === FINAL_PHASE + 1) break;
      await sleep(100);
    }
    if (!seen.has(FINAL_PHASE)) fail(scope, `saw phases ${[...seen]}, missing ${FINAL_PHASE}`);
    if (reduced && states.length !== 1) fail(scope, `reduced motion states=${states.length}`);
    stageEntries.push({ scope, lang, width, height, reduced, states, mechanismChanges: signatures.size });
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
    await sleep(800);
    await waitFor(page, `(() => { const f = document.querySelector('figure.viz'); return f && f.dataset.animationPhase === f.dataset.animationFinalPhase; })()`);
    await page.press('D');
    await waitFor(page, `document.querySelector('#deep-panel')?.open === true`);
    await sleep(500);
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
      const visibleBody = body.cloneNode(true);
      visibleBody.querySelectorAll('.katex-mathml').forEach((el) => el.remove());
      return {
        expanded: document.querySelector('button.deep')?.getAttribute('aria-expanded'), open: panel.open,
        focusInside: panel.contains(document.activeElement), bodyOverflow: body.scrollWidth - body.clientWidth,
        documentOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        formulaOverflow, mathOverflow, mathCount: mathNodes.length, tableOverflow,
        rawMath: visibleBody.textContent.includes('$$'), katexErrors: body.querySelectorAll('.katex-error').length,
        minStageFont: Math.min(...figures), captionOverflow: caption.scrollHeight - caption.clientHeight,
        heading: body.querySelector('h2')?.textContent, counter: document.querySelector('.counter')?.textContent.replace(/\\s+/g, ' ').trim(),
        text: visibleBody.textContent.replace(/\\s+/g, ' ').trim(),
      };
    })()`);
    if (record.expanded !== 'true' || !record.open || !record.focusInside) fail(scope, 'drawer identity or focus failed');
    const expectedHeading = lang === 'zh' ? `第 ${STEP} 步` : `Step ${STEP}`;
    if (record.counter !== EXPECTED_COUNTER || !record.heading?.includes(expectedHeading)) fail(scope, `wrong drawer step: ${record.counter} ${record.heading}`);
    if (record.bodyOverflow > 1 || record.documentOverflow > 1 || record.captionOverflow > 1) fail(scope, `drawer overflow body=${record.bodyOverflow} page=${record.documentOverflow} caption=${record.captionOverflow}`);
    if (!record.mathCount || record.formulaOverflow.some((n) => n > 1) || record.mathOverflow.some((n) => n > 1) || record.tableOverflow.some((n) => n > 1)) fail(scope, 'formula or table overflow');
    if (record.rawMath || record.katexErrors) fail(scope, 'raw math or KaTeX error');
    if (record.minStageFont < 10) fail(scope, `drawer-open stage font ${record.minStageFont}`);
    const deepRequired = STEP === 1
      ? ['W4AFp8', '262,144', '98,304', 'base_config.py']
      : STEP === 2
        ? ['W4AFp8', 'from_config', 'LinearBase', 'FusedMoE', 'Fp8LinearMethod', 'W4AFp8MoEMethod', 'dynamic', 'static', 'w4afp8.py:77-91', 'base_config.py:278-291']
        : STEP === 3
          ? ['create_weights', 'w13_weight', 'w2_weight', 'w13_weight_scale_inv', 'w2_input_scale', 'torch.empty', 'torch.zeros', 'torch.ones', 'layer.py:642-655', 'loader.py:1134-1169']
          : STEP === 4
            ? ['model.load_weights', 'w13_weight_scale_inv', 'w2_weight_scale_inv', 'w13_weight', 'w2_weight', 'interleave_scales', 'loader.py:1134-1169', 'w4afp8.py:257-270']
            : STEP === 5
              ? ['w13_input_scale', 'w2_input_scale', '0.75', '0.5', lang === 'zh' ? '图外推导' : 'Derived', 'w4afp8.py:271-284']
              : STEP === 6
                ? ['cutlass_w4a8_moe', 'topk_ids', 'topk_weights', '[2,128]', '[1,256]', 'StandardDispatchOutput', 'StandardCombineInput', 'StandardDispatcher.combine', 'w4afp8.py:302-338', 'cutlass_w4a8_moe.py:201-247', 'standard.py:298-316']
                : ['W4AFp8', '96 KiB', lang === 'zh' ? '六份备好的张量' : 'six prepared tensors', 'StandardCombineInput', 'StandardDispatcher.combine', '[1,256]', 'w4afp8.py:77-105', 'loader.py:1134-1169', 'cutlass_w4a8_moe.py:126-182', 'standard.py:298-316'];
    for (const required of deepRequired) {
      if (!record.text.includes(required)) fail(scope, `deep missing ${required}`);
    }
    if (STEP === 6) {
      const nextStep = lang === 'zh' ? '第 7 步' : 'Step 7';
      if (!record.text.includes(nextStep)) fail(scope, `Step 6 deep Next does not name ${nextStep}`);
      if (record.text.includes('links no later tutorial step') || record.text.includes('没有链接后续教程步骤')) fail(scope, 'stale unlinked Step 6 ending');
    }
    if (/\|\s*(dynamic|static)\s*\|/.test(record.text)) fail(scope, 'raw Markdown pipe leaked outside the symbol table');
    if (!record.text.includes(lang === 'zh' ? '不在本步深入展开' : 'Not expanded in this deep dive')) fail(scope, 'deep scope boundary missing');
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
    { lang: 'en', width: 1440, height: 900 }, { lang: 'zh', width: 1440, height: 900 },
    { lang: 'zh', width: 360, height: 844 }, { lang: 'zh', width: 390, height: 844 }, { lang: 'zh', width: 430, height: 844 },
    { lang: 'en', width: 360, height: 844 }, { lang: 'en', width: 390, height: 844 }, { lang: 'en', width: 430, height: 844 },
    { lang: 'en', width: 1440, height: 900, reduced: true }, { lang: 'zh', width: 390, height: 844, reduced: true },
  ];
  for (const config of configs) await stageEntry(config.lang, config.width, config.height, !!config.reduced);
  if (STEP > 1) {
    const previousConfigs = [
      { lang: 'en', width: 1440, height: 900 }, { lang: 'en', width: 390, height: 844 },
      { lang: 'zh', width: 1440, height: 900 }, { lang: 'zh', width: 390, height: 844 },
    ];
    for (const config of previousConfigs) await stageEntry(config.lang, config.width, config.height, false, 'previous');
  }
  for (const lang of ['en', 'zh']) for (const width of [1440, 360, 390, 430]) await deepEntry(lang, width, width === 1440 ? 900 : 844);
} finally {
  await browser.close();
}

const stageStateCount = stageEntries.reduce((sum, entry) => sum + entry.states.length, 0);
const report = {
  base: BASE, capturedAt: new Date().toISOString(), step: STEP, totalSteps: TOTAL_STEPS,
  stageEntryCount: stageEntries.length, stageStateCount,
  reducedStates: stageEntries.filter((entry) => entry.reduced).reduce((sum, entry) => sum + entry.states.length, 0),
  deepEntryCount: deepEntries.length,
  census: { M: stageEntries.every((entry) => entry.reduced || entry.mechanismChanges === FINAL_PHASE + 1) ? 1 : 0, S: 0, F: 0, X: stageEntries.some((entry) => !entry.reduced && entry.mechanismChanges !== FINAL_PHASE + 1) ? 1 : 0, H: 1 },
  minDesktopFont: Math.min(...stageEntries.filter((entry) => entry.width === 1440).flatMap((entry) => entry.states.map((state) => state.minFont))),
  minPhoneFont: Math.min(...stageEntries.filter((entry) => entry.width < 600).flatMap((entry) => entry.states.map((state) => state.minFont))),
  maxPhoneControlsBottom: Math.max(...stageEntries.filter((entry) => entry.width < 600).flatMap((entry) => entry.states.map((state) => state.controlsBottom))),
  stageEntries, deepEntries, failures,
};
writeFileSync(`${OUT}report-s${STEP}.json`, JSON.stringify(report, null, 2));
console.log(JSON.stringify({ stageEntries: stageEntries.length, stageStateCount, reducedStates: report.reducedStates, deepEntries: deepEntries.length, census: report.census, minDesktopFont: report.minDesktopFont, minPhoneFont: report.minPhoneFont, maxPhoneControlsBottom: report.maxPhoneControlsBottom, failures }, null, 2));
if (failures.length) process.exitCode = 1;
