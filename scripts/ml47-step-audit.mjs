import { mkdirSync, writeFileSync } from 'node:fs';
import { launch, sleep } from './lib/browser.mjs';

const BASE = process.env.BASE || 'http://localhost:4995/learning-sglang/ml-sys/ch/47-tensor-core-data-paths/';
const OUT = process.env.OUT || new URL('../.bot/out/ml47-audit/', import.meta.url).pathname;
const NEGATIVE = process.env.NEGATIVE === '1';
const SKIP_DEEP = process.env.SKIP_DEEP === '1';
const STEP = Number(process.env.STEP || 1);
const TOTAL = Number(process.env.TOTAL || 6);
const FINAL_PHASE = STEP === 1 ? 8 : STEP === 3 ? 3 : STEP === 4 || STEP === 6 ? 5 : 4;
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
  const mechanism = [...fig.querySelectorAll('[data-mech]')].map((el) => ({
    kind: el.getAttribute('data-mech'), id: el.getAttribute('data-id') || el.getAttribute('data-mech'),
    state: el.getAttribute('data-state'), value: el.getAttribute('data-values'),
    highlighted: el.classList.contains('current-field'),
    accent: el.querySelector('rect')?.getAttribute('stroke') || el.querySelector('text')?.getAttribute('fill') || '',
    text: el.textContent.replace(/\s+/g, ' ').trim(),
    x: el.getBoundingClientRect().x, y: el.getBoundingClientRect().y,
  }));
  const owners = [...fig.querySelectorAll('[data-owner]')].map((el) => ({ coordinate: el.getAttribute('data-coordinate'), owner: +el.getAttribute('data-owner') }));
  const vars = new Set();
  for (const el of svg.querySelectorAll('*')) for (const name of ['fill', 'stroke']) {
    const match = (el.getAttribute(name) || '').match(/var\((--[^,)]+)\)/);
    if (match) vars.add(match[1]);
  }
  const undefinedVars = [...vars].filter((name) => !getComputedStyle(svg).getPropertyValue(name).trim());
  const firstRect = fig.querySelector('rect');
  const firstFill = firstRect ? getComputedStyle(firstRect).fill : null;
  const descriptor = fig.querySelector('[data-mech="hopper-descriptor"]');
  const descriptorCard = descriptor?.querySelector('rect')?.getBoundingClientRect();
  const descriptorCardOverflow = descriptorCard ? [...descriptor.querySelectorAll('text')].filter(shown).map((el) => {
    const r = el.getBoundingClientRect();
    return { text: el.textContent.trim(), left: r.left - descriptorCard.left, right: r.right - descriptorCard.right,
      top: r.top - descriptorCard.top, bottom: r.bottom - descriptorCard.bottom };
  }).filter((r) => r.left < -1 || r.right > 1 || r.top < -1 || r.bottom > 1) : [];
  const scaleCardOverflow = [...fig.querySelectorAll('[data-scale-card]')].flatMap((card) => {
    const bounds = card.getBoundingClientRect();
    return [...card.parentElement.querySelectorAll('text')].filter(shown).map((el) => {
      const r = el.getBoundingClientRect();
      return { text: el.textContent.trim(), left: r.left - bounds.left, right: r.right - bounds.right,
        top: r.top - bounds.top, bottom: r.bottom - bounds.bottom };
    }).filter((r) => r.left < -1 || r.right > 1 || r.top < -1 || r.bottom > 1);
  });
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
    overflow, overlaps, footnoteCollisions, descriptorCardOverflow, scaleCardOverflow, undefinedVars, firstFill, mechanism, owners,
    documentOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    controlsBottom: controls?.bottom, counterBottom: counter?.bottom,
    svgHeight: sr.height, documentHeight: document.documentElement.scrollHeight, viewportHeight: innerHeight,
  };
})()`;
new Function(stateExpression);

const GENERATION_PHASES = [{ start: 1, end: 2 }, { start: 3, end: 4 }, { start: 5, end: 7 }];
const expectedGenerationState = (index, phase) => {
  const { start, end } = GENERATION_PHASES[index];
  return phase < start ? 'waiting' : phase <= end ? 'current' : 'complete';
};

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
    await waitFor(page, `document.querySelector('figure.viz')?.dataset.animationStep === '${startStep - 1}'`);
    if (entry === 'previous') {
      await sleep(500);
      await page.press('ArrowRight');
      await waitFor(page, `document.querySelector('figure.viz')?.dataset.animationStep === '${STEP - 1}'`);
    }
    const seen = new Set();
    const started = Date.now();
    while (Date.now() - started < 18000) {
      let state = await page.evaluate(stateExpression);
      if (!state) throw new Error('missing figure');
      if (!seen.has(state.phase)) {
        await sleep(400);
        state = await page.evaluate(stateExpression);
        seen.add(state.phase);
        states.push(state);
        signatures.add(state.mechanism.map((m) => `${m.kind}:${m.id}:${m.state}:${m.value}:${m.highlighted}:${m.text}:${m.x}:${m.y}`).join('|'));
        const expectedCounter = `${String(STEP).padStart(2, '0')} / ${String(TOTAL).padStart(2, '0')}`;
        if (state.counter !== expectedCounter) fail(scope, `counter ${state.counter}, expected ${expectedCounter}`);
        if (state.aria !== state.captionText) fail(scope, `ARIA/caption mismatch phase ${state.phase}`);
        for (const item of state.overflow) fail(scope, `phase ${state.phase} overflow ${JSON.stringify(item)}`);
        for (const item of state.overlaps) fail(scope, `phase ${state.phase} overlap ${JSON.stringify(item)}`);
        for (const item of state.footnoteCollisions) fail(scope, `phase ${state.phase} footnote collision ${JSON.stringify(item)}`);
        for (const item of state.descriptorCardOverflow) fail(scope, `phase ${state.phase} descriptor card overflow ${JSON.stringify(item)}`);
        for (const item of state.scaleCardOverflow) fail(scope, `phase ${state.phase} scale card overflow ${JSON.stringify(item)}`);
        for (const name of state.undefinedVars) fail(scope, `undefined colour ${name}`);
        if (state.firstFill === 'rgb(0, 0, 0)') fail(scope, 'shape fell back to black');
        if (state.documentOverflow > 1 || state.captionOverflow > 1) fail(scope, `page=${state.documentOverflow} caption=${state.captionOverflow}`);
        if (state.minFont < 10) fail(scope, `phase ${state.phase} font ${state.minFont}`);
        if (width < 600 && (state.controlsBottom > height + 1 || state.counterBottom > height + 1)) {
          fail(scope, `controls below viewport controls=${state.controlsBottom} counter=${state.counterBottom} height=${height}`);
        }
        const mechState = (kind, id) => state.mechanism.find((m) => m.kind === kind && (!id || m.id === id))?.state;
        if (STEP === 1) {
        if (mechState('equation') !== (state.phase === 0 ? 'current' : 'complete')) fail(scope, `phase ${state.phase} equation state`);
        if (mechState('next-preview') !== (state.phase === FINAL_PHASE ? 'current' : 'waiting')) fail(scope, `phase ${state.phase} preview state`);
        const expectedGenerationValues = {
          ampere: 'A0=2 B0=3 C0=4;D0=10;A=registers;B=registers;C,D=registers',
          hopper: 'A0=2 B0=3 C0=4;D0=10;A=registers|SMEM;B=SMEM;C,D=registers',
          blackwell: 'A0=2 B0=3 C0=4;D0=10;A=SMEM;B=SMEM;C,D=TMEM',
        };
        const expectedInputValues = {
          ampere: 'A0=2 B0=3 C0=4;from=A,B,C: registers;to=mma.sync',
          hopper: 'A0=2 B0=3 C0=4;from=A: registers or SMEM;to=wgmma.mma_async',
          blackwell: 'A0=2 B0=3 C0=4;from=A,B: SMEM;to=tcgen05.mma',
        };
        for (const [index, id] of ['ampere', 'hopper', 'blackwell'].entries()) {
          const { start, end } = GENERATION_PHASES[index];
          const generation = state.mechanism.find((m) => m.kind === 'generation' && m.id === id);
          const expected = expectedGenerationState(index, state.phase);
          if (generation?.state !== expected) fail(scope, `phase ${state.phase} ${id}=${generation?.state}, expected ${expected}`);
          if (generation?.value !== expectedGenerationValues[id]) fail(scope, `phase ${state.phase} ${id} values=${generation?.value}`);
          if (expected === 'waiting' && generation?.text.includes('A0=')) fail(scope, `phase ${state.phase} ${id} revealed its values early`);
          const inputs = state.mechanism.find((m) => m.kind === 'path-inputs' && m.id === `${id}-inputs`);
          const expectedInputs = state.phase < start ? undefined : state.phase === start ? 'source' : 'instruction';
          if (inputs?.state !== expectedInputs || (inputs && inputs.value !== expectedInputValues[id])) {
            fail(scope, `phase ${state.phase} ${id} inputs=${JSON.stringify(inputs)}, expected ${expectedInputs}`);
          }
          if (state.phase === start + 1) {
            const previous = states.find((item) => item.phase === start);
            const before = previous?.mechanism.find((m) => m.kind === 'path-inputs' && m.id === `${id}-inputs`);
            if (!before || !inputs || (Math.abs(before.x - inputs.x) <= 1 && Math.abs(before.y - inputs.y) <= 1)) {
              fail(scope, `${id} input record did not move from source to instruction`);
            }
          }
          const result = state.mechanism.find((m) => m.kind === 'path-result' && m.id === `${id}-D0`);
          const expectedResult = state.phase < start + 1 ? undefined : state.phase === start + 1 ? (id === 'blackwell' ? 'tmem' : 'registers') : id === 'blackwell' && state.phase === end ? 'registers' : 'complete';
          const expectedLocation = id === 'blackwell' && state.phase >= end ? 'registers' : id === 'blackwell' ? 'TMEM' : 'registers';
          if (result?.state !== expectedResult || (result && result.value !== `D0=10;at=${expectedLocation}`)) {
            fail(scope, `phase ${state.phase} ${id} result=${JSON.stringify(result)}, expected ${expectedResult} at ${expectedLocation}`);
          }
          if (id === 'blackwell' && state.phase === end) {
            const previous = states.find((item) => item.phase === start + 1);
            const before = previous?.mechanism.find((m) => m.kind === 'path-result' && m.id === `${id}-D0`);
            if (!before || !result || (Math.abs(before.x - result.x) <= 1 && Math.abs(before.y - result.y) <= 1)) {
              fail(scope, 'Blackwell D0 did not move to the register output');
            }
          }
        }
        if (width < 600) {
          const registerOutputs = state.visibleText.split('D0=10→registers').length - 1;
          const tmemOutputs = state.visibleText.split('D0=10→TMEM').length - 1;
          const expectedRegisterOutputs = Number(state.phase >= 2) + Number(state.phase >= 4) + Number(state.phase >= 7);
          const expectedTmemOutputs = Number(state.phase >= 6 && state.phase < 7);
          if (registerOutputs !== expectedRegisterOutputs || tmemOutputs !== expectedTmemOutputs) {
            fail(scope, `phase ${state.phase} visible outputs registers=${registerOutputs}/${expectedRegisterOutputs} TMEM=${tmemOutputs}/${expectedTmemOutputs}`);
          }
        }
        const currentKinds = state.mechanism.filter((m) => m.state === 'current').map((m) => m.id);
        const expectedCurrent = ['equation', 'ampere', 'ampere', 'hopper', 'hopper', 'blackwell', 'blackwell', 'blackwell', 'next-preview'][state.phase];
        if (currentKinds.length !== 1 || currentKinds[0] !== expectedCurrent) fail(scope, `phase ${state.phase} current=${currentKinds}, expected ${expectedCurrent}`);
        if (state.mechanism.filter((m) => m.kind === 'blue-key').length !== 1) fail(scope, `phase ${state.phase} blue key missing`);
        if (state.phase === FINAL_PHASE) {
          const expectedCount = NEGATIVE ? 129 : 128;
          const preview = state.mechanism.find((m) => m.kind === 'next-preview');
          if (preview?.value !== `${expectedCount}/32=4`) fail(scope, `preview=${preview?.value}, expected ${expectedCount}/32=4`);
          const calculation = width === 1440 ? 'D0 = 2 × 3 + 4 = 10' : '2×3+4=10';
          for (const required of ['D = A × B + C', 'AMPERE', 'HOPPER', 'BLACKWELL', 'A0=2', 'B0=3', 'C0=4', 'D0=10', calculation, 'tcgen05.ld', '16 × 8', '128', '32 lanes = 32', '4']) {
            if (!state.visibleText.includes(required)) fail(scope, `final missing ${required}`);
          }
          const registerDefinition = width === 1440 ? (lang === 'zh' ? '每个 lane 的小存储' : 'each lane’s small storage') : (lang === 'zh' ? 'register = lane 私有存储' : 'registers = per-lane storage');
          const smemDefinition = lang === 'zh' ? 'SMEM = 芯片内共享存储' : 'SMEM = shared on-chip storage';
          const tmemDefinition = lang === 'zh' ? 'TMEM = lane + column 存储' : 'TMEM = lane + column storage';
          const inputDefinition = width === 1440 ? (lang === 'zh' ? 'A、B = 输入的小块数' : 'A, B = input number blocks') : (lang === 'zh' ? 'A,B = 输入' : 'A,B = inputs');
          const workerDefinition = lang === 'zh' ? '32 个计算单元' : '32 workers';
          const readDirection = lang === 'zh' ? 'A、B、C：register' : 'A,B,C: registers';
          const motivation = lang === 'zh' ? (width === 1440 ? '结果也会算错' : '结果出错') : 'wrong result';
          if (!state.visibleText.includes(readDirection)) fail(scope, 'explicit Ampere read direction missing');
          if (!state.visibleText.includes(motivation)) fail(scope, 'wrong-element motivation missing');
          if (!state.visibleText.includes(inputDefinition)) fail(scope, 'A/B input definition missing');
          if (!state.visibleText.includes(workerDefinition)) fail(scope, 'lane worker definition missing');
          if (!state.visibleText.includes(registerDefinition)) fail(scope, `register definition missing: ${registerDefinition}`);
          if (!state.visibleText.includes(smemDefinition)) fail(scope, `SMEM definition missing: ${smemDefinition}`);
          if (!state.visibleText.includes(tmemDefinition)) fail(scope, `TMEM definition missing: ${tmemDefinition}`);
        }
        } else if (STEP === 2) {
          const expectedRuleState = (at) => state.phase < at ? 'waiting' : state.phase === at ? 'current' : 'complete';
          if (mechState('cd-grid') !== (state.phase === 0 ? 'current' : 'complete')) fail(scope, `phase ${state.phase} grid state`);
          if (mechState('group-rule') !== expectedRuleState(1)) fail(scope, `phase ${state.phase} group state=${mechState('group-rule')}`);
          if (mechState('position-rule') !== expectedRuleState(2)) fail(scope, `phase ${state.phase} position state=${mechState('position-rule')}`);
          if (mechState('coordinate-rule') !== expectedRuleState(3)) fail(scope, `phase ${state.phase} coordinate state=${mechState('coordinate-rule')}`);
          const group = state.mechanism.find((m) => m.kind === 'group-rule');
          const position = state.mechanism.find((m) => m.kind === 'position-rule');
          const coordinate = state.mechanism.find((m) => m.kind === 'coordinate-rule');
          if (group?.value !== '5//4=1;rows=1,9') fail(scope, `group values=${group?.value}`);
          if (position?.value !== '5%4=1;columns=2,3') fail(scope, `position values=${position?.value}`);
          if (coordinate?.value !== '(1,2) (1,3) (9,2) (9,3)') fail(scope, `coordinates=${coordinate?.value}`);
          const currentKinds = state.mechanism.filter((m) => m.state === 'current').map((m) => m.id);
          const expectedCurrent = ['cd-grid', 'group-rule', 'position-rule', 'coordinate-rule', 'next-ab'][state.phase];
          if (currentKinds.length !== 1 || currentKinds[0] !== expectedCurrent) fail(scope, `phase ${state.phase} current=${currentKinds}, expected ${expectedCurrent}`);
          const values = state.mechanism.filter((m) => m.kind === 'cd-value');
          if (values.length !== 4) fail(scope, `lane 5 value records=${values.length}`);
          for (const [row, column] of [[1,2], [1,3], [9,2], [9,3]]) {
            const value = values.find((m) => m.id === `${row},${column}`);
            const expected = state.phase < 3 ? 'waiting' : 'selected';
            if (value?.state !== expected || value.value !== `${row},${column};lane=5`) fail(scope, `phase ${state.phase} value ${row},${column}=${JSON.stringify(value)}`);
          }
          if (state.owners.length !== 128) fail(scope, `grid cells=${state.owners.length}`);
          for (const cell of state.owners) {
            const [row, column] = cell.coordinate.split(',').map(Number);
            const expected = (row % 8) * 4 + Math.floor(column / 2);
            if (cell.owner !== expected) fail(scope, `cell ${cell.coordinate} owner=${cell.owner}, expected ${expected}`);
          }
          const expectedLaneValues = NEGATIVE ? 3 : 4;
          for (let lane = 0; lane < 32; lane++) {
            const expected = lane === 5 ? expectedLaneValues : 4;
            const count = state.owners.filter((cell) => cell.owner === lane).length;
            if (count !== expected) fail(scope, `lane ${lane} owns ${count}, expected ${expected}`);
          }
          const expectedKeys = state.phase >= 1 ? 1 : 0;
          if (state.mechanism.filter((m) => m.kind === 'blue-key').length !== expectedKeys) fail(scope, `phase ${state.phase} blue key count`);
          if (state.phase < FINAL_PHASE && state.mechanism.some((m) => m.kind === 'next-ab')) fail(scope, `phase ${state.phase} next card revealed early`);
          if (state.phase === FINAL_PHASE) {
            const next = state.mechanism.find((m) => m.kind === 'next-ab');
            if (next?.value !== 'A=8;B=4') fail(scope, `next values=${next?.value}`);
            for (const required of ['g = lane // 4', 't = lane % 4', '(1,2)', '(1,3)', '(9,2)', '(9,3)', 'C/D']) {
              if (!state.visibleText.includes(required)) fail(scope, `final missing ${required}`);
            }
          }
        } else if (STEP === 3) {
          const expectedRuleState = (at) => state.phase < at ? 'waiting' : state.phase === at ? 'current' : 'complete';
          for (const [kind, at] of [['a-fragment', 0], ['b-fragment', 1], ['ldmatrix-address', 2], ['ldmatrix-receive', 3]]) {
            if (mechState(kind) !== expectedRuleState(at)) fail(scope, `phase ${state.phase} ${kind}=${mechState(kind)}, expected ${expectedRuleState(at)}`);
          }
          const expectedCurrent = ['a-fragment', 'b-fragment', 'ldmatrix-address', 'ldmatrix-receive'][state.phase];
          const currentKinds = state.mechanism.filter((m) => m.state === 'current').map((m) => m.id);
          if (currentKinds.length !== 1 || currentKinds[0] !== expectedCurrent) fail(scope, `phase ${state.phase} current=${currentKinds}, expected ${expectedCurrent}`);
          const currentRecord = state.mechanism.find((m) => m.id === expectedCurrent);
          if (currentRecord?.accent !== 'var(--accent)') fail(scope, `phase ${state.phase} ${expectedCurrent} lacks a visible accent: ${currentRecord?.accent}`);
          if (state.mechanism.filter((m) => m.kind === 'blue-key').length !== 1) fail(scope, `phase ${state.phase} blue swatch missing`);
          const expectedValues = {
            'a-fragment': '(1,2) (1,3) (9,2) (9,3) (1,10) (1,11) (9,10) (9,11)',
            'b-fragment': '(2,1) (3,1) (10,1) (11,1)',
            'ldmatrix-address': 'lane=5;row=5',
            'ldmatrix-receive': 'lane=5;row=1;columns=2,3',
          };
          for (const [kind, value] of Object.entries(expectedValues)) {
            const actual = state.mechanism.find((m) => m.kind === kind)?.value;
            if (actual !== value) fail(scope, `${kind} values=${actual}, expected ${value}`);
          }
          if (state.phase < 2 && state.visibleText.includes('lane 5 → row 5 address')) fail(scope, `phase ${state.phase} address result revealed early`);
          if (state.phase < 3 && state.visibleText.includes('lane 5 → row 1, columns 2, 3')) fail(scope, `phase ${state.phase} receive result revealed early`);
          if (state.phase === FINAL_PHASE) {
            const shared = ['(1,10)', '(1,11)', '(9,10)', '(9,11)', '(2,1)', '(3,1)', '(10,1)', '(11,1)', 'ldmatrix.x1'];
            const roles = lang === 'zh' ? ['地址', '接收', '第 5 行', '第 1 行', '第 2, 3 列'] : ['ADDRESS', 'RECEIVE', 'row 5', 'row 1', 'columns 2, 3'];
            for (const required of [...shared, ...roles]) {
              if (!state.visibleText.includes(required)) fail(scope, `final missing ${required}`);
            }
          }
        } else if (STEP === 4) {
          const expectedRuleState = (at) => state.phase < at ? 'waiting' : state.phase === at ? 'current' : 'complete';
          const expectedCurrent = ['hopper-b-tile', 'hopper-descriptor', 'hopper-next-group', 'hopper-mismatch', 'hopper-wgmma', 'hopper-result'][state.phase];
          const expectedStates = {
            'hopper-b-tile': state.phase === 0 ? 'current' : 'complete',
            'hopper-descriptor': expectedRuleState(1),
            'hopper-next-group': expectedRuleState(2),
            'hopper-mismatch': expectedRuleState(3),
            'hopper-wgmma': expectedRuleState(4),
            'hopper-result': state.phase >= 5 ? 'current' : 'waiting',
          };
          for (const [kind, expected] of Object.entries(expectedStates)) {
            if (mechState(kind) !== expected) fail(scope, `phase ${state.phase} ${kind}=${mechState(kind)}, expected ${expected}`);
          }
          const currentKinds = state.mechanism.filter((m) => m.state === 'current').map((m) => m.id);
          if (currentKinds.length !== 1 || currentKinds[0] !== expectedCurrent) fail(scope, `phase ${state.phase} current=${currentKinds}, expected ${expectedCurrent}`);
          const currentRecord = state.mechanism.find((m) => m.id === expectedCurrent);
          if (currentRecord?.accent !== 'var(--accent)') fail(scope, `phase ${state.phase} ${expectedCurrent} lacks a visible accent: ${currentRecord?.accent}`);
          if (state.phase === 4 && state.mechanism.find((m) => m.kind === 'hopper-b-tile')?.accent === 'var(--accent)') fail(scope, 'phase 4 highlights both the B tile and WGMMA');
          const expectedSdo = NEGATIVE ? 65 : 64;
          const expectedValues = {
            'hopper-b-tile': 'B0=3;at=0x0000;layout=K-major;swizzle=128B',
            'hopper-descriptor': `bits=64;start=0x0000;ldo=1;sdo=${expectedSdo};base=0;swizzle=128B;unit=16B;tmaRow=1;tmaSlot=2;wrongSlot=3;wrongChunk=2;wrongB=5`,
            'hopper-next-group': `8x128=1024;sdo=${expectedSdo};${expectedSdo}x16=1024;next=0x0400`,
            'hopper-mismatch': 'row=1;request=3;slot=3;read=2;B=5;D=14',
            'hopper-wgmma': `A0=2@registers;B0=3@SMEM;C0=4@registers;row=1;slot=2;logical=3;warps=4;threadsPerWarp=32;threads=${NEGATIVE ? 129 : 128};scope=warpgroup`,
            'hopper-result': 'D0=10;at=registers;consumer=output processing',
          };
          for (const [kind, value] of Object.entries(expectedValues)) {
            const actual = state.mechanism.find((m) => m.kind === kind)?.value;
            if (actual !== value) fail(scope, `${kind} values=${actual}, expected ${value}`);
          }
          if (!state.captionText.includes('WGMMA') || !state.captionText.includes('warpgroup') || !state.captionText.includes('128')) {
            fail(scope, `phase ${state.phase} caption lost the WGMMA warpgroup scope`);
          }
          if (state.phase >= 4) {
            const arithmetic = width < 600 ? 'warpgroup 4×32=128' : lang === 'zh' ? '4×32=128' : '4 × 32 = 128 threads';
            if (!state.visibleText.includes('warpgroup') || !state.visibleText.includes(arithmetic)) {
              fail(scope, `phase ${state.phase} visible WGMMA warpgroup arithmetic missing: ${arithmetic}`);
            }
          }
          if (state.mechanism.filter((m) => m.kind === 'blue-key').length !== 1) fail(scope, `phase ${state.phase} blue key missing`);
          if (state.phase < 2 && state.visibleText.includes('0x0400')) fail(scope, `phase ${state.phase} next-group result revealed early`);
          if (state.phase < 3 && /D0=10|2 × 5 \+ 4 = 14|2×5\+4=14/.test(state.visibleText)) fail(scope, `phase ${state.phase} mismatch or result revealed early`);
          if (state.phase < 5 && /D0=10/.test(state.visibleText)) fail(scope, `phase ${state.phase} result revealed early`);
          if (state.phase === FINAL_PHASE) {
            const required = ['64-bit descriptor', '0x0000', '0x0400', '128 B', 'wgmma', 'A0=2', 'B0=3', 'C0=4', 'D0=10', 'registers', 'first byte', 'fixed jump', 'pattern edge', '3 XOR', 'slot 3', 'logical 2', 'slot 2', '14', lang === 'zh' ? 'K 沿每行' : 'K across'];
            for (const text of required) {
              if (!state.visibleText.includes(text)) fail(scope, `final missing ${text}`);
            }
          }
        } else if (STEP === 5) {
          const expectedRuleState = (at) => state.phase < at ? 'waiting' : state.phase === at ? 'current' : 'complete';
          const expectedCurrent = ['blackwell-async', 'blackwell-mma', 'blackwell-tmem-result', 'blackwell-load', 'blackwell-output'][state.phase];
          const expectedStates = {
            'blackwell-async': state.phase === 0 ? 'current' : 'complete',
            'blackwell-mma': expectedRuleState(1),
            'blackwell-tmem-result': expectedRuleState(2),
            'blackwell-load': expectedRuleState(3),
            'blackwell-output': state.phase >= 4 ? 'current' : 'waiting',
          };
          for (const [kind, expected] of Object.entries(expectedStates)) {
            if (mechState(kind) !== expected) fail(scope, `phase ${state.phase} ${kind}=${mechState(kind)}, expected ${expected}`);
          }
          const currentKinds = state.mechanism.filter((m) => m.state === 'current').map((m) => m.id);
          if (currentKinds.length !== 1 || currentKinds[0] !== expectedCurrent) fail(scope, `phase ${state.phase} current=${currentKinds}, expected ${expectedCurrent}`);
          const currentRecord = state.mechanism.find((m) => m.id === expectedCurrent);
          if (currentRecord?.accent !== 'var(--accent)') fail(scope, `phase ${state.phase} ${expectedCurrent} lacks a visible accent: ${currentRecord?.accent}`);
          const expectedWaits = NEGATIVE ? 3 : 2;
          const expectedValues = {
            'blackwell-async': `waits=${expectedWaits};mma=1;load=1;async=start now,finish later`,
            'blackwell-mma': 'A0=2@SMEM;B0=3@SMEM;C0=4@TMEM;instruction=tcgen05.mma',
            'blackwell-tmem-result': 'D0=10;at=TMEM;consumer=tcgen05.ld',
            'blackwell-load': 'D0=10;from=TMEM;to=registers;wait=tcgen05.wait::ld',
            'blackwell-output': 'D0=10;at=registers;consumer=output processing',
          };
          for (const [kind, value] of Object.entries(expectedValues)) {
            const actual = state.mechanism.find((m) => m.kind === kind)?.value;
            if (actual !== value) fail(scope, `${kind} values=${actual}, expected ${value}`);
          }
          if (state.mechanism.filter((m) => m.kind === 'blue-key').length !== 1) fail(scope, `phase ${state.phase} blue key missing`);
          if (state.phase < 2 && state.visibleText.includes('D0=10')) fail(scope, `phase ${state.phase} D0 revealed before MMA completion`);
          if (state.phase < 3 && state.visibleText.includes('TMEM → registers')) fail(scope, `phase ${state.phase} register load revealed early`);
          const outputRead = lang === 'zh' ? '输出可以读取' : 'output may read';
          if (state.phase < 4 && state.visibleText.includes(outputRead)) fail(scope, `phase ${state.phase} output read revealed early`);
          if (state.phase === FINAL_PHASE) {
            const required = ['2 waits', 'tcgen05.mma', 'tcgen05.ld', 'tcgen05.wait::ld', 'D0=10', 'TMEM', 'registers', outputRead,
              lang === 'zh' ? 'MMA = 矩阵乘加' : 'MMA = matrix multiply-add',
              lang === 'zh' ? 'async = 现在开始，稍后完成' : 'async = start now, finish later',
              lang === 'zh' ? '按块' : 'block multipliers'];
            for (const text of required) {
              if (!state.visibleText.includes(text)) fail(scope, `final missing ${text}`);
            }
            if (!state.visibleText.includes(lang === 'zh' ? '装入完成' : 'load complete')) fail(scope, 'final load completion missing');
          }
        } else {
          const expectedRuleState = (at) => state.phase < at ? 'waiting' : state.phase === at ? 'current' : 'complete';
          const expectedCurrent = ['scale-definition', 'scale-input', 'scale-tma', 'scale-cp', 'scale-mma', 'generation-summary'][state.phase];
          const expectedStates = {
            'scale-definition': state.phase === 0 ? 'current' : 'complete',
            'scale-input': expectedRuleState(1),
            'scale-tma': expectedRuleState(2),
            'scale-cp': expectedRuleState(3),
            'scale-mma': state.phase < 4 ? 'waiting' : state.phase === 4 ? 'current' : 'complete',
            'generation-summary': state.phase === FINAL_PHASE ? 'current' : 'waiting',
          };
          for (const [kind, expected] of Object.entries(expectedStates)) {
            if (mechState(kind) !== expected) fail(scope, `phase ${state.phase} ${kind}=${mechState(kind)}, expected ${expected}`);
          }
          const currentKinds = state.mechanism.filter((m) => m.state === 'current').map((m) => m.id);
          if (currentKinds.length !== 1 || currentKinds[0] !== expectedCurrent) fail(scope, `phase ${state.phase} current=${currentKinds}, expected ${expectedCurrent}`);
          const currentRecord = state.mechanism.find((m) => m.id === expectedCurrent);
          if (currentRecord?.accent !== 'var(--accent)') fail(scope, `phase ${state.phase} ${expectedCurrent} lacks a visible accent: ${currentRecord?.accent}`);
          const expectedSfa = NEGATIVE ? 0.6 : 0.5;
          const expectedValues = {
            'scale-definition': `SFA0=${expectedSfa};SFB0=2;scaledA=1;scaledB=6`,
            'scale-input': 'A0=2;B0=3;SFA0=0.5;SFB0=2;at=GMEM',
            'scale-tma': 'A0=2;B0=3;SFA0=0.5;SFB0=2;from=GMEM;to=SMEM',
            'scale-cp': 'SFA0=0.5;SFB0=2;from=SMEM;to=TMEM;instruction=tcgen05.cp',
            'scale-mma': 'scaledA=1;scaledB=6;C0=4;D0=10;result=TMEM',
            'generation-summary': 'Ampere=D@registers;Hopper=D@registers;Blackwell=D+scales@TMEM',
          };
          for (const [kind, value] of Object.entries(expectedValues)) {
            const actual = state.mechanism.find((m) => m.kind === kind)?.value;
            if (actual !== value) fail(scope, `${kind} values=${actual}, expected ${value}`);
          }
          if (state.mechanism.filter((m) => m.kind === 'blue-key').length !== 1) fail(scope, `phase ${state.phase} blue key missing`);
          const ab = state.mechanism.find((m) => m.kind === 'ab-record');
          const scales = state.mechanism.find((m) => m.kind === 'scale-record');
          const expectedAbState = state.phase < 1 ? undefined : state.phase === 1 ? 'gmem' : 'smem';
          const expectedScaleState = state.phase < 1 ? undefined : state.phase === 1 ? 'gmem' : state.phase === 2 ? 'smem' : 'tmem';
          if (ab?.state !== expectedAbState) fail(scope, `phase ${state.phase} A/B state=${ab?.state}, expected ${expectedAbState}`);
          if (scales?.state !== expectedScaleState) fail(scope, `phase ${state.phase} scale state=${scales?.state}, expected ${expectedScaleState}`);
          if (ab && ab.value !== `A0=2;B0=3;at=${state.phase === 1 ? 'GMEM' : 'SMEM'}`) fail(scope, `phase ${state.phase} A/B values=${ab.value}`);
          if (scales && scales.value !== `SFA0=0.5;SFB0=2;at=${state.phase === 1 ? 'GMEM' : state.phase === 2 ? 'SMEM' : 'TMEM'}`) fail(scope, `phase ${state.phase} scale values=${scales.value}`);
          if (state.phase === 2 || state.phase === 3) {
            const previous = states.find((item) => item.phase === state.phase - 1);
            for (const [kind, record] of [['ab-record', ab], ['scale-record', scales]]) {
              if (kind === 'ab-record' && state.phase === 3) continue;
              const before = previous?.mechanism.find((m) => m.kind === kind);
              if (!before || !record || Math.abs(before.x - record.x) <= 1) fail(scope, `phase ${state.phase} ${kind} did not change storage position`);
            }
          }
          if (state.phase < 4 && state.visibleText.includes('D0=10')) fail(scope, `phase ${state.phase} scaled result revealed early`);
          if (state.phase === 3 && !state.visibleText.includes('tcgen05.cp')) fail(scope, 'copy instruction name missing');
          if (state.phase === 4 && !state.visibleText.includes('1×6+4=10')) fail(scope, 'scaled arithmetic missing');
          if (state.phase === FINAL_PHASE) {
            const required = ['scale factor', 'SFA0', 'SFB0', 'GMEM', 'SMEM', 'TMEM', 'D0=10', '1×6+4=10', 'tcgen05.cp', 'AMPERE', 'HOPPER', 'BLACKWELL', 'registers'];
            if (width === 1440) required.push('tcgen05.mma');
            for (const text of required) {
              if (!state.visibleText.includes(text)) fail(scope, `final missing ${text}`);
            }
            const summary = state.mechanism.find((m) => m.kind === 'generation-summary');
            if (summary?.value !== 'Ampere=D@registers;Hopper=D@registers;Blackwell=D+scales@TMEM') fail(scope, 'three-generation summary missing');
          }
        }
        if ((lang === 'en' && width === 1440) || (lang === 'zh' && width === 390)) {
          const label = state.phase === FINAL_PHASE ? 'final' : `p${state.phase}`;
          writeFileSync(`${OUT}s${STEP}-${lang}-${width}-${entry}-${label}.png`, await page.screenshot());
        }
      }
      if (seen.has(FINAL_PHASE)) break;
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
    const expectedCounter = `${String(STEP).padStart(2, '0')} / ${String(TOTAL).padStart(2, '0')}`;
    if (record.counter !== expectedCounter || !record.heading?.includes(expectedHeading)) fail(scope, `wrong drawer step: ${record.counter} ${record.heading}`);
    if (record.bodyOverflow > 1 || record.documentOverflow > 1 || record.captionOverflow > 1) fail(scope, `drawer overflow body=${record.bodyOverflow} page=${record.documentOverflow} caption=${record.captionOverflow}`);
    if (!record.mathCount || record.formulaOverflow.some((n) => n > 1) || record.mathOverflow.some((n) => n > 1) || record.tableOverflow.some((n) => n > 1)) fail(scope, 'formula or table overflow');
    if (record.rawMath || record.katexErrors) fail(scope, 'raw math or KaTeX error');
    if (record.minStageFont < 10) fail(scope, `drawer-open stage font ${record.minStageFont}`);
    const requiredDeep = STEP === 1
      ? ['Ampere', 'Hopper', 'Blackwell', 'A0', 'B0', 'C0', 'D0', 'tcgen05.ld', '128', '32', '3a24144defa6da03d4ab8a1dfcf513b18007d15f']
      : STEP === 2
        ? ['lane 5', '(1,2)', '(1,3)', '(9,2)', '(9,3)', '3a24144defa6da03d4ab8a1dfcf513b18007d15f']
        : STEP === 3
          ? ['lane 5', '(1,10)', '(9,11)', '(10,1)', 'ldmatrix.x1', lang === 'zh' ? '第 4 步' : 'Step 4', '3a24144defa6da03d4ab8a1dfcf513b18007d15f']
          : STEP === 4
            ? ['64', 'sdo', '0x0400', 'RS', 'Dwrong', '14', 'WGMMA', 'warpgroup', '128', lang === 'zh' ? '无 swizzle' : 'no-swizzle', lang === 'zh' ? '第 46 章第 5 步' : 'Ch. 46 Step 5', lang === 'zh' ? '第 5 步' : 'Step 5', '3a24144defa6da03d4ab8a1dfcf513b18007d15f']
            : STEP === 5
              ? ['2 waits', 'tcgen05.wait::ld', 'D0', lang === 'zh' ? 'MMA 完成' : 'MMA complete', lang === 'zh' ? '第 6 步' : 'Step 6', '3a24144defa6da03d4ab8a1dfcf513b18007d15f']
              : ['tcgen05.cp', 'SFA0', 'SFB0', 'scale_vec', lang === 'zh' ? '第 48 章' : 'Ch. 48', '3a24144defa6da03d4ab8a1dfcf513b18007d15f'];
    for (const required of requiredDeep) {
      if (!record.text.includes(required)) fail(scope, `deep missing ${required}`);
    }
    if (!record.text.includes(lang === 'zh' ? '不在本步深入展开' : 'Not expanded in this deep dive')) fail(scope, 'deep scope boundary missing');
    await page.press('Tab');
    const tabInside = await page.evaluate(`document.querySelector('#deep-panel').contains(document.activeElement)`);
    if (!tabInside) fail(scope, 'Tab escaped drawer');
    if ((lang === 'en' && width === 1440) || (lang === 'zh' && width === 390)) writeFileSync(`${OUT}s${STEP}-${scope}.png`, await page.screenshot());
    await page.press('Escape');
    await waitFor(page, `!document.querySelector('#deep-panel')?.open && document.activeElement?.classList.contains('deep')`);
    const closed = await page.evaluate(`(() => ({ open: document.querySelector('#deep-panel')?.open, focusReturned: document.activeElement?.classList.contains('deep') }))()`);
    if (closed.open || !closed.focusReturned) fail(scope, 'Escape or focus return failed');
    deepEntries.push({ scope, lang, width, height, ...record, tabInside, closed });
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
  if (!SKIP_DEEP) for (const lang of ['en', 'zh']) for (const width of [1440, 360, 390, 430]) await deepEntry(lang, width, width === 1440 ? 900 : 844);
} finally {
  await browser.close();
}

const stageStateCount = stageEntries.reduce((sum, entry) => sum + entry.states.length, 0);
const report = {
  step: STEP, totalSteps: TOTAL,
  entryMatrixNote: STEP === 1
    ? 'Chapter opening: direct ?step=1 entries; the new part has no required prior-chapter question.'
    : STEP === 2
      ? 'Step 2 covers direct ?step=2 and previous-step arrow entry for English desktop, Chinese desktop and Chinese 390px.'
      : `Step ${STEP} covers direct ?step=${STEP} and previous-step arrow entry for English desktop, Chinese desktop and Chinese 390px.`,
  stageEntryCount: stageEntries.length, stageStateCount,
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
