import { mkdirSync, writeFileSync } from 'node:fs';
import { launch, sleep } from './lib/browser.mjs';

const BASE = process.env.BASE || 'http://localhost:5124/learning-sglang/ml-sys/ch/51-w4afp8-lifecycle/';
const STEP = Number(process.env.STEP || 1);
if (![1, 2, 3].includes(STEP)) throw new Error('STEP must be 1, 2 or 3');
const TOTAL_STEPS = 3;
const OUT = (process.env.OUT || new URL(`../.bot/out/ml51-step${STEP}-audit/`, import.meta.url).pathname).replace(/\/?$/, '/');
const NEGATIVE = process.env.NEGATIVE === '1';
const FINAL_PHASE = STEP === 3 ? 7 : 4;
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
  if (roadmap.length !== 6 || roadmap.filter((record) => record.state === 'implemented').length !== 1 || roadmap.filter((record) => record.state === 'planned').length !== 5) {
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
  if (roadmap.length !== 6 || roadmap.filter((record) => record.state === 'implemented').length !== 2 || roadmap.filter((record) => record.state === 'planned').length !== 4) {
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
  if (roadmap.length !== 6 || roadmap.filter((record) => record.state === 'implemented').length !== 3 || roadmap.filter((record) => record.state === 'planned').length !== 3) {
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
          } else {
            for (const el of document.querySelectorAll('[data-record="w13_weight"] text')) {
              if (el.textContent.includes('[2,256,128]')) el.textContent = el.textContent.replace('[2,256,128]', '[2,256,999]');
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
        else checkCreateStep(scope, state, width);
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
        : ['create_weights', 'w13_weight', 'w2_weight', 'w13_weight_scale_inv', 'w2_input_scale', 'torch.empty', 'torch.zeros', 'torch.ones', 'layer.py:642-655', 'loader.py:1134-1169'];
    for (const required of deepRequired) {
      if (!record.text.includes(required)) fail(scope, `deep missing ${required}`);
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
