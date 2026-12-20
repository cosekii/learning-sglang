import { mkdirSync, writeFileSync } from 'node:fs';
import { launch, sleep } from './lib/browser.mjs';

const BASE = process.env.BASE || 'http://localhost:4342/learning-sglang/ml-sys/ch/50-cross-attention/';
const OUT = process.env.OUT || new URL('../.bot/out/ml50-step1-audit/', import.meta.url).pathname;
const STEP = Number(process.env.STEP || 1);
const TOTAL = Number(process.env.TOTAL || 1);
const NEGATIVE = process.env.NEGATIVE === '1';
const FINAL_PHASE = [3, 4, 8, 5, 5][STEP - 1];
if (!Number.isInteger(FINAL_PHASE)) throw new Error(`No audit expectations for step ${STEP}`);
mkdirSync(OUT, { recursive: true });
const browser = await launch({ port: 0 });
const failures = [];
const stageEntries = [];
const deepEntries = [];
const fail = (scope, message) => failures.push(`${scope}: ${message}`);
const expectedCounter = `${String(STEP).padStart(2, '0')} / ${String(TOTAL).padStart(2, '0')}`;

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
    highlighted: el.classList.contains('current-field'), text: visibleRecordText(el),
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

function checkStep(scope, state, width) {
  if (STEP === 5) {
    const cross = state.records.find((record) => record.id === 'cache-cross');
    const expectedCrossState = state.phase === 0 ? 'current' : 'complete';
    if (cross?.state !== expectedCrossState) fail(scope, `cross cache state=${cross?.state}`);
    if (cross?.value !== 'useCache=true;encoderUnchanged=true;crossPairs=3') fail(scope, `cross cache values=${cross?.value}`);
    if (cross?.highlighted !== (state.phase === 0)) fail(scope, `cross cache highlight=${cross?.highlighted}`);
    const expectations = [
      { id: 'second-query', at: 2, value: `q=${state.phase >= 2 ? '[0, √2]' : 'pending'};encoderUnchanged=true`, text: width < 600 ? 'Q′=[0,√2]' : 'Q′=[0, √2]' },
      { id: 'cross-reuse', at: 3, value: `crossPairsBefore=3;crossPairsAfter=${state.phase >= 3 ? 3 : 'pending'};newEncoderProjections=${state.phase >= 3 ? 0 : 'pending'}`, text: '3→3' },
      { id: 'second-weights', at: 4, value: `scores=${state.phase >= 4 ? '0,0,√2' : 'pending'};weights=${state.phase >= 4 ? '0.1636,0.1636,0.6728' : 'pending'}`, text: '0.1636,0.1636,0.6728' },
      { id: 'self-append', at: 1, value: `newToken=${state.phase >= 1 ? '喜欢' : 'pending'};selfPairsBefore=2;selfPairsAfter=${state.phase >= 1 ? 3 : 'pending'}`, text: '喜欢' },
    ];
    for (const expected of expectations) {
      const record = state.records.find((item) => item.id === expected.id);
      const expectedState = state.phase < expected.at ? 'waiting' : state.phase === expected.at ? 'current' : 'complete';
      if (record?.state !== expectedState) fail(scope, `${expected.id} state=${record?.state}, expected ${expectedState}`);
      if (record?.value !== expected.value) fail(scope, `${expected.id} values=${record?.value}, expected ${expected.value}`);
      if (record?.highlighted !== (state.phase === expected.at)) fail(scope, `${expected.id} highlight=${record?.highlighted}`);
      if (state.phase >= expected.at && !record?.text.includes(expected.text)) fail(scope, `${expected.id} missing ${expected.text}: ${record?.text}`);
    }
    const reuseText = state.records.find((record) => record.id === 'cross-reuse')?.text || '';
    if (state.phase >= 3) {
      if (!/encoder length = saved length|encoder 长度 = 保存长度/.test(reuseText)) fail(scope, `matching-length guard missing: ${reuseText}`);
      if (!/new encoder K\/V computations = 0|encoder K\/V 的新计算 = 0|new K\/V = 0|新 K\/V = 0/.test(reuseText)) fail(scope, `reuse computation count missing: ${reuseText}`);
    }
    if (state.phase >= 4 && !/raw Q′·K|T5: no ÷√2|T5：不除以 √2/.test(state.records.find((record) => record.id === 'second-weights')?.text || '')) fail(scope, 'raw T5 score rule missing');
    if (state.phase >= 1 && !state.records.find((record) => record.id === 'self-append')?.text.includes('2→3')) fail(scope, 'self append count missing');
    const selfBase = state.records.find((record) => record.id === 'cache-self-base');
    if (selfBase?.value !== 'selfPairsBefore=2;tokens=<start>,我') fail(scope, `self base values=${selfBase?.value}`);
    if (state.phase === FINAL_PHASE) {
      if (state.records.some((record) => record.highlighted)) fail(scope, 'stale current highlight at final phase');
      for (const record of state.records) {
        if (record.paint === state.accentPaint || record.stroke === state.accentPaint) fail(scope, `${record.id} retains current blue at final phase`);
      }
      const final = state.records.find((record) => record.id === 'cache-final');
      if (final?.value !== 'crossPairs=3;selfPairs=3;newEncoderProjections=0;chain=complete') fail(scope, `final values=${final?.value}`);
      for (const required of ['Q′', '3→3', '2→3', '0.1636,0.1636,0.6728', '喜欢']) {
        if (!state.visibleText.includes(required)) fail(scope, `final missing ${required}`);
      }
      if (!/self first|self 先/.test(state.visibleText)) fail(scope, 'terminal self-first chain missing');
      if (state.visibleText.includes('Next:') || state.visibleText.includes('下一步')) fail(scope, 'invented next-chapter handoff');
    }
    return;
  }
  if (STEP === 4) {
    const weights = ['0.09003057', '0.66524096', '0.24472847'];
    const values = ['[0, 2]', '[2, 0]', '[-2, 0]'];
    const contributions = ['[0, 0.1801]', '[1.3305, 0]', '[-0.4895, 0]'];
    const compactContributions = ['[0,0.1801]', '[1.3305,0]', '[-0.4895,0]'];
    for (let i = 0; i < 3; i++) {
      const record = state.records.find((item) => item.id === `value-contribution-${i}`);
      const current = (state.phase === 0 && i === 0) || state.phase === i + 1;
      const expectedState = current ? 'current' : state.phase < i + 1 ? 'waiting' : 'complete';
      if (record?.state !== expectedState) fail(scope, `row ${i} state=${record?.state}, expected ${expectedState}`);
      const expectedValue = `source=E${i};weight=${weights[i]};v=${values[i]};contribution=${state.phase >= i + 1 ? contributions[i] : 'pending'}`;
      if (record?.value !== expectedValue) fail(scope, `row ${i} values=${record?.value}, expected ${expectedValue}`);
      if (record?.highlighted !== current) fail(scope, `row ${i} highlight=${record?.highlighted}`);
      if (state.phase >= i + 1) {
        const formula = `C${i}=${weights[i]}×${values[i].replace(', ', ',')}≈${compactContributions[i]}`;
        if (!record?.text.includes(formula)) fail(scope, `row ${i} contribution formula=${record?.text}, expected ${formula}`);
      }
    }
    const output = state.records.find((record) => record.id === 'value-output');
    const expectedOutputState = state.phase < 4 ? 'waiting' : state.phase === 4 ? 'current' : 'complete';
    if (output?.state !== expectedOutputState) fail(scope, `output state=${output?.state}`);
    if (output?.value !== `output=${state.phase >= 4 ? '[0.8410, 0.1801]' : 'pending'};consumer=decoder`) fail(scope, `output values=${output?.value}`);
    if (output?.highlighted !== (state.phase === 4)) fail(scope, `output highlight=${output?.highlighted}`);
    if (state.phase >= 4) {
      for (const formula of ['out[0]=0+1.3305+(-0.4895)=0.8410', 'out[1]=0.1801+0+0=0.1801']) {
        if (!output?.text.includes(formula)) fail(scope, `output formula=${output?.text}, expected ${formula}`);
      }
      if (!output?.text.includes('decoder')) fail(scope, `output consumer=${output?.text}`);
    }
    if (state.phase === FINAL_PHASE) {
      if (state.records.some((record) => record.highlighted)) fail(scope, 'stale current highlight at final phase');
      for (const record of state.records) {
        if (record.paint === state.accentPaint || record.stroke === state.accentPaint) fail(scope, `${record.id} retains current blue at final phase`);
      }
      const final = state.records.find((record) => record.id === 'value-final');
      if (final?.value !== 'outputTo=decoder;next=encoder-kv-cache') fail(scope, `final values=${final?.value}`);
      for (const required of ['0.8410', '0.1801', ...weights, ...compactContributions, scope.startsWith('zh') ? '下一步' : 'Next']) {
        if (!state.visibleText.includes(required)) fail(scope, `final missing ${required}`);
      }
      const nextPrompts = state.visibleText.split(' | ').filter((text) => /^(Next:|下一步)/.test(text));
      if (nextPrompts.length !== 1) fail(scope, `final next-question count=${nextPrompts.length}: ${nextPrompts.join(' || ')}`);
    }
    return;
  }
  if (STEP === 3) {
    const scale = state.records.find((record) => record.id === 'score-scale');
    if (scale?.value !== 'q=[√2, 0];keyLength=2;divisor=√2') fail(scope, `scale values=${scale?.value}`);
    if (scale?.highlighted !== (state.phase === 0)) fail(scope, `scale highlight=${scale?.highlighted}`);
    const scores = ['-1', '1', '0'];
    const numerators = ['0.3679', '2.7183', '1.0000'];
    const weights = ['0.0900', '0.6652', '0.2447'];
    const exponentFormulas = ['e^-1=0.3679', 'e^1=2.7183', 'e^0=1.0000'];
    const scoreFormulas = [
      'score0=(√2×(-1)+0×0)÷√2=-1',
      'score1=(√2×1+0×0)÷√2=1',
      'score2=(√2×0+0×1)÷√2=0',
    ];
    for (let i = 0; i < 3; i++) {
      const record = state.records.find((item) => item.id === `score-weight-${i}`);
      const current = state.phase === i + 1 || state.phase === i + 5;
      const expectedState = current ? 'current' : state.phase < i + 1 ? 'waiting' : 'complete';
      if (record?.state !== expectedState) fail(scope, `row ${i} state=${record?.state}, expected ${expectedState}`);
      const expectedValue = `source=K${i};score=${state.phase >= i + 1 ? scores[i] : 'pending'};exp=${state.phase >= 4 ? numerators[i] : 'pending'};weight=${state.phase >= i + 5 ? weights[i] : 'pending'}`;
      if (record?.value !== expectedValue) fail(scope, `row ${i} values=${record?.value}, expected ${expectedValue}`);
      if (record?.highlighted !== current) fail(scope, `row ${i} highlight=${record?.highlighted}`);
      if (state.phase >= i + 1 && !record?.text.includes(scoreFormulas[i])) fail(scope, `row ${i} score formula=${record?.text}`);
      if (state.phase >= 4 && !record?.text.includes(exponentFormulas[i])) fail(scope, `row ${i} missing exponential substitution=${record?.text}`);
      if (state.phase >= i + 5) {
        const weightFormula = `w${i}=${numerators[i]}÷4.0862=${weights[i]}`;
        if (!record?.text.includes(weightFormula)) fail(scope, `row ${i} weight formula=${record?.text}`);
      }
    }
    const denominator = state.records.find((record) => record.id === 'softmax-denominator');
    const expectedDenominatorState = state.phase < 4 ? 'waiting' : state.phase === 4 ? 'current' : 'complete';
    if (denominator?.state !== expectedDenominatorState) fail(scope, `denominator state=${denominator?.state}`);
    if (denominator?.value !== `z=${state.phase >= 4 ? '4.0862' : 'pending'};scores=-1,1,0`) fail(scope, `denominator values=${denominator?.value}`);
    if (denominator?.highlighted !== (state.phase === 4)) fail(scope, `denominator highlight=${denominator?.highlighted}`);
    if (state.phase >= 4 && !denominator?.text.includes('0.3679+2.7183+1.0000=4.0862')) fail(scope, `denominator text=${denominator?.text}`);
    if (state.phase === FINAL_PHASE) {
      if (state.records.some((record) => record.highlighted)) fail(scope, 'stale current highlight at final phase');
      for (const record of state.records) {
        if (record.paint === state.accentPaint || record.stroke === state.accentPaint) fail(scope, `${record.id} retains current blue at final phase`);
      }
      const final = state.records.find((record) => record.id === 'score-final');
      if (final?.value !== 'largest=K1;weight=0.6652;unroundedSum=1;roundedSum=0.9999;next=weighted-values') fail(scope, `final values=${final?.value}`);
      for (const required of ['like', '0.6652', '0.9999', ...exponentFormulas, scope.startsWith('zh') ? '下一步' : 'Next']) {
        if (!state.visibleText.includes(required)) fail(scope, `final missing ${required}`);
      }
    }
    return;
  }
  if (STEP === 2) {
    const query = state.records.find((record) => record.id === 'origin-query');
    if (query?.value !== 'source=decoder;q=[√2, 0]') fail(scope, `query values=${query?.value}`);
    if (query?.highlighted !== (state.phase === 0)) fail(scope, `query highlight=${query?.highlighted}`);
    const keys = ['[-1, 0]', '[1, 0]', '[0, 1]'];
    const values = ['[0, 2]', '[2, 0]', '[-2, 0]'];
    for (let i = 0; i < 3; i++) {
      const record = state.records.find((item) => item.id === `encoder-kv-${i}`);
      const expectedState = state.phase < i + 1 ? 'waiting' : state.phase === i + 1 ? 'current' : 'complete';
      if (record?.state !== expectedState) fail(scope, `encoder ${i} state=${record?.state}, expected ${expectedState}`);
      const expectedValue = `source=E${i};k=${state.phase >= i + 1 ? keys[i] : 'pending'};v=${state.phase >= i + 1 ? values[i] : 'pending'}`;
      if (record?.value !== expectedValue) fail(scope, `encoder ${i} values=${record?.value}, expected ${expectedValue}`);
      if (record?.highlighted !== (state.phase === i + 1)) fail(scope, `encoder ${i} highlight=${record?.highlighted}`);
      if (state.phase >= i + 1 && (!record?.text.includes(`K${i} ${keys[i]}`) || !record?.text.includes(`V${i} ${values[i]}`))) {
        fail(scope, `encoder ${i} visible vectors=${record?.text}`);
      }
    }
    if (state.phase === FINAL_PHASE) {
      if (state.records.some((record) => record.highlighted)) fail(scope, 'stale current highlight at final phase');
      for (const record of state.records) {
        if (record.paint === state.accentPaint || record.stroke === state.accentPaint) fail(scope, `${record.id} retains current blue at final phase`);
      }
      const final = state.records.find((record) => record.id === 'origin-final');
      if (final?.value !== 'q=decoder;kv=encoder;next=score-weights') fail(scope, `final values=${final?.value}`);
      for (const required of ['Q', 'K0', 'V2', scope.startsWith('zh') ? '下一步' : 'Next']) {
        if (!state.visibleText.includes(required)) fail(scope, `final missing ${required}`);
      }
    }
    return;
  }
  if (STEP !== 1) return;
  const cross = state.records.find((record) => record.id === 'cross-read-path');
  const expectedCross = state.phase < 2 ? 'waiting' : state.phase === 2 ? 'current' : 'complete';
  if (cross?.state !== expectedCross) fail(scope, `cross state=${cross?.state}, expected ${expectedCross}`);
  if (cross?.value !== `secondReader=true;encoderStatesRead=${state.phase >= 2 ? 3 : 0}`) fail(scope, `cross values=${cross?.value}`);
  if (cross?.highlighted !== (state.phase === 2)) fail(scope, `cross highlight=${cross?.highlighted}`);
  const encoder = state.records.find((record) => record.id === 'encoder-summary');
  if (encoder?.value !== 'encoderStates=3;tokens=I,like,cats') fail(scope, `encoder values=${encoder?.value}`);
  if (encoder?.highlighted !== (state.phase === 0)) fail(scope, `encoder highlight=${encoder?.highlighted}`);
  const decoder = state.records.find((record) => record.id === 'decoder-self-summary');
  if (decoder?.value !== 'decoderSelfKV=2;encoderPositionsShared=0') fail(scope, `decoder values=${decoder?.value}`);
  if (decoder?.highlighted !== (state.phase === 1)) fail(scope, `decoder highlight=${decoder?.highlighted}`);
  for (const token of ['I', 'like', 'cats']) {
    const record = state.records.find((item) => item.id === `encoder-${token}`);
    if (!record || !record.value.endsWith('presentInDecoderSelfKV=false')) fail(scope, `encoder token ${token} record missing`);
  }
  if (state.phase < 2 && cross?.text.includes('3 / 3')) fail(scope, 'cross read result appeared before its phase');
  if (state.phase >= 2 && !cross?.text.includes('3 / 3')) fail(scope, 'cross read result missing');
  if (state.phase < FINAL_PHASE && state.records.some((record) => record.id === 'gap-final-map' && record.state === 'complete')) fail(scope, 'final map appeared early');
  if (state.phase === FINAL_PHASE) {
    if (state.records.some((record) => record.highlighted)) fail(scope, 'stale current highlight at final phase');
    for (const record of state.records) {
      if (record.paint === state.accentPaint || record.stroke === state.accentPaint) fail(scope, `${record.id} retains current blue at final phase`);
    }
    const final = state.records.find((record) => record.id === 'gap-final-map');
    if (final?.value !== 'encoderStates=3;decoderSelfKV=2;crossReads=3;next=decoder-query') fail(scope, `final values=${final?.value}`);
    for (const required of ['I', 'like', 'cats', '<start>', scope.startsWith('zh') ? '第二个读取器' : 'second', '0']) {
      if (!state.visibleText.includes(required)) fail(scope, `final missing ${required}`);
    }
    if (!state.visibleText.includes(scope.startsWith('zh') ? '下一步' : 'Next')) fail(scope, 'next-step question missing');
  }
}

async function stageEntry(lang, width, height, reduced = false, entry = 'direct') {
  const scope = `${lang}-${width}-${entry}${reduced ? '-reduced' : ''}`;
  const page = await browser.tab({ width, height, mobile: width < 600, reducedMotion: reduced });
  const states = [];
  const signatures = new Set();
  try {
    const startStep = entry === 'previous' ? STEP - 1 : STEP;
    await page.goto(`${BASE}?step=${startStep}`);
    await page.evaluate(`localStorage.setItem('lang','${lang}'); localStorage.setItem('deep','0')`);
    await page.goto(`${BASE}?step=${startStep}`);
    await sleep(800);
    await waitFor(page, `document.querySelector('figure.viz')?.dataset.animationStep === '${startStep - 1}'`);
    if (entry === 'previous') {
      await page.press('ArrowRight');
      await waitFor(page, `document.querySelector('figure.viz')?.dataset.animationStep === '${STEP - 1}'`);
    }
    const seen = new Set();
    const started = Date.now();
    while (Date.now() - started < 40000) {
      let state = await page.evaluate(stateExpression);
      if (!state) throw new Error('missing figure');
      if (!seen.has(state.phase)) {
        await sleep(400);
        if (NEGATIVE && STEP === 1) await page.evaluate(`(() => {
          for (const el of document.querySelectorAll('[data-record="cross-read-path"] text')) {
            if (el.textContent.includes('3 / 3')) el.textContent = el.textContent.replace('3 / 3', '4 / 3');
          }
        })()`);
        if (NEGATIVE && STEP === 2) await page.evaluate(`(() => {
          for (const el of document.querySelectorAll('[data-record="encoder-kv-1"] text')) {
            if (el.textContent.includes('K1 [1, 0]')) el.textContent = el.textContent.replace('K1 [1, 0]', 'K1 [9, 0]');
          }
        })()`);
        if (NEGATIVE && STEP === 3) await page.evaluate(`(() => {
          for (const el of document.querySelectorAll('[data-record="score-weight-0"] text')) {
            if (el.textContent.includes('e^-1=0.3679')) el.textContent = el.textContent.replace('e^-1=0.3679', 'e^-1=9.0000');
            if (el.textContent.includes('w0=0.3679÷4.0862=0.0900')) el.textContent = el.textContent.replace('w0=0.3679÷4.0862=0.0900', 'w0=0.3679÷4.0862=0.9000');
          }
        })()`);
        if (NEGATIVE && STEP === 4) await page.evaluate(`(() => {
          for (const el of document.querySelectorAll('[data-record="value-contribution-1"] text')) {
            if (el.textContent.includes('[1.3305,0]')) el.textContent = el.textContent.replace('[1.3305,0]', '[9.3305,0]');
          }
        })()`);
        if (NEGATIVE && STEP === 5) await page.evaluate(`(() => {
          for (const el of document.querySelectorAll('[data-record="cross-reuse"] text')) {
            if (el.textContent.includes('3→3')) el.textContent = el.textContent.replace('3→3', '4→3');
          }
        })()`);
        state = await page.evaluate(stateExpression);
        seen.add(state.phase);
        states.push(state);
        signatures.add(state.mechanism.map((item) => `${item.kind}:${item.id}:${item.state}:${item.value}:${item.highlighted}:${item.text}`).join('|'));
        if (state.counter !== expectedCounter) fail(scope, `counter ${state.counter}, expected ${expectedCounter}`);
        if (state.aria !== state.captionText) fail(scope, `ARIA/caption mismatch phase ${state.phase}`);
        for (const item of state.overflow) fail(scope, `phase ${state.phase} overflow ${JSON.stringify(item)}`);
        for (const item of state.overlaps) fail(scope, `phase ${state.phase} overlap ${JSON.stringify(item)}`);
        for (const name of state.undefinedVars) fail(scope, `undefined colour ${name}`);
        if (state.documentOverflow > 1 || state.captionOverflow > 1) fail(scope, `page=${state.documentOverflow} caption=${state.captionOverflow}`);
        if (state.minFont < 10) fail(scope, `phase ${state.phase} font ${state.minFont}`);
        if (width < 600 && (state.controlsBottom > height + 1 || state.counterBottom > height + 1)) {
          fail(scope, `controls below viewport controls=${state.controlsBottom} counter=${state.counterBottom} height=${height}`);
        }
        checkStep(scope, state, width);
        for (const record of state.records.filter((item) => item.highlighted)) {
          if (record.paint !== state.accentPaint) fail(scope, `${record.id} current-field paint=${record.paint}, expected ${state.accentPaint}`);
          if (record.stroke !== state.accentPaint) fail(scope, `${record.id} current-field stroke=${record.stroke}, expected ${state.accentPaint}`);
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
    stageEntries.push({ scope, lang, width, height, reduced, entry, states, mechanismChanges: signatures.size });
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
    if (record.counter !== expectedCounter || !record.heading?.includes(expectedHeading)) fail(scope, `wrong drawer step: ${record.counter} ${record.heading}`);
    if (record.bodyOverflow > 1 || record.documentOverflow > 1 || record.captionOverflow > 1) fail(scope, `drawer overflow body=${record.bodyOverflow} page=${record.documentOverflow} caption=${record.captionOverflow}`);
    if (!record.mathCount || record.formulaOverflow.some((n) => n > 1) || record.mathOverflow.some((n) => n > 1) || record.tableOverflow.some((n) => n > 1)) fail(scope, 'formula or table overflow');
    if (record.rawMath || record.katexErrors) fail(scope, 'raw math or KaTeX error');
    if (record.minStageFont < 10) fail(scope, `drawer-open stage font ${record.minStageFont}`);
    const requiredDeep = STEP === 1
      ? ['cross-attention', 'self-attention', 'Attention Is All You Need', '3', '0']
      : STEP === 2
        ? ['cross-attention', 'Q', 'K0', 'Attention Is All You Need', '3']
        : STEP === 3
          ? ['softmax', 'score0', '4.0862', 'Attention Is All You Need', '0.9999']
          : STEP === 4
            ? ['softmax', '0.66524096', '0.8410', 'Attention Is All You Need', '0.1801']
            : ['use_cache=True', 'past_key_value', '0.1636', 'modeling_t5.py', '2 → 3'];
    for (const required of requiredDeep) if (!record.text.includes(required)) fail(scope, `deep missing ${required}`);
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
    ...(STEP >= 2 ? [
      { lang: 'en', width: 1440, height: 900, entry: 'previous' },
      { lang: 'zh', width: 1440, height: 900, entry: 'previous' },
      { lang: 'zh', width: 390, height: 844, entry: 'previous' },
    ] : []),
  ];
  for (const config of configs) await stageEntry(config.lang, config.width, config.height, !!config.reduced, config.entry || 'direct');
  for (const lang of ['en', 'zh']) for (const width of [1440, 360, 390, 430]) await deepEntry(lang, width, width === 1440 ? 900 : 844);
} finally {
  await browser.close();
}

const stageStateCount = stageEntries.reduce((sum, entry) => sum + entry.states.length, 0);
const report = {
  base: BASE, capturedAt: new Date().toISOString(),
  step: STEP, totalSteps: TOTAL,
  stageEntryCount: stageEntries.length, stageStateCount,
  reducedStates: stageEntries.filter((entry) => entry.reduced).reduce((sum, entry) => sum + entry.states.length, 0),
  deepEntryCount: deepEntries.length,
  census: { M: stageEntries.every((entry) => entry.reduced || entry.mechanismChanges === FINAL_PHASE + 1) ? 1 : 0, S: 0, F: 0, X: stageEntries.some((entry) => !entry.reduced && entry.mechanismChanges !== FINAL_PHASE + 1) ? 1 : 0, H: STEP === 1 ? 1 : 0 },
  minDesktopFont: Math.min(...stageEntries.filter((entry) => entry.width === 1440).flatMap((entry) => entry.states.map((state) => state.minFont))),
  minPhoneFont: Math.min(...stageEntries.filter((entry) => entry.width < 600).flatMap((entry) => entry.states.map((state) => state.minFont))),
  maxPhoneControlsBottom: Math.max(...stageEntries.filter((entry) => entry.width < 600).flatMap((entry) => entry.states.map((state) => state.controlsBottom))),
  stageEntries, deepEntries, failures,
};
writeFileSync(`${OUT}report-s${STEP}.json`, JSON.stringify(report, null, 2));
console.log(JSON.stringify({ stageEntries: stageEntries.length, stageStateCount, reducedStates: report.reducedStates, deepEntries: deepEntries.length, census: report.census, minDesktopFont: report.minDesktopFont, minPhoneFont: report.minPhoneFont, maxPhoneControlsBottom: report.maxPhoneControlsBottom, failures }, null, 2));
if (failures.length) process.exitCode = 1;
