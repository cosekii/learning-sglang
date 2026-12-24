import { mkdirSync, writeFileSync } from 'node:fs';
import { launch, sleep } from './lib/browser.mjs';

const STEP = Number(process.env.STEP || 1);
const BASE = process.env.BASE || 'http://localhost:5130/learning-sglang/ml-sys/ch/54-unsloth-dynamic-loading/';
const PREVIOUS = process.env.PREVIOUS || 'http://localhost:5130/learning-sglang/ml-sys/ch/53-bitsandbytes-loading/';
const OUT = (process.env.OUT || new URL(`../.bot/out/ml54-step${STEP}-audit/`, import.meta.url).pathname).replace(/\/?$/, '/');
const NEGATIVE = process.env.NEGATIVE === '1';
const TOTAL = 5;
const COUNTER = `0${STEP} / 0${TOTAL}`;
const PAGE = `${BASE}?step=${STEP}`;
const FINAL_PHASE = STEP === 5 ? 8 : STEP === 4 ? 9 : STEP === 3 ? 8 : 7;
mkdirSync(OUT, { recursive: true });
let browser = await launch({ port: 0 });
const failures = [];
const stageEntries = [];
const deepEntries = [];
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
  const mechanism = [...fig.querySelectorAll('[data-mech][data-at]')].map((el) => ({
    kind: el.getAttribute('data-mech'), id: el.getAttribute('data-record'), at: +el.getAttribute('data-at'),
    state: el.getAttribute('data-state'), value: el.getAttribute('data-values'),
    highlighted: el.classList.contains('current-field'), text: visibleRecordText(el),
    rectFill: el.querySelector(':scope > rect') ? getComputedStyle(el.querySelector(':scope > rect')).fill : null,
    rectStroke: el.querySelector(':scope > rect') ? getComputedStyle(el.querySelector(':scope > rect')).stroke : null,
    rectWidth: el.querySelector(':scope > rect') ? Number(el.querySelector(':scope > rect').getAttribute('width')) : null,
    hasSummaryMarker: !!el.querySelector('[data-summary-marker]'),
  }));
  const roadmap = [...fig.querySelectorAll('[data-record^="roadmap-"]')].map((el) => ({
    id: el.getAttribute('data-record'), state: el.getAttribute('data-state'), value: el.getAttribute('data-values'),
  }));
  const probe = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
  probe.style.fill = 'var(--accent)'; svg.appendChild(probe);
  const accentPaint = getComputedStyle(probe).fill;
  probe.style.fill = 'var(--eos)';
  const wrongPaint = getComputedStyle(probe).fill;
  probe.style.fill = 'var(--gen)';
  const sourcePaint = getComputedStyle(probe).fill;
  probe.style.fill = 'var(--fg)';
  const currentPaint = getComputedStyle(probe).fill;
  probe.remove();
  const vars = new Set();
  for (const el of svg.querySelectorAll('*')) for (const name of ['fill', 'stroke']) {
    const match = (el.getAttribute(name) || '').match(/var\\((--[^,)]+)\\)/);
    if (match) vars.add(match[1]);
  }
  const undefinedVars = [...vars].filter((name) => !getComputedStyle(svg).getPropertyValue(name).trim());
  const loopVisible = [...svg.querySelectorAll('text')].filter(shown).some((el) => /^(loops|循环)$/.test(el.textContent.trim()));
  const controls = document.querySelector('.controls')?.getBoundingClientRect();
  const counter = document.querySelector('.counter')?.getBoundingClientRect();
  const captionEl = document.querySelector('.caption');
  return {
    phase: +fig.dataset.animationPhase, finalPhase: +fig.dataset.animationFinalPhase,
    counter: document.querySelector('.counter')?.textContent.replace(/\\s+/g, ' ').trim(),
    aria: svg.getAttribute('aria-label'), captionText: captionEl?.textContent.replace(/\\s+/g, ' ').trim(),
    captionOverflow: captionEl ? captionEl.scrollHeight - captionEl.clientHeight : null,
    visibleText: texts.map((r) => r.text).join(' | '), minFont: texts.length ? Math.min(...texts.map((r) => r.size)) : null,
    overflow, overlaps, undefinedVars, mechanism, roadmap, accentPaint, wrongPaint, sourcePaint, currentPaint, loopVisible,
    sourceValuePaints: [...svg.querySelectorAll('[data-speed-decode],[data-speed-overall],[data-accuracy-score]')].filter(shown).map((el) => ({
      id: el.getAttribute('data-speed-decode') || el.getAttribute('data-speed-overall') || el.getAttribute('data-accuracy-score'), fill: getComputedStyle(el).fill,
    })),
    derivedValuePaints: [...svg.querySelectorAll('[data-derived-group] text')].filter(shown).map((el) => ({ text: el.textContent.trim(), fill: getComputedStyle(el).fill })),
    legendSwatches: [...svg.querySelectorAll('[data-legend]')].filter(shown).map((el) => ({ kind: el.getAttribute('data-legend'), fill: getComputedStyle(el).fill })),
    panelStrokes: [...svg.querySelectorAll('[data-speed-panel],[data-accuracy-panel]')].map((el) => ({ id: el.getAttribute('data-speed-panel') || el.getAttribute('data-accuracy-panel'), stroke: getComputedStyle(el).stroke })),
    accuracyMarkers: [...svg.querySelectorAll('[data-accuracy-marker]')].filter(shown).map((el) => ({
      id: el.getAttribute('data-accuracy-marker'), offset: Number(el.getAttribute('data-offset')), fill: getComputedStyle(el).fill,
    })),
    handoffPaint: svg.querySelector('[data-summary-marker="speed-handoff"]') ? getComputedStyle(svg.querySelector('[data-summary-marker="speed-handoff"]')).fill : null,
    actionPaint: svg.querySelector('[data-action-swatch]') ? getComputedStyle(svg.querySelector('[data-action-swatch]')).fill : null,
    rowIds: [...svg.querySelectorAll('[data-packed-row]')].map((el) => +el.getAttribute('data-packed-row')),
    qkvParts: [...svg.querySelectorAll('[data-qkv-part]')].map((el) => ({
      id: el.getAttribute('data-qkv-part'), transform: getComputedStyle(el).transform,
      x: el.querySelector('rect')?.getBoundingClientRect().left,
    })),
    renameWeight: (() => { const el = svg.querySelector('[data-rename-weight]'); return el ? { text: el.textContent.trim(), x: el.getBoundingClientRect().left } : null; })(),
    pixelToken: (() => { const el = svg.querySelector('[data-pixel-token]'); return el ? { x: el.getBoundingClientRect().left, attributeX: el.getAttribute('x') } : null; })(),
    weightRead: svg.querySelector('[data-weight-read]')?.textContent.trim() || null,
    featureState: svg.querySelector('[data-feature-state]')?.textContent.trim() || null,
    towerConstruction: svg.querySelector('[data-tower-construction]')?.textContent.trim() || null,
    reducedMotion: matchMedia('(prefers-reduced-motion: reduce)').matches,
    documentOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    controlsBottom: controls?.bottom, counterBottom: counter?.bottom,
    svgHeight: sr.height, documentHeight: document.documentElement.scrollHeight, viewportHeight: innerHeight,
  };
})()`;
new Function(stateExpression);

function checkState(scope, state, lang, width) {
  if (state.counter !== COUNTER) fail(scope, `counter=${state.counter}, expected ${COUNTER}`);
  if (state.aria !== state.captionText) fail(scope, `ARIA/caption mismatch: ${state.aria} vs ${state.captionText}`);
  for (const item of state.overflow) fail(scope, `phase ${state.phase} overflow ${JSON.stringify(item)}`);
  for (const item of state.overlaps) fail(scope, `phase ${state.phase} overlap ${JSON.stringify(item)}`);
  for (const name of state.undefinedVars) fail(scope, `undefined colour ${name}`);
  if (state.documentOverflow > 1 || state.captionOverflow > 1) fail(scope, `page=${state.documentOverflow} caption=${state.captionOverflow}`);
  if (state.minFont < 10) fail(scope, `phase ${state.phase} font=${state.minFont}`);
  if (state.reducedMotion && state.loopVisible) fail(scope, 'reduced motion shows a loop badge');
  if (!state.reducedMotion && !state.loopVisible) fail(scope, 'animated entry has no loop badge');
  if (width < 600 && (state.controlsBottom > 845 || state.counterBottom > 845)) fail(scope, `controls below viewport: ${state.controlsBottom}/${state.counterBottom}`);
  for (const record of state.mechanism) {
    const expected = state.phase < record.at ? 'waiting' : state.phase === record.at && state.phase < state.finalPhase ? 'current' : 'complete';
    if (record.state !== expected) fail(scope, `${record.id} phase ${state.phase} state=${record.state}, expected ${expected}`);
    const highlighted = state.phase === record.at && state.phase < state.finalPhase;
    if (record.highlighted !== highlighted) fail(scope, `${record.id} phase ${state.phase} highlight=${record.highlighted}, expected ${highlighted}`);
    if (record.highlighted && !record.text) fail(scope, `${record.id} phase ${state.phase} has no settled visible text`);
    if (state.phase < record.at && record.value !== 'pending') fail(scope, `${record.id} phase ${state.phase} leaked future values`);
    if (state.phase >= record.at && record.value === 'pending') fail(scope, `${record.id} phase ${state.phase} kept pending values`);
    if (record.kind === 'memory-comparison' && record.highlighted && record.rectFill === state.accentPaint) fail(scope, 'comparison has accent text on accent background');
    if (STEP === 2 && (record.id === 'old-gate' || record.id === 'old-up') && state.phase >= record.at && record.rectStroke !== state.wrongPaint) {
      fail(scope, `${record.id} phase ${state.phase} changed old-slice colour to ${record.rectStroke}`);
    }
    if (record.at > state.finalPhase) fail(scope, `${record.id} at ${record.at} exceeds final ${state.finalPhase}`);
  }
  if (STEP === 3) {
    for (const part of state.qkvParts) {
      const joined = part.transform !== 'none' && !/^matrix\(1, 0, 0, 1, 0, 0\)$/.test(part.transform);
      if (state.phase < 4 && joined) fail(scope, `${part.id} joined before phase 4: ${part.transform}`);
      if (state.phase >= 4 && !joined) fail(scope, `${part.id} did not join in phase 4: ${part.transform}`);
    }
    if (state.qkvParts.length !== 3) fail(scope, `QKV card count=${state.qkvParts.length}`);
    if (state.phase < 5 && state.renameWeight?.text !== 'name = out_proj' && state.renameWeight?.text !== 'out_proj.weight') fail(scope, `wrong early weight name ${state.renameWeight?.text}`);
    if (state.phase >= 5 && state.renameWeight?.text !== 'name = proj' && state.renameWeight?.text !== 'proj.weight') fail(scope, `weight did not rename ${state.renameWeight?.text}`);
    const expectedPixelX = state.phase >= 6 ? (width < 600 ? 160 : 166) : (width < 600 ? 20 : 36);
    if (state.pixelToken?.attributeX !== String(expectedPixelX)) fail(scope, `pixel x=${state.pixelToken?.attributeX}, expected ${expectedPixelX}`);
    if (state.phase >= 7 && state.weightRead !== 'VisionAttention: READ qkv_proj + proj') fail(scope, `weight-read state=${state.weightRead}`);
    if (state.phase < 7 && state.weightRead !== 'VisionAttention: waiting') fail(scope, `early weight-read state=${state.weightRead}`);
    if (state.phase < 8 && state.featureState) fail(scope, `features leaked early=${state.featureState}`);
    if (state.phase >= 8 && (!state.featureState || !/image features|图片特征/i.test(state.featureState))) fail(scope, `features missing=${state.featureState}`);
  }
  if (STEP === 4 || STEP === 5) {
    for (const item of state.sourceValuePaints) if (item.fill !== state.sourcePaint) fail(scope, `${item.id} source paint=${item.fill}, expected ${state.sourcePaint}`);
    for (const item of state.derivedValuePaints) if (item.fill !== state.accentPaint) fail(scope, `derived paint=${item.fill} for ${item.text}`);
    const expectedSwatches = state.phase === 0 ? [] : (STEP === 4 ? state.phase === 1 : state.phase < 3) ? ['article'] : ['article', 'derived'];
    if (state.legendSwatches.map((item) => item.kind).join(',') !== expectedSwatches.join(',')) {
      fail(scope, `legend=${state.legendSwatches.map((item) => item.kind).join(',')}, expected ${expectedSwatches.join(',')}`);
    }
    for (const item of state.legendSwatches) {
      const expected = item.kind === 'article' ? state.sourcePaint : state.accentPaint;
      if (item.fill !== expected) fail(scope, `${item.kind} legend paint=${item.fill}, expected ${expected}`);
    }
    if (state.phase < state.finalPhase && state.actionPaint !== state.currentPaint) fail(scope, `action paint=${state.actionPaint}, expected ${state.currentPaint}`);
    if (state.phase === state.finalPhase && state.actionPaint !== null) fail(scope, 'final action swatch leaked');
    if (state.panelStrokes.some((item) => item.stroke === state.accentPaint)) fail(scope, 'current panel uses derived-value blue');
    if (state.phase > 0 && state.phase < state.finalPhase && (STEP === 4 || state.phase <= 6)
      && !state.panelStrokes.some((item) => item.stroke === state.currentPaint)) {
      fail(scope, 'current panel has no neutral outline');
    }
    const expectedSourceValues = STEP === 4 ? 18 : 6;
    if (state.phase === state.finalPhase && state.sourceValuePaints.length !== expectedSourceValues) fail(scope, `source value count=${state.sourceValuePaints.length}, expected ${expectedSourceValues}`);
    if (STEP === 4 && state.phase === state.finalPhase && state.handoffPaint !== state.currentPaint) fail(scope, `handoff paint=${state.handoffPaint}, expected ${state.currentPaint}`);
    if (STEP === 5) for (const marker of state.accuracyMarkers) if (marker.fill !== state.sourcePaint) fail(scope, `${marker.id} marker paint=${marker.fill}, expected ${state.sourcePaint}`);
  }
  if (state.phase === state.finalPhase) {
    if (state.mechanism.some((record) => record.highlighted)) fail(scope, 'stale final highlight');
    if (STEP === 1) {
      const values = ['memoryGB=7.27', 'memoryGB=2.86', 'memoryGB=3.17', 'extraGB=0.31', 'savedGB=4.1', 'savedPercent=56',
        'extraSkips=model.layers.1.mlp,model.layers.3.mlp,model.layers.30.mlp', 'count=7', 'method=UnquantizedLinearMethod', 'next=gate_up-offsets'];
      for (const required of values) if (!state.mechanism.some((record) => record.value?.includes(required))) fail(scope, `missing final value ${required}`);
      for (const required of ['0.31', '4.10', '56%']) if (!state.visibleText.includes(required)) fail(scope, `missing final text ${required}`);
      if (!state.visibleText.includes(lang === 'zh' ? '其他 linear 层' : 'other linear layers')) fail(scope, 'missing linear-layer scope');
      const viewportRequired = width < 600
        ? ['lm_head', 'merger', 'multi_modal_projector', 'modality_projection', 'model.layers.{1,3,30}.mlp']
        : ['PHI-4-MINI-INSTRUCT', 'PHI-4-MINI-INSTRUCT-BNB-4BIT', 'PHI-4-MINI-INSTRUCT-UNSLOTH-BNB-4BIT',
          'model.layers.1.mlp', 'model.layers.3.mlp', 'model.layers.30.mlp', lang === 'zh' ? '3 图片 → 数字' : '3 IMAGE → numbers'];
      for (const required of viewportRequired) if (!state.visibleText.includes(required)) fail(scope, `missing viewport text ${required}`);
      if (!state.mechanism.find((record) => record.id === 'cost-handoff')?.hasSummaryMarker) fail(scope, 'cost handoff has no accent marker');
      const widths = width < 600
        ? { 'memory-original': 181.75, 'memory-bnb': 71.5, 'memory-dynamic': 79.25 }
        : { 'memory-original': 290.8, 'memory-bnb': 114.4, 'memory-dynamic': 126.8 };
      for (const [id, expected] of Object.entries(widths)) {
        const actual = state.mechanism.find((record) => record.id === id)?.rectWidth;
        if (Math.abs(actual - expected) > 0.001) fail(scope, `${id} width=${actual}, expected ${expected}`);
      }
    } else if (STEP === 2) {
      const oldGate = state.mechanism.find((record) => record.id === 'old-gate');
      const oldUp = state.mechanism.find((record) => record.id === 'old-up');
      const expectedOldGate = 'rule=logical-as-packed;call=1;sourceOwner=gate;sourceStart=0;sourceSize=4;destinationStart=0;destinationSize=4';
      const expectedOldUp = 'rule=logical-as-packed;call=2;sourceOwner=gate;sourceStart=4;sourceSize=4;destinationOwner=up;destinationStart=4;destinationSize=4;finalGate=qweight[0:8];finalUp=EMPTY;emptyRows=8';
      if (oldGate?.value !== expectedOldGate) fail(scope, `old-gate record=${oldGate?.value}`);
      if (oldUp?.value !== expectedOldUp) fail(scope, `old-up record=${oldUp?.value}`);
      const values = ['shape=8,4', 'outputSizes=4,4', 'logicalValues=32', 'packFactor=2', 'constructed=true',
        'quantStateCount=1', 'packedRows=16', 'bnbShardOffsets=0,16', 'sourceOwner=gate', 'destinationOwner=up',
        'finalGate=qweight[0:8]', 'finalUp=EMPTY', 'emptyRows=8',
        'packedRowsPerLogicalRow=2', 'gateStart=0', 'gateSize=8', 'upStart=8', 'upSize=8',
        'slice=qweight[0:16]', 'matmulCount=1', 'shape0=8', 'outputColumns=0:8', 'consumer=SiluAndMul', 'downstream=down_proj'];
      for (const required of values) if (!state.mechanism.some((record) => record.value?.includes(required))) fail(scope, `missing final value ${required}`);
      const requiredText = ['32', '16', '[0:8]', '[8:16]', '[0:4]', '[4:8]', '8×4÷2=16', 'EMPTY', 'SiluAndMul', 'down_proj', 'out[:,0:8]', 'QuantState',
        lang === 'zh' ? '源码重放' : 'source replay', lang === 'zh' ? '当前规则' : 'CURRENT'];
      for (const required of requiredText) if (!state.visibleText.includes(required)) fail(scope, `missing final text ${required}`);
      if (state.visibleText.includes(lang === 'zh' ? '规划第 2 步' : 'Planned Step 2')) fail(scope, 'stale planned Step 2 handoff');
      if (!state.mechanism.find((record) => record.id === 'gateup-apply')?.hasSummaryMarker) fail(scope, 'apply handoff has no accent marker');
      const expectedRows = Array.from({ length: 16 }, (_, index) => index);
      if (state.rowIds.length !== 32 || expectedRows.some((id) => state.rowIds.filter((value) => value === id).length !== 2)) {
        fail(scope, `packed row IDs=${JSON.stringify(state.rowIds)}`);
      }
      const widths = width < 600
        ? { 'old-gate': 64, 'old-up': 64, 'new-gate': 124, 'new-up': 124 }
        : { 'old-gate': 100, 'old-up': 100, 'new-gate': 196, 'new-up': 196 };
      for (const [id, expected] of Object.entries(widths)) {
        const actual = state.mechanism.find((record) => record.id === id)?.rectWidth;
        if (Math.abs(actual - expected) > 0.001) fail(scope, `${id} width=${actual}, expected ${expected}`);
      }
    } else if (STEP === 3) {
      const values = [`checkpoint=${'unsloth/gemma-3-4b-it-unsloth-bnb-4bit'}`,
        'revision=316726ca0bd24aa323bfaf86e8a379ee1176d1fe', 'shape=1152,1152', 'dtype=BF16', 'constructed=false',
        'tower=SiglipVisionModel', 'quantConfigForwarded=true', 'prefix=vision_tower', 'visionLayers=27',
        'selfAttnSkipPrefixes=27', 'mlpSkipPrefixes=27', 'visionSkipPrefixes=54', 'blanketTowerSkip=false',
        'method=UnquantizedLinearMethod', 'covers=qkv_proj,proj,fc1,fc2', 'destination=qkv_proj',
        'destinationShape=3456,1152', 'rowArithmetic=3×1152=3456', 'motion=three-existing-cards-join', 'lookup=params_dict',
        'loader=default_weight_loader', 'consumer=VisionAttention.proj', 'motion=same-name-object-changes', 'input=raw pixels',
        'motion=one-pixel-moves', 'weightsRead=qkv_proj,proj', 'reader=VisionAttention', 'state=READ',
        'producer=SigLIP', 'output=image features', 'laterModules=not-expanded'];
      for (const required of values) if (!state.mechanism.some((record) => record.value?.includes(required))) fail(scope, `missing final value ${required}`);
      const requiredText = ['1152,1152', '3456,1152', '27 self_attn + 27 MLP = 54', 'UnquantizedLinearMethod',
        'qkv_proj', 'out_proj', 'default_weight_loader', 'VisionAttention',
        lang === 'zh' ? '图片特征' : width < 600 ? 'image features' : 'IMAGE FEATURES',
        lang === 'zh' ? '原始像素' : width < 600 ? 'raw pixels' : 'RAW PIXELS'];
      for (const required of requiredText) if (!state.visibleText.includes(required)) fail(scope, `missing final text ${required}`);
      for (const outOfScope of ['multi_modal_projector', 'input_embeds', 'Gemma3ForCausalLM', 'mm_input_projection_weight']) {
        if (state.visibleText.includes(outOfScope)) fail(scope, `out-of-scope consumer leaked ${outOfScope}`);
      }
      if (!state.mechanism.find((record) => record.id === 'gemma-features')?.hasSummaryMarker) fail(scope, 'Gemma features have no accent marker');
      if (state.visibleText.includes(lang === 'zh' ? '3 图片 → 数字 · 待做' : '3 IMAGE → numbers · planned')) fail(scope, 'stale planned Step 3');
    } else if (STEP === 4) {
      const values = [
        'columns=latencyMs,decodeThroughput,overallThroughput', 'runConfiguration=not-reported', 'sampleCounts=not-reported',
        'model=phi;original=8.11ms,123.36decodeTokenPerSecond;bnb=7.36ms,135.79decodeTokenPerSecond;dynamic=7.42ms,134.7decodeTokenPerSecond',
        'model=phi;dynamicMinusOriginalLatencyMs=-0.69;latencyDeltaPercent=-8.51;dynamicMinusOriginalDecode=11.34;dynamicLatencyFromThroughput=7.42',
        'model=phi;original=5495overallTokenPerSecond;bnb=5378overallTokenPerSecond;dynamic=5375overallTokenPerSecond',
        'model=phi;dynamicMinusOriginalOverall=-120;overallDeltaPercent=-2.18',
        'model=gemma;original=12.85ms,77.81decodeTokenPerSecond;bnb=12.87ms,77.72decodeTokenPerSecond;dynamic=13ms,76.92decodeTokenPerSecond',
        'model=gemma;dynamicMinusOriginalLatencyMs=0.15;latencyDeltaPercent=1.17;dynamicMinusOriginalDecode=-0.89;dynamicLatencyFromThroughput=13',
        'model=gemma;original=3816overallTokenPerSecond;bnb=3526overallTokenPerSecond;dynamic=3538overallTokenPerSecond',
        'model=gemma;dynamicMinusOriginalOverall=-278;overallDeltaPercent=-7.29',
        'recap=Phi-decode-faster,Gemma-decode-slower,both-overall-lower', 'next=public-accuracy-and-measurement-limits', 'status=ready',
      ];
      for (const required of values) if (!state.mechanism.some((record) => record.value?.includes(required))) fail(scope, `missing final value ${required}`);
      const requiredText = ['8.11', '7.36', '7.42', '123.36', '135.79', '134.70', '12.85', '12.87', '13.00', '77.81', '77.72', '76.92',
        '5495', '5378', '5375', '3816', '3526', '3538', '−0.69', '+11.34', '−120', '−2.18%', '+0.15', '−0.89', '−278', '−7.29%',
        '8.51%', '1.17%', '1000 ÷ 134.70 ≈ 7.42 ms', '1000 ÷ 76.92 ≈ 13.00 ms',
        lang === 'zh' ? '公开准确率' : 'public accuracy'];
      for (const required of requiredText) if (!state.visibleText.includes(required)) fail(scope, `missing final text ${required}`);
      const boundary = lang === 'zh'
        ? (width < 600 ? '配置和样本未报告' : '样本数未报告')
        : (width < 600 ? 'config/samples not reported' : 'sample counts not reported');
      if (!state.visibleText.includes(boundary)) fail(scope, `missing measurement boundary ${boundary}`);
      if (!state.mechanism.find((record) => record.id === 'speed-handoff')?.hasSummaryMarker) fail(scope, 'speed handoff has no accent marker');
      if (state.visibleText.includes('MMLU')) fail(scope, 'unexplained future MMLU term leaked');
    } else {
      const values = [
        'metric=MMLU', 'kind=public-multiple-choice-test', 'score=correct answers/total questions', 'axisMin=0.50', 'axisMax=0.70', 'higherIsBetter=true',
        'model=phi;original=0.658mmlu;bnb=0.611mmlu;dynamic=0.641mmlu', 'axis=0.50-0.70',
        'model=phi;dynamic=0.641;original=0.658;dynamicMinusOriginal=-0.017',
        'model=phi;dynamic=0.641;bnb=0.611;dynamicMinusBnb=0.03',
        'model=gemma;original=0.581mmlu;bnb=0.558mmlu;dynamic=0.564mmlu',
        'model=gemma;dynamic=0.564;original=0.581;dynamicMinusOriginal=-0.017',
        'model=gemma;dynamic=0.564;bnb=0.558;dynamicMinusBnb=0.006',
        'testSettings=not-reported', 'correctTotal=not-reported', 'repeatedRuns=not-reported', 'failedMissingAnswerRule=not-reported',
        'dynamicPhiMemoryGB=3.17', 'bnbPhiMemoryGB=2.86', 'originalPhiMemoryGB=7.27', 'phiDecode=faster', 'gemmaDecode=slower', 'bothOverall=lower',
        'mmluOrder=original>dynamic>BNB', 'chapterSteps=5', 'compareSeparately=true', 'nextChapterQuestion=none',
      ];
      for (const required of values) if (!state.mechanism.some((record) => record.value?.includes(required))) fail(scope, `missing final value ${required}`);
      const requiredText = ['0.658', '0.611', '0.641', '0.581', '0.558', '0.564', '−0.017', '+0.030', '+0.006', '0.50–0.70', '3.17 GB', '2.86', '7.27',
        lang === 'zh' ? (width < 600 ? '原版 > 动态 > BNB' : '未量化 > 动态版 > BNB') : (width < 600 ? 'orig > dyn > BNB' : 'original > dynamic > BNB'),
        lang === 'zh' ? (width < 600 ? '失败/缺失计数' : '失败或缺失答案如何计数') : width < 600 ? 'fail/missing rule' : 'how failed or missing answers are counted'];
      for (const required of requiredText) if (!state.visibleText.includes(required)) fail(scope, `missing final text ${required}`);
      const expectedOffsets = width < 600
        ? { 'phi-original': 86.90, 'phi-bnb': 61.05, 'phi-dynamic': 77.55, 'gemma-original': 44.55, 'gemma-bnb': 31.90, 'gemma-dynamic': 35.20 }
        : { 'phi-original': 244.90, 'phi-bnb': 172.05, 'phi-dynamic': 218.55, 'gemma-original': 125.55, 'gemma-bnb': 89.90, 'gemma-dynamic': 99.20 };
      if (state.accuracyMarkers.length !== 6) fail(scope, `accuracy marker count=${state.accuracyMarkers.length}, expected 6`);
      for (const [id, expected] of Object.entries(expectedOffsets)) {
        const actual = state.accuracyMarkers.find((marker) => marker.id === id)?.offset;
        if (Math.abs(actual - expected) > 0.001) fail(scope, `${id} marker offset=${actual}, expected ${expected}`);
      }
    }
    if (width >= 600) {
      for (let i = 1; i <= 5; i++) {
        const expected = i <= TOTAL ? 'implemented' : 'planned';
        const actual = state.roadmap.find((record) => record.id === `roadmap-${i}`)?.state;
        if (actual !== expected) fail(scope, `roadmap-${i} state=${actual}, expected ${expected}`);
      }
    } else {
      const summary = STEP === 5
        ? (lang === 'zh' ? '两者 MMLU：原版 > 动态 > BNB · 5/5 · 分开比较' : 'MMLU both: orig > dyn > BNB · 5/5 · compare separately')
        : STEP === 4
        ? (lang === 'zh' ? '地图 · 第 4 步速度完成 · 下一步准确率' : 'MAP · 4 SPEED done · 5 ACCURACY next')
        : STEP === 3
          ? (lang === 'zh' ? '地图 · 下一步：速度证据 · 不假定图片负载' : 'MAP · NEXT: SPEED EVIDENCE · no image claim')
          : STEP === 2
            ? (lang === 'zh' ? '地图 · 下一步：GEMMA-3 新图片例子' : 'MAP · NEXT: GEMMA-3 · NEW IMAGE EXAMPLE')
            : (lang === 'zh' ? '地图 · 下一步：图片 → 数字 · 5 步' : 'MAP · NEXT: IMAGE → NUMBERS · 5 STEPS');
      if (!state.visibleText.includes(summary)) fail(scope, `missing phone roadmap ${summary}`);
    }
    const forbiddenTerms = STEP === 5 ? [] : STEP >= 3 ? ['MMLU'] : ['Gemma-3', 'SigLIP', 'MMLU'];
    for (const forbidden of forbiddenTerms) if (state.visibleText.includes(forbidden)) fail(scope, `unexplained roadmap term ${forbidden}`);
  }
}

async function stageEntry(lang, width, height, reduced = false, entry = 'direct') {
  const scope = `${entry}-${lang}-${width}${reduced ? '-reduced' : ''}`;
  console.log(`stage ${scope}`);
  const page = await browser.tab({ width, height, mobile: width < 600 });
  const states = [];
  const seen = new Set();
  const signatures = new Set();
  try {
    if (reduced) await page.setReducedMotion(true);
    await page.goto(BASE);
    await page.evaluate(`localStorage.setItem('lang','${lang}'); localStorage.setItem('deep','0')`);
    if (entry === 'previous') {
      const previousCounter = STEP === 1 ? '06 / 06' : `${String(STEP - 1).padStart(2, '0')} / ${String(TOTAL).padStart(2, '0')}`;
      await page.goto(STEP === 1 ? `${PREVIOUS}?step=6` : `${BASE}?step=${STEP - 1}`);
      await waitFor(page, `document.querySelector('.counter')?.textContent.includes('${previousCounter}') && document.querySelector('figure.viz')?.dataset.animationStep === '${STEP === 1 ? 5 : STEP - 2}'`);
      await sleep(400);
      await page.press('ArrowRight');
    } else {
      await page.goto(PAGE);
    }
    await waitFor(page, `document.querySelector('figure.viz')?.dataset.animationStep === '${STEP - 1}' && document.querySelector('.counter')?.textContent.includes('${COUNTER}')${width < 600 ? " && document.querySelector('figure.viz svg')?.getAttribute('viewBox')?.startsWith('0 0 300 ')" : ''}`);
    if (reduced) await waitFor(page, `(() => { const f=document.querySelector('figure.viz'); return f && f.dataset.animationPhase===f.dataset.animationFinalPhase; })()`);
    const start = Date.now();
    while (Date.now() - start < 30000) {
      let state = await page.evaluate(stateExpression);
      if (!state) throw new Error('stage missing');
      if (!seen.has(state.phase)) await sleep(350);
      state = await page.evaluate(stateExpression);
      if (!seen.has(state.phase) && state.phase > 0) {
        const settlingPhase = state.phase;
        await waitFor(page, `(() => {
          const records = [...document.querySelectorAll('[data-mech][data-at="${settlingPhase}"]')];
          return records.every((record) => {
            const animated = record.querySelector(':scope > g');
            return !!record.textContent.trim() && (!animated || +getComputedStyle(animated).opacity >= 0.95);
          });
        })()`);
        if (STEP === 3 && settlingPhase >= 4) await waitFor(page, `(() => {
          const parts = [...document.querySelectorAll('[data-qkv-part]')];
          return parts.length === 3 && parts.every((el) => {
            const target = Number(el.getAttribute('transform').slice(10, -2));
            const tr = getComputedStyle(el).transform;
            const x = tr === 'none' ? 0 : new DOMMatrix(tr).m41;
            return Math.abs(x - target) < 0.5;
          });
        })()`);
        state = await page.evaluate(stateExpression);
      }
      if (state.mechanism.some((record) => record.highlighted && !record.text)) {
        await sleep(400);
        state = await page.evaluate(stateExpression);
      }
      if (NEGATIVE && state.phase === 4) {
        const comparison = state.mechanism.find((item) => item.id === 'memory-comparison');
        if (comparison) comparison.rectFill = state.accentPaint;
      }
      if (NEGATIVE && state.phase === FINAL_PHASE) {
        for (const record of state.mechanism) record.value = 'broken';
        const handoffId = STEP === 1 ? 'cost-handoff' : STEP === 2 ? 'gateup-apply' : STEP === 3 ? 'gemma-features' : 'speed-handoff';
        const handoff = state.mechanism.find((item) => item.id === handoffId);
        if (handoff) handoff.hasSummaryMarker = false;
        const roadmap = state.roadmap.find((item) => item.id === `roadmap-${STEP + 1}`);
        if (roadmap) roadmap.state = 'implemented';
        if (state.reducedMotion) state.loopVisible = true;
        if (STEP === 1) {
          state.visibleText = state.visibleText.replaceAll('model.layers.1.mlp', '').replaceAll('other linear layers', 'all layers')
            .replace('3 IMAGE → numbers', 'Gemma-3 · SigLIP · MMLU').replace('4.10', '4.11')
            .replace(lang === 'zh' ? '规划第 2 步' : 'Planned Step 2', lang === 'zh' ? '下一步' : 'Next');
          const original = state.mechanism.find((item) => item.id === 'memory-original');
          if (original) original.rectWidth = 1;
        } else if (STEP === 2) {
          state.visibleText = state.visibleText.replaceAll('[0:8]', '[0:9]').replace('out[:,0:8]', 'out[:,0:9]')
            .replace('EMPTY', 'FILLED').replace('SiluAndMul', 'MissingConsumer')
            .replace(lang === 'zh' ? '当前规则' : 'CURRENT', 'Gemma-3 · SigLIP · MMLU');
          state.rowIds = [];
          const gate = state.mechanism.find((item) => item.id === 'new-gate');
          if (gate) gate.rectWidth = 1;
          const oldUp = state.mechanism.find((item) => item.id === 'old-up');
          if (oldUp) oldUp.rectStroke = state.accentPaint;
        } else if (STEP === 3) {
          state.visibleText = state.visibleText.replace('3456,1152', '3456,999')
            .replace('UnquantizedLinearMethod', 'BitsAndBytesLinearMethod')
            .replace('multi_modal_projector', 'MissingProjector').replace('Gemma3ForCausalLM', 'MissingConsumer');
          for (const part of state.qkvParts) part.transform = 'none';
          if (state.renameWeight) state.renameWeight.text = 'name = out_proj';
          if (state.pixelToken) state.pixelToken.attributeX = '0';
          state.weightRead = 'VisionAttention: waiting';
          state.featureState = null;
          state.visibleText += ' multi_modal_projector input_embeds';
        } else if (STEP === 4) {
          state.visibleText = state.visibleText.replace('−0.69', '+0.69').replace('−120', '−121')
            .replace('13.00', '13.01').replace('−278', '−279').replace('sample counts not reported', 'samples measured')
            .replace('config/samples not reported', 'samples measured');
          state.visibleText += ' MMLU';
          if (state.sourceValuePaints[0]) state.sourceValuePaints[0].fill = state.accentPaint;
          if (state.derivedValuePaints[0]) state.derivedValuePaints[0].fill = state.sourcePaint;
          state.legendSwatches = state.legendSwatches.filter((item) => item.kind !== 'derived');
          if (state.panelStrokes[0]) state.panelStrokes[0].stroke = state.accentPaint;
          state.handoffPaint = state.accentPaint;
          state.actionPaint = state.accentPaint;
        } else {
          state.visibleText = state.visibleText.replace('−0.017', '+0.017').replace('+0.030', '+0.031')
            .replace('Not reported: test settings', 'test settings measured').replace('unreported: setup', 'setup measured');
          if (state.sourceValuePaints[0]) state.sourceValuePaints[0].fill = state.accentPaint;
          if (state.derivedValuePaints[0]) state.derivedValuePaints[0].fill = state.sourcePaint;
          if (state.accuracyMarkers[0]) { state.accuracyMarkers[0].fill = state.accentPaint; state.accuracyMarkers[0].offset = 1; }
          state.legendSwatches = state.legendSwatches.filter((item) => item.kind !== 'derived');
          if (state.panelStrokes[0]) state.panelStrokes[0].stroke = state.accentPaint;
          state.actionPaint = state.accentPaint;
        }
      }
      if (!seen.has(state.phase)) {
        seen.add(state.phase);
        states.push(state);
        signatures.add(state.mechanism.map((item) => `${item.id}:${item.state}:${item.value}:${item.highlighted}:${item.text}`).join('|'));
        checkState(scope, state, lang, width);
        if ((lang === 'en' && width === 1440 && !reduced) || (lang === 'zh' && width === 390 && !reduced)) {
          writeFileSync(`${OUT}s${STEP}-${scope}-p${state.phase}.png`, await page.screenshot());
        }
      }
      if (reduced ? seen.has(FINAL_PHASE) : seen.size === FINAL_PHASE + 1) break;
      await sleep(100);
    }
    if (!seen.has(FINAL_PHASE)) fail(scope, `saw ${[...seen]}, missing final ${FINAL_PHASE}`);
    if (reduced && states.length !== 1) fail(scope, `reduced states=${states.length}`);
    if (!reduced && signatures.size !== FINAL_PHASE + 1) fail(scope, `mechanism changes=${signatures.size}, expected ${FINAL_PHASE + 1}`);
    stageEntries.push({ scope, entry, lang, width, height, reduced, states, mechanismChanges: signatures.size });
  } catch (error) {
    fail(scope, error.stack || error.message);
  } finally {
    await page.close();
  }
}

async function deepEntry(lang, width, height) {
  const scope = `deep-${lang}-${width}`;
  console.log(scope);
  const page = await browser.tab({ width, height, mobile: width < 600 });
  try {
    await page.goto(BASE);
    await page.evaluate(`localStorage.setItem('lang','${lang}'); localStorage.setItem('deep','0')`);
    await page.goto(PAGE);
    await waitFor(page, `(() => { const f=document.querySelector('figure.viz'); return f && f.dataset.animationPhase===f.dataset.animationFinalPhase && document.querySelector('.counter')?.textContent.includes('${COUNTER}'); })()`);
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
        mathCount:body.querySelectorAll('.katex').length, rawMath:visibleBody.textContent.includes('$$'), katexErrors:body.querySelectorAll('.katex-error').length,
        minStageFont:Math.min(...figures), captionOverflow:document.querySelector('.caption').scrollHeight-document.querySelector('.caption').clientHeight,
        heading:body.querySelector('h2')?.textContent, counter:document.querySelector('.counter')?.textContent.replace(/\\s+/g,' ').trim(),
        text:visibleBody.textContent.replace(/\\s+/g,' ').trim(),
      };
    })()`);
    if (record.expanded !== 'true' || !record.open || !record.focusInside) fail(scope, 'drawer identity or focus failed');
    if (record.counter !== COUNTER || !record.heading?.includes(lang === 'zh' ? `第 ${STEP} 步` : `Step ${STEP}`)) fail(scope, `wrong drawer: ${record.counter} ${record.heading}`);
    if (record.bodyOverflow > 1 || record.documentOverflow > 1 || record.captionOverflow > 1) fail(scope, `drawer overflow body=${record.bodyOverflow} page=${record.documentOverflow} caption=${record.captionOverflow}`);
    if (!record.mathCount || record.formulaOverflow.some((n) => n > 1) || record.mathOverflow.some((n) => n > 1) || record.tableOverflow.some((n) => n > 1)) fail(scope, 'formula or table overflow');
    if (record.rawMath || record.katexErrors) fail(scope, 'raw math or KaTeX error');
    if (record.minStageFont < 10) fail(scope, `drawer-open stage font=${record.minStageFont}`);
    const required = STEP === 1
      ? (lang === 'zh'
        ? ['56.40%', '第 2 步的打包行 offset 计算', '四个跳过名称分成两行完整保留', '其他 linear 层 → BNB', '不在本步深入展开']
        : ['56.40%', "Step 2's packed-row offset calculation", 'all four baseline skip identities on two lines', 'other linear layers → BNB', 'Not expanded in this deep dive'])
      : STEP === 2
        ? (lang === 'zh'
          ? ['16 个打包行 ÷ 8 个逻辑输出行 = 2', '[0:8]', '[8:16]', '旧规则的来源到目标复制', '一次矩阵乘法', 'SiluAndMul', 'linear.py:166-178', '不在本步深入展开']
          : ['16 packed rows ÷ 8 logical output rows = 2', '[0:8]', '[8:16]', 'old source-to-destination copies', 'One matmul', 'SiluAndMul', 'linear.py:166-178', 'Not expanded in this deep dive'])
        : STEP === 3
          ? (lang === 'zh'
            ? ['27 self_attn + 27 MLP = 54', '[3456,1152]', 'out_proj', '图片特征', '不与本步的图片加载路径混用', 'gemma3_mm.py:170-184', '不在本步深入展开']
            : ['27 self_attn + 27 MLP = 54', '[3456,1152]', 'out_proj', 'image features', 'separate from this image-loading path', 'gemma3_mm.py:170-184', 'Not expanded in this deep dive'])
          : STEP === 4
            ? (lang === 'zh'
              ? ['8.51%', '1.17%', '−120 token/s', '−278 token/s', 'successful/total', '未报告', 'unsloth.md:67-77', '不在本步深入展开', '第 5 步对照公开 MMLU 分数']
              : ['8.51%', '1.17%', '−120 token/s', '−278 token/s', 'successful/total', 'not reported', 'unsloth.md:67-77', 'Not expanded in this deep dive', 'Step 5 compares the public MMLU scores'])
            : (lang === 'zh'
              ? ['+0.030', '+0.006', '218.55', '35.20', '测试设置', '失败或缺失答案的计数规则', 'arXiv:2009.03300', '不在本步深入展开', '不留下一章问题']
              : ['+0.030', '+0.006', '218.55', '35.20', 'test settings', 'failed or missing answers', 'arXiv:2009.03300', 'Not expanded in this deep dive', 'no next-chapter question']);
    for (const text of required) if (!record.text.includes(text)) fail(scope, `deep missing ${text}`);
    if (STEP >= 3 && record.text.includes('ready:false')) fail(scope, 'stale ready:false statement');
    if (record.text.includes('56.41%')) fail(scope, 'stale exact percentage 56.41%');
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
  for (const config of [
    { lang: 'en', width: 1440, height: 900 }, { lang: 'zh', width: 1440, height: 900 }, { lang: 'zh', width: 390, height: 844 },
  ]) await stageEntry(config.lang, config.width, config.height, false, 'previous');
  await browser.close();
  browser = await launch({ port: 0 });
  for (const lang of ['en', 'zh']) for (const width of [1440, 360, 390, 430]) await deepEntry(lang, width, width === 1440 ? 900 : 844);
} finally {
  await browser.close();
}

const stageStateCount = stageEntries.reduce((sum, entry) => sum + entry.states.length, 0);
const report = {
  base: BASE, previous: PREVIOUS, capturedAt: new Date().toISOString(), step: STEP, totalSteps: TOTAL,
  stageEntryCount: stageEntries.length, stageStateCount,
  reducedStates: stageEntries.filter((entry) => entry.reduced).reduce((sum, entry) => sum + entry.states.length, 0),
  deepEntryCount: deepEntries.length,
  census: { M: stageEntries.every((entry) => entry.reduced || entry.mechanismChanges === entry.states.length) ? 1 : 0, S: 0, F: 0,
    X: stageEntries.some((entry) => !entry.reduced && entry.mechanismChanges !== entry.states.length) ? 1 : 0, H: 1 },
  minDesktopFont: Math.min(...stageEntries.filter((entry) => entry.width === 1440).flatMap((entry) => entry.states.map((state) => state.minFont))),
  minPhoneFont: Math.min(...stageEntries.filter((entry) => entry.width < 600).flatMap((entry) => entry.states.map((state) => state.minFont))),
  maxPhoneControlsBottom: Math.max(...stageEntries.filter((entry) => entry.width < 600).flatMap((entry) => entry.states.map((state) => state.controlsBottom))),
  stageEntries, deepEntries, failures,
};
writeFileSync(`${OUT}report-s${STEP}.json`, JSON.stringify(report, null, 2));
console.log(JSON.stringify({ stageEntries: stageEntries.length, stageStateCount, reducedStates: report.reducedStates,
  deepEntries: deepEntries.length, census: report.census, minDesktopFont: report.minDesktopFont,
  minPhoneFont: report.minPhoneFont, maxPhoneControlsBottom: report.maxPhoneControlsBottom, failures }, null, 2));
if (failures.length) process.exitCode = 1;
