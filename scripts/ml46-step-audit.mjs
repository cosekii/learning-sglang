import { mkdirSync, writeFileSync } from 'node:fs';
import { launch, sleep } from './lib/browser.mjs';

const BASE = process.env.BASE || 'http://localhost:4994/learning-sglang/ml-sys/ch/46-tensor-memory-transfer/';
const OUT = process.env.OUT || new URL('../.bot/out/ml46-audit/', import.meta.url).pathname;
const STEP = Number(process.env.STEP || 1);
const TOTAL = Number(process.env.TOTAL || 1);
const FINAL_PHASE = STEP === 1 ? 5 : STEP === 2 ? 6 : 3;
const NEGATIVE = process.env.NEGATIVE === '1';
const ENTRY = process.env.ENTRY || 'all';
mkdirSync(OUT, { recursive: true });
const browser = await launch({ port: 0 });
const failures = [];
const stageEntries = [];
const deepEntries = [];
const seamEntries = [];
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
    textFill: el.querySelector('text') ? getComputedStyle(el.querySelector('text')).fill : null,
    x: el.getBoundingClientRect().x,
    y: el.getBoundingClientRect().y,
    text: el.textContent.replace(/\\s+/g, ' ').trim(),
  }));
  const vars = new Set();
  for (const el of svg.querySelectorAll('*')) for (const name of ['fill', 'stroke']) {
    const match = (el.getAttribute(name) || '').match(/var\((--[^,)]+)\)/);
    if (match) vars.add(match[1]);
  }
  const undefinedVars = [...vars].filter((name) => !getComputedStyle(svg).getPropertyValue(name).trim());
  const firstRect = fig.querySelector('rect');
  const firstFill = firstRect ? getComputedStyle(firstRect).fill : null;
  const blueKeyRect = svg.querySelector('[data-mech="blue-key"] rect');
  const accentStroke = blueKeyRect ? getComputedStyle(blueKeyRect).stroke : null;
  const controls = document.querySelector('.controls')?.getBoundingClientRect();
  const counter = document.querySelector('.counter')?.getBoundingClientRect();
  const captionEl = document.querySelector('.caption');
  return {
    phase: +fig.dataset.animationPhase,
    finalPhase: +fig.dataset.animationFinalPhase,
    counter: document.querySelector('.counter')?.textContent.replace(/\\s+/g, ' ').trim(),
    aria: svg.getAttribute('aria-label'),
    captionText: captionEl?.textContent.replace(/\\s+/g, ' ').trim(),
    captionOverflow: captionEl ? captionEl.scrollHeight - captionEl.clientHeight : null,
    visibleText: texts.map((r) => r.text).join(' | '),
    minFont: texts.length ? Math.min(...texts.map((r) => r.size)) : null,
    overflow, overlaps, footnoteCollisions, undefinedVars, firstFill, accentStroke, mechanism,
    documentOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    controlsBottom: controls?.bottom,
    counterBottom: counter?.bottom,
    svgHeight: sr.height,
    documentHeight: document.documentElement.scrollHeight,
    viewportHeight: innerHeight,
  };
})()`;
new Function(stateExpression);
if (!stateExpression.includes('replace(/\\s+/g')) throw new Error('mechanism whitespace guard drifted');

const ROWS = [0, 1, 2, 127];
const OFFSETS = [0, 8192, 16384, 1040384];
const revealPhase = (row) => row === 0 ? 2 : row === 1 ? 3 : 4;
const expectedRowState = (row, phase) => phase < revealPhase(row) ? 'hidden' : phase === revealPhase(row) && row !== 127 ? 'current' : 'located';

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
        signatures.add(state.mechanism.map((m) => `${m.kind}:${m.id}:${m.state}:${m.value}:${m.highlighted}:${m.textFill}:${m.x}:${m.y}:${m.text}`).join('|'));
        const expectedCounter = `${String(STEP).padStart(2, '0')} / ${String(TOTAL).padStart(2, '0')}`;
        if (state.counter !== expectedCounter) fail(scope, `counter ${state.counter}, expected ${expectedCounter}`);
        if (state.aria !== state.captionText) fail(scope, `ARIA/caption mismatch phase ${state.phase}`);
        for (const item of state.overflow) fail(scope, `phase ${state.phase} overflow ${JSON.stringify(item)}`);
        for (const item of state.overlaps) fail(scope, `phase ${state.phase} overlap ${JSON.stringify(item)}`);
        for (const item of state.footnoteCollisions) fail(scope, `phase ${state.phase} footnote collision ${JSON.stringify(item)}`);
        for (const name of state.undefinedVars) fail(scope, `undefined colour ${name}`);
        if (state.firstFill === 'rgb(0, 0, 0)') fail(scope, 'shape fell back to black');
        if (state.documentOverflow > 1 || state.captionOverflow > 1) fail(scope, `page=${state.documentOverflow} caption=${state.captionOverflow}`);
        if (state.minFont < 10) fail(scope, `phase ${state.phase} font ${state.minFont}`);
        if (width < 600 && (state.controlsBottom > height + 1 || state.counterBottom > height + 1)) {
          fail(scope, `controls below viewport controls=${state.controlsBottom} counter=${state.counterBottom} height=${height}`);
        }
        const phase = state.phase;
        const mechState = (kind, id) => state.mechanism.find((m) => m.kind === kind && (!id || m.id === id))?.state;
        if (STEP === 1) {
        if (mechState('tile-shape') !== (phase === 0 ? 'current' : 'located')) fail(scope, `phase ${phase} tile state`);
        if (mechState('matrix-shape') !== (phase === 0 ? 'waiting' : phase === 1 ? 'current' : 'located')) fail(scope, `phase ${phase} matrix state`);
        const segments = state.mechanism.filter((m) => m.kind === 'segment');
        if (segments.length !== 4) fail(scope, `phase ${phase} segment records=${segments.length}`);
        for (let i = 0; i < ROWS.length; i++) {
          const row = ROWS[i];
          const segment = segments.find((m) => m.id === `row-${row}`);
          if (!segment) { fail(scope, `missing row ${row}`); continue; }
          const expectedState = expectedRowState(row, phase);
          if (segment.state !== expectedState) fail(scope, `phase ${phase} row ${row} state=${segment.state}, expected ${expectedState}`);
          if (segment.value !== String(OFFSETS[i])) fail(scope, `phase ${phase} row ${row} offset=${segment.value}, expected ${OFFSETS[i]}`);
          if (expectedState === 'hidden' && segment.text) fail(scope, `phase ${phase} row ${row} revealed early: ${segment.text}`);
          if (expectedState !== 'hidden' && !segment.text.includes('128 B')) fail(scope, `phase ${phase} row ${row} lacks visible length`);
        }
        const blueTargets = state.mechanism.filter((m) => m.state === 'current' && ['tile-shape', 'matrix-shape', 'segment', 'span-account'].includes(m.kind));
        if (blueTargets.length !== 1) fail(scope, `phase ${phase} blue targets=${blueTargets.map((m) => m.id)}`);
        if (state.mechanism.filter((m) => m.kind === 'blue-key').length !== 1) fail(scope, `phase ${phase} blue key missing`);
        const tileAccounts = state.mechanism.filter((m) => m.kind === 'tile-account');
        const spanAccounts = state.mechanism.filter((m) => m.kind === 'span-account');
        if (tileAccounts.length !== (phase === FINAL_PHASE ? 1 : 0) || spanAccounts.length !== (phase === FINAL_PHASE ? 1 : 0)) {
          fail(scope, `phase ${phase} account counts tile=${tileAccounts.length} span=${spanAccounts.length}`);
        }
        if (phase === FINAL_PHASE) {
          const expectedPayload = NEGATIVE ? 16385 : 16384;
          if (tileAccounts[0]?.value !== String(expectedPayload)) fail(scope, `payload=${tileAccounts[0]?.value}, expected ${expectedPayload}`);
          if (spanAccounts[0]?.value !== '1040512') fail(scope, `span=${spanAccounts[0]?.value}`);
          if (tileAccounts[0]?.state !== 'located' || spanAccounts[0]?.state !== 'current') fail(scope, 'final account highlight drifted');
          for (const required of ['C0 = A0 × B0', lang === 'zh' ? (width < 600 ? '需要 A0' : '矩阵计算需要 A0') : width < 600 ? 'needs A0' : 'the matrix calculation needs A0', lang === 'zh' ? '新' : width < 600 ? 'NEW A0' : 'NEW LARGER A0', '128 × 64', '128 B', '8,192 B', '16,384 B', '16 KiB', '4,096 × 2 B', '8,192 − 128', '128 × 128 B', '0.992 MiB', width < 600 ? '127×8,192' : '127 × 8,192']) {
            if (!state.visibleText.includes(required) && !state.captionText.includes(required)) fail(scope, `final missing ${required}`);
          }
          if (width === 1440 && !state.visibleText.includes('1,040,512 B')) fail(scope, 'desktop missing exact span bytes');
        }
        } else if (STEP === 2) {
          const expected = {
            'address-pattern': phase === 0 ? 'current' : 'located',
            'host-tensor-map': phase < 1 ? 'hidden' : phase === 1 ? 'current' : 'created',
            'descriptor-origin': phase < 2 ? 'hidden' : phase === 2 ? 'current' : 'located',
            'descriptor-stride': phase < 3 ? 'hidden' : phase === 3 ? 'current' : 'located',
            'descriptor-box': phase < 4 ? 'hidden' : phase === 4 ? 'current' : 'located',
            'box-start': phase < 4 ? 'hidden' : 'located',
            'address-rule': phase < 5 ? 'hidden' : phase === 5 ? 'current' : 'located',
            'second-coordinate': phase < 6 ? 'hidden' : 'current',
          };
          for (const [kind, expectedState] of Object.entries(expected)) {
            if (mechState(kind) !== expectedState) fail(scope, `phase ${phase} ${kind}=${mechState(kind)}, expected ${expectedState}`);
          }
          const origin = state.mechanism.find((m) => m.kind === 'descriptor-origin');
          const stride = state.mechanism.find((m) => m.kind === 'descriptor-stride');
          const box = state.mechanism.find((m) => m.kind === 'descriptor-box');
          const boxStart = state.mechanism.find((m) => m.kind === 'box-start');
          const rule = state.mechanism.find((m) => m.kind === 'address-rule');
          const host = state.mechanism.find((m) => m.kind === 'host-tensor-map');
          const second = state.mechanism.find((m) => m.kind === 'second-coordinate');
          if (phase >= 1 && host?.value !== 'cuTensorMapEncodeTiled|128') fail(scope, `host tensor map=${host?.value}`);
          if (phase >= 6 && second?.value !== '64,0|128') fail(scope, `second coordinate=${second?.value}`);
          if (origin?.value !== '4096x128') fail(scope, `globalDim=${origin?.value}`);
          const expectedStride = NEGATIVE ? 8193 : 8192;
          if (stride?.value !== String(expectedStride)) fail(scope, `globalStride=${stride?.value}, expected ${expectedStride}`);
          if (box?.value !== '64x128') fail(scope, `boxDim=${box?.value}`);
          if (boxStart?.value !== '0,0') fail(scope, `box start=${boxStart?.value}`);
          if (rule?.value !== OFFSETS.join(',')) fail(scope, `address-rule offsets=${rule?.value}`);
          const segments = state.mechanism.filter((m) => m.kind === 'segment');
          if (segments.length !== 4) fail(scope, `phase ${phase} segment records=${segments.length}`);
          for (let i = 0; i < ROWS.length; i++) {
            const segment = segments.find((m) => m.id === `row-${ROWS[i]}`);
            if (!segment || segment.state !== 'located' || segment.value !== String(OFFSETS[i]) || !segment.text.includes('128 B')) {
              fail(scope, `phase ${phase} row ${ROWS[i]} changed or missing`);
            }
          }
          const blueTargets = state.mechanism.filter((m) => m.state === 'current' && ['address-pattern', 'host-tensor-map', 'descriptor-origin', 'descriptor-stride', 'descriptor-box', 'address-rule', 'second-coordinate'].includes(m.kind));
          if (blueTargets.length !== 1) fail(scope, `phase ${phase} blue targets=${blueTargets.map((m) => m.id)}`);
          const highlighted = state.mechanism.filter((m) => m.highlighted);
          const expectedHighlight = ['address-pattern', 'host-tensor-map', 'descriptor-origin', 'descriptor-stride', 'descriptor-box', 'address-rule', 'second-coordinate'][phase];
          if (highlighted.length !== (phase === 0 ? 0 : 1) || (phase > 0 && highlighted[0]?.kind !== expectedHighlight)) {
            fail(scope, `phase ${phase} visible highlight=${highlighted.map((m) => m.kind)}, expected ${expectedHighlight}`);
          }
          if (highlighted.some((m) => !state.accentStroke || m.textFill !== state.accentStroke)) {
            fail(scope, `phase ${phase} highlight colour=${highlighted.map((m) => m.textFill)}, accent=${state.accentStroke}`);
          }
          if (state.mechanism.filter((m) => m.kind === 'blue-key').length !== 1) fail(scope, `phase ${phase} blue key missing`);
          if (phase < 5 && rule?.text) fail(scope, `phase ${phase} address rule revealed early`);
          if (phase < 6 && second?.text) fail(scope, `phase ${phase} second coordinate revealed early`);
          if (phase === FINAL_PHASE) {
            for (const required of [lang === 'zh' ? '首地址' : 'first address', 'globalDim', 'globalStrides', 'boxDim', 'tensorCoords', 'cuTensorMapEncodeTiled', 'tensorMap', '128 B', width < 600 ? '64,0' : '64, 0', '64–127', 'B + 128 B', width < 600 ? 'address(0,r)' : 'address(c,r)', '8,192 B', '1,040,384 B', lang === 'zh' ? '16 B 的整数倍' : 'multiple of 16 B', ...(width === 1440 ? [lang === 'zh' ? '内部字段不可见' : 'fields hidden'] : [])]) {
              if (!state.visibleText.includes(required)) fail(scope, `final missing ${required}`);
            }
          }
        } else if (STEP === 3) {
          const expected = {
            'saved-rule': phase === 0 ? 'current' : 'located',
            'copy-instruction': phase === 0 ? 'waiting' : phase === 1 ? 'current' : 'issued',
            'smem-tile': phase < 3 ? 'waiting' : 'current',
          };
          for (const [kind, expectedState] of Object.entries(expected)) {
            if (mechState(kind) !== expectedState) fail(scope, `phase ${phase} ${kind}=${mechState(kind)}, expected ${expectedState}`);
          }
          const saved = state.mechanism.find((m) => m.kind === 'saved-rule');
          const instruction = state.mechanism.find((m) => m.kind === 'copy-instruction');
          const smem = state.mechanism.find((m) => m.kind === 'smem-tile');
          if (saved?.value !== '4096x128|64x128|0,0') fail(scope, `saved rule=${saved?.value}`);
          if (instruction?.value !== '2d|0,0|1') fail(scope, `instruction=${instruction?.value}`);
          const expectedPayload = phase < 3 ? 0 : NEGATIVE ? 16385 : 16384;
          if (smem?.value !== String(expectedPayload)) fail(scope, `tile bytes=${smem?.value}, expected ${expectedPayload}`);
          const packets = state.mechanism.filter((m) => m.kind === 'copy-packet');
          if (packets.length !== 1) fail(scope, `phase ${phase} packets=${packets.length}`);
          const expectedPacketState = phase < 2 ? 'source' : phase === 2 ? 'current' : 'gathered';
          if (packets[0] && (packets[0].state !== expectedPacketState || packets[0].value !== '128x64|16384')) {
            fail(scope, `phase ${phase} packet state/value=${packets[0].state}/${packets[0].value}, expected ${expectedPacketState}`);
          }
          const segments = state.mechanism.filter((m) => m.kind === 'global-segment');
          if (segments.length !== 4) fail(scope, `phase ${phase} global segments=${segments.length}`);
          for (let i = 0; i < ROWS.length; i++) {
            const segment = segments.find((m) => m.id === `row-${ROWS[i]}`);
            if (!segment || segment.state !== 'located' || segment.value !== String(OFFSETS[i])) fail(scope, `phase ${phase} source row ${ROWS[i]} changed`);
          }
          const currentTargets = state.mechanism.filter((m) => m.state === 'current' && ['saved-rule', 'copy-instruction', 'copy-packet', 'smem-tile'].includes(m.kind));
          const expectedCurrent = ['saved-rule', 'copy-instruction', 'copy-packet', 'smem-tile'][phase];
          if (currentTargets.length !== 1 || currentTargets[0]?.kind !== expectedCurrent) fail(scope, `phase ${phase} current=${currentTargets.map((m) => m.kind)}, expected ${expectedCurrent}`);
          const highlighted = state.mechanism.filter((m) => m.highlighted);
          const expectedHighlightCount = phase === 2 ? 0 : 1;
          if (highlighted.length !== expectedHighlightCount || (phase !== 2 && highlighted[0]?.kind !== expectedCurrent)) fail(scope, `phase ${phase} visible highlight=${highlighted.map((m) => m.kind)}, expected ${expectedCurrent}`);
          if (phase !== 2 && highlighted.some((m) => !state.accentStroke || m.textFill !== state.accentStroke)) fail(scope, `phase ${phase} highlight colour=${highlighted.map((m) => m.textFill)}, accent=${state.accentStroke}`);
          if (state.mechanism.filter((m) => m.kind === 'blue-key').length !== 1) fail(scope, `phase ${phase} blue key missing`);
          for (const forbidden of ['done-signal', 'reader']) if (state.mechanism.some((m) => m.kind === forbidden)) fail(scope, `phase ${phase} completion mechanism leaked into gather step`);
          if (phase === FINAL_PHASE) {
            for (const required of ['TMA', lang === 'zh' ? '一条拷贝指令' : 'one copy instruction', lang === 'zh' ? (width < 600 ? '一条指令 ≠ 一次硬件读写' : '一条指令 ≠ 一次内存访问') : width < 600 ? '1 instruction ≠ 1 hardware read/write' : 'one instruction ≠ one memory access', width < 600 ? '(0,0)' : '(0, 0)', '16 KiB', '16,384 B', lang === 'zh' ? '小存储' : width < 600 ? 'SMALL' : 'small', lang === 'zh' ? '分开' : 'separated', lang === 'zh' ? '同样' : 'same']) {
              if (!state.visibleText.includes(required)) fail(scope, `final missing ${required}`);
            }
          }
        } else if (STEP === 4) {
          const asyncCopy = state.mechanism.find((m) => m.kind === 'async-copy');
          const smem = state.mechanism.find((m) => m.kind === 'smem-tile');
          const done = state.mechanism.find((m) => m.kind === 'done-signal');
          const reader = state.mechanism.find((m) => m.kind === 'reader');
          const independent = state.mechanism.find((m) => m.kind === 'independent-work');
          const schedule = state.mechanism.find((m) => m.kind === 'overlap-schedule');
          const expected = {
            'async-copy': phase === 0 ? 'current' : phase === 1 ? 'copying' : 'complete',
            'smem-tile': phase === 0 ? 'waiting' : phase === 1 ? 'current' : 'gathered',
            'done-signal': phase === 2 ? 'current' : 'reported',
            reader: phase < 3 ? 'waiting' : 'current',
          };
          for (const [kind, expectedState] of Object.entries(expected)) {
            if (kind === 'done-signal' && phase < 2) {
              if (done) fail(scope, `phase ${phase} done signal appeared early`);
              continue;
            }
            const record = state.mechanism.find((m) => m.kind === kind);
            if (record?.state !== expectedState) fail(scope, `phase ${phase} ${kind}=${record?.state}, expected ${expectedState}`);
          }
          if (asyncCopy?.value !== '1|whole-tile') fail(scope, `async copy=${asyncCopy?.value}`);
          if (smem?.value !== String(phase >= 1 ? 16384 : 0)) fail(scope, `gathered bytes=${smem?.value}`);
          if (phase >= 2) {
            const expectedDone = NEGATIVE ? 16385 : 16384;
            if (done?.value !== String(expectedDone)) fail(scope, `done bytes=${done?.value}, expected ${expectedDone}`);
          }
          if (reader?.value !== 'may-read') fail(scope, `reader=${reader?.value}`);
          if (independent?.value !== 'B0|independent-of-A0' || independent?.state !== (phase === 0 ? 'preparing' : 'ready')) {
            fail(scope, `phase ${phase} independent work=${independent?.state}/${independent?.value}`);
          }
          if (phase < 2 && !independent?.text.includes('B0')) fail(scope, `phase ${phase} independent B0 work missing`);
          if (phase >= 2 && independent?.text) fail(scope, `phase ${phase} independent work stale after B0 became ready`);
          if (phase < FINAL_PHASE && schedule) fail(scope, `phase ${phase} schedule appeared early`);
          if (phase === FINAL_PHASE && (schedule?.state !== 'located' || schedule?.value !== 'A0|B0|mbarrier|C0')) {
            fail(scope, `final schedule=${schedule?.state}/${schedule?.value}`);
          }
          const currentTargets = state.mechanism.filter((m) => m.state === 'current' && ['async-copy', 'smem-tile', 'done-signal', 'reader'].includes(m.kind));
          const expectedCurrent = ['async-copy', 'smem-tile', 'done-signal', 'reader'][phase];
          if (currentTargets.length !== 1 || currentTargets[0]?.kind !== expectedCurrent) fail(scope, `phase ${phase} current=${currentTargets.map((m) => m.kind)}, expected ${expectedCurrent}`);
          const highlighted = state.mechanism.filter((m) => m.highlighted);
          if (highlighted.length !== 1 || highlighted[0]?.kind !== expectedCurrent) fail(scope, `phase ${phase} visible highlight=${highlighted.map((m) => m.kind)}, expected ${expectedCurrent}`);
          if (highlighted.some((m) => !state.accentStroke || m.textFill !== state.accentStroke)) fail(scope, `phase ${phase} highlight colour=${highlighted.map((m) => m.textFill)}, accent=${state.accentStroke}`);
          if (state.mechanism.filter((m) => m.kind === 'blue-key').length !== 1) fail(scope, `phase ${phase} blue key missing`);
          if (state.visibleText.includes('cp.async.bulk.tensor')) fail(scope, 'PTX identifier leaked onto the single-term stage');
          if (phase < 3 && state.visibleText.includes('may read A0')) fail(scope, `phase ${phase} read allowed too early`);
          if (phase === FINAL_PHASE) {
            for (const required of [lang === 'zh' ? '异步' : 'asynchronous', '16,384 B', '16 KiB', 'mbarrier', 'B0', 'C0 = A0 × B0', lang === 'zh' ? '到达计数器' : 'arrival counter', lang === 'zh' ? '完成' : 'done', lang === 'zh' ? '后续计算' : 'later calculation', lang === 'zh' ? '等待' : 'wait', lang === 'zh' ? '全部字节到达' : 'all bytes arrived']) {
              if (!state.visibleText.includes(required) && !state.captionText.includes(required)) fail(scope, `final missing ${required}`);
            }
          }
        } else {
          const rowChunks = state.mechanism.find((m) => m.kind === 'row-chunks');
          const unswizzled = state.mechanism.find((m) => m.kind === 'unswizzled');
          const swizzled = state.mechanism.find((m) => m.kind === 'swizzled');
          const outcome = state.mechanism.find((m) => m.kind === 'swizzle-outcome');
          const readerQueue = state.mechanism.find((m) => m.kind === 'reader-queue');
          const generalRule = state.mechanism.find((m) => m.kind === 'swizzle-rule');
          const boundary = state.mechanism.find((m) => m.kind === 'swizzle-boundary');
          const chain = state.mechanism.find((m) => m.kind === 'chain-recap');
          const inputSlots = '3,3,3,3,3,3,3,3';
          const outputSlots = NEGATIVE ? '3,2,1,0,7,6,5,5' : '3,2,1,0,7,6,5,4';
          const expected = {
            'row-chunks': phase === 0 ? 'current' : 'split',
            unswizzled: phase === 1 ? 'current' : 'located',
            swizzled: phase < 2 ? 'waiting' : phase === 2 ? 'current' : 'located',
          };
          for (const [kind, expectedState] of Object.entries(expected)) {
            const record = state.mechanism.find((m) => m.kind === kind);
            if (record?.state !== expectedState) fail(scope, `phase ${phase} ${kind}=${record?.state}, expected ${expectedState}`);
          }
          if (rowChunks?.value !== '128|8|16') fail(scope, `row chunks=${rowChunks?.value}`);
          if (unswizzled?.value !== inputSlots) fail(scope, `counterfactual slots=${unswizzled?.value}`);
          if (swizzled?.value !== (phase < 2 ? inputSlots : outputSlots)) fail(scope, `phase ${phase} swizzle slots=${swizzled?.value}, expected ${phase < 2 ? inputSlots : outputSlots}`);
          if (phase < FINAL_PHASE && outcome) fail(scope, `phase ${phase} outcome appeared early`);
          if (phase === FINAL_PHASE && outcome?.value !== '1024|16|16384') fail(scope, `outcome=${outcome?.value}`);
          if (phase < 1 && readerQueue) fail(scope, `phase ${phase} reader queue appeared before the contention example`);
          if (phase >= 1 && (readerQueue?.state !== 'queued' || readerQueue?.value !== '8|slot-3|same-bank-group|one-after-another')) {
            fail(scope, `phase ${phase} reader queue=${readerQueue?.state}/${readerQueue?.value}`);
          }
          if (generalRule?.state !== (phase < 2 ? 'waiting' : 'located') || generalRule?.value !== 'logical-chunk|row-mod-8') {
            fail(scope, `phase ${phase} general rule=${generalRule?.state}/${generalRule?.value}`);
          }
          if (phase < FINAL_PHASE && (boundary || chain)) fail(scope, `phase ${phase} boundary or chain appeared early`);
          if (phase === FINAL_PHASE) {
            if (boundary?.value !== '127|7|4') fail(scope, `boundary=${boundary?.value}`);
            if (!chain?.value.endsWith('|mbarrier-wait|C0')) fail(scope, `chain=${chain?.value}`);
          }
          const currentTargets = state.mechanism.filter((m) => m.state === 'current' && ['row-chunks', 'unswizzled', 'swizzled', 'swizzle-outcome'].includes(m.kind));
          const expectedCurrent = ['row-chunks', 'unswizzled', 'swizzled', 'swizzle-outcome'][phase];
          if (currentTargets.length !== 1 || currentTargets[0]?.kind !== expectedCurrent) fail(scope, `phase ${phase} current=${currentTargets.map((m) => m.kind)}, expected ${expectedCurrent}`);
          const highlighted = state.mechanism.filter((m) => m.highlighted);
          if (highlighted.length !== 1 || highlighted[0]?.kind !== expectedCurrent) fail(scope, `phase ${phase} visible highlight=${highlighted.map((m) => m.kind)}, expected ${expectedCurrent}`);
          if (highlighted.some((m) => !state.accentStroke || m.textFill !== state.accentStroke)) fail(scope, `phase ${phase} highlight colour=${highlighted.map((m) => m.textFill)}, accent=${state.accentStroke}`);
          if (state.mechanism.filter((m) => m.kind === 'blue-key').length !== 1) fail(scope, `phase ${phase} blue key missing`);
          if (state.visibleText.includes('CU_TENSOR_MAP')) fail(scope, 'CUDA enum leaked onto the single-term stage');
          if (phase === FINAL_PHASE) {
            for (const required of ['128 B SWIZZLE', '16 B', ...(width < 600 ? [] : ['3,2,1,0,7,6,5,4']), '1,024 B', '16 KiB', '128 ÷ 8', lang === 'zh' ? '第 47 章第 4 步' : width < 600 ? 'Chapter 47 Step 4' : 'Ch. 47 Step 4', '15 × 8 + 7', width < 600 && lang === 'zh' ? '余 7' : 'mod 8 = 7', '3 XOR 7 = 4', 'mbarrier',
              width < 600 ? (lang === 'zh' ? '槽号=块号 XOR(行号 mod 8)' : 'slot=chunk XOR(row mod 8)') : (lang === 'zh' ? '槽号 = 逻辑块号 XOR（行号 mod 8）' : 'slot = logical chunk XOR (row mod 8)'),
              lang === 'zh' ? '排队' : 'queue', width < 600 ? (lang === 'zh' ? '128 B 规则' : '128 B rule') : (lang === 'zh' ? '128 B 模式' : 'same 128 B mode'), lang === 'zh' ? '不做 SWIZZLE' : 'WITHOUT SWIZZLE', lang === 'zh' ? '等待' : 'wait', width < 600 ? 'base = 0' : 'base offset = 0']) {
              if (!state.visibleText.includes(required) && !state.captionText.includes(required)) fail(scope, `final missing ${required}`);
            }
          }
        }
        if (phase === FINAL_PHASE || ((phase === 0 || phase === 1) && ((lang === 'en' && width === 1440) || (lang === 'zh' && width === 390)))) {
          writeFileSync(`${OUT}s${STEP}-${scope}-${phase === FINAL_PHASE ? 'final' : phase === 0 ? 'start' : 'early'}.png`, await page.screenshot());
        }
      }
      if (seen.has(FINAL_PHASE) || (reduced && seen.size)) break;
      await sleep(80);
    }
      if (!reduced && seen.size !== FINAL_PHASE + 1) fail(scope, `expected ${FINAL_PHASE + 1} phases, got ${[...seen]}`);
      if (reduced && (!seen.has(FINAL_PHASE) || states.length !== 1)) fail(scope, 'reduced motion did not land directly on final phase');
      if (signatures.size < (reduced ? 1 : FINAL_PHASE + 1)) fail(scope, 'mechanism evidence did not change');
      if (STEP === 3 && !reduced) {
        const packets = states.map((state) => state.mechanism.find((m) => m.kind === 'copy-packet')).filter(Boolean);
        const positions = new Set(packets.map((p) => `${Math.round(p.x)},${Math.round(p.y)}`));
        if (packets.length !== FINAL_PHASE + 1 || positions.size !== 3
          || packets[0].x !== packets[1].x || packets[0].y !== packets[1].y
          || packets[1].x === packets[2].x && packets[1].y === packets[2].y
          || packets[2].x === packets[3].x && packets[2].y === packets[3].y) {
          fail(scope, `copy packet must go global → TMA → small storage: ${packets.map((p) => `${p.state}@${p.x},${p.y}`).join(' → ')}`);
        }
      }

    stageEntries.push({ scope, lang, width, height, reduced, mechanismChanges: signatures.size, states });
  } catch (error) {
    let context = '';
    try { context = await page.evaluate('location.href + " | " + document.body.innerText.slice(0, 240)'); } catch { /* the page may already be gone */ }
    fail(scope, `${error.stack || error.message}${context ? ` | ${context}` : ''}`);
  } finally {
    await page.close();
  }
}

async function seamEntry(lang) {
  const scope = `seam-${lang}`;
  const page = await browser.tab({ width: 1440, height: 900 });
  try {
    if (STEP === 1) {
      const previousBase = BASE.replace('46-tensor-memory-transfer', '45-tile-reuse');
      await page.goto(`${previousBase}?step=4`);
      await page.evaluate(`localStorage.setItem('lang','${lang}'); localStorage.setItem('deep','0')`);
      await page.goto(`${previousBase}?step=4`);
      await waitFor(page, `(() => { const f = document.querySelector('figure.viz'); return f?.dataset.animationStep === '3' && f.dataset.animationPhase === f.dataset.animationFinalPhase; })()`);
      const previous = await page.evaluate(stateExpression);
      if (!previous.visibleText.includes('A0') || !previous.visibleText.includes('C0')) fail(scope, 'Ch.45 final stage lost A0 or C0');
      await page.goto(`${BASE}?step=1`);
      await waitFor(page, `(() => { const f = document.querySelector('figure.viz'); return f?.dataset.animationStep === '0' && f.dataset.animationPhase === f.dataset.animationFinalPhase; })()`);
      const current = await page.evaluate(stateExpression);
      if (!current.captionText.includes('A0') || !current.captionText.includes('C0')) fail(scope, 'Ch.46 opening caption does not continue A0/C0');
      const constructedMarker = lang === 'zh' ? '新构造例' : 'new constructed example';
      if (!current.visibleText.includes(constructedMarker)) fail(scope, `stage missing ${constructedMarker}`);
      seamEntries.push({ scope, lang, previousCaption: previous.captionText, currentCaption: current.captionText, constructedMarker, handoff: true });
    } else if (STEP === 2) {
      await page.goto(`${BASE}?step=1`);
      await page.evaluate(`localStorage.setItem('lang','${lang}'); localStorage.setItem('deep','0')`);
      await page.goto(`${BASE}?step=1`);
      await waitFor(page, `(() => { const f = document.querySelector('figure.viz'); return f?.dataset.animationStep === '0' && f.dataset.animationPhase === f.dataset.animationFinalPhase; })()`);
      const previous = await page.evaluate(stateExpression);
      if (!previous.visibleText.includes(lang === 'zh' ? '下一步：哪份保存的规则' : 'Next: what saved rule')) fail(scope, 'Step 1 lost the descriptor question');
      await page.goto(`${BASE}?step=2`);
      await waitFor(page, `(() => { const f = document.querySelector('figure.viz'); return f?.dataset.animationStep === '1' && f.dataset.animationPhase === f.dataset.animationFinalPhase; })()`);
      const current = await page.evaluate(stateExpression);
      for (const required of ['DESCRIPTOR', lang === 'zh' ? '首地址' : 'first address', lang === 'zh' ? '整行跨距' : 'full-row jump', 'TILE START']) if (!current.visibleText.includes(required)) fail(scope, `Step 2 missing ${required}`);
      const constructedMarker = lang === 'zh' ? '构造流程' : 'constructed lifecycle';
      if (!current.visibleText.includes(constructedMarker)) fail(scope, `stage missing ${constructedMarker}`);
      seamEntries.push({ scope, lang, previousCaption: previous.captionText, currentCaption: current.captionText, constructedMarker, handoff: true });
    } else if (STEP === 3) {
      await page.goto(`${BASE}?step=2`);
      await page.evaluate(`localStorage.setItem('lang','${lang}'); localStorage.setItem('deep','0')`);
      await page.goto(`${BASE}?step=2`);
      await waitFor(page, `(() => { const f = document.querySelector('figure.viz'); return f?.dataset.animationStep === '1' && f.dataset.animationPhase === f.dataset.animationFinalPhase; })()`);
      const previous = await page.evaluate(stateExpression);
      if (!previous.visibleText.includes(lang === 'zh' ? '下一步：谁使用规则' : 'Next: what consumes the rule')) fail(scope, 'Step 2 lost the copy-consumer question');
      await page.goto(`${BASE}?step=3`);
      await waitFor(page, `(() => { const f = document.querySelector('figure.viz'); return f?.dataset.animationStep === '2' && f.dataset.animationPhase === f.dataset.animationFinalPhase; })()`);
      const current = await page.evaluate(stateExpression);
      for (const required of ['TMA', lang === 'zh' ? '一条拷贝指令' : 'one copy instruction', '16,384 B', '16 KiB']) if (!current.visibleText.includes(required)) fail(scope, `Step 3 missing ${required}`);
      const constructedMarker = lang === 'zh' ? '教学例' : 'teaching example';
      if (!current.visibleText.includes(constructedMarker)) fail(scope, `stage missing ${constructedMarker}`);
      seamEntries.push({ scope, lang, previousCaption: previous.captionText, currentCaption: current.captionText, constructedMarker, handoff: true });
    } else if (STEP === 4) {
      await page.goto(`${BASE}?step=3`);
      await page.evaluate(`localStorage.setItem('lang','${lang}'); localStorage.setItem('deep','0')`);
      await page.goto(`${BASE}?step=3`);
      await waitFor(page, `(() => { const f = document.querySelector('figure.viz'); return f?.dataset.animationStep === '2' && f.dataset.animationPhase === f.dataset.animationFinalPhase; })()`);
      const previous = await page.evaluate(stateExpression);
      if (!previous.visibleText.includes(lang === 'zh' ? '一条指令 ≠ 一次内存访问' : 'one instruction ≠ one memory access')) fail(scope, 'Step 3 lost the instruction/access distinction');
      await page.goto(`${BASE}?step=4`);
      await waitFor(page, `(() => { const f = document.querySelector('figure.viz'); return f?.dataset.animationStep === '3' && f.dataset.animationPhase === f.dataset.animationFinalPhase; })()`);
      const current = await page.evaluate(stateExpression);
      for (const required of [lang === 'zh' ? '异步' : 'asynchronous', '16,384 B', '16 KiB', lang === 'zh' ? '后续计算' : 'later calculation']) if (!current.visibleText.includes(required) && !current.captionText.includes(required)) fail(scope, `Step 4 missing ${required}`);
      const constructedMarker = lang === 'zh' ? '教学例' : 'teaching example';
      if (!current.visibleText.includes(constructedMarker)) fail(scope, `stage missing ${constructedMarker}`);
      seamEntries.push({ scope, lang, previousCaption: previous.captionText, currentCaption: current.captionText, constructedMarker, handoff: true });
    } else {
      await page.goto(`${BASE}?step=4`);
      await page.evaluate(`localStorage.setItem('lang','${lang}'); localStorage.setItem('deep','0')`);
      await page.goto(`${BASE}?step=4`);
      await waitFor(page, `(() => { const f = document.querySelector('figure.viz'); return f?.dataset.animationStep === '3' && f.dataset.animationPhase === f.dataset.animationFinalPhase; })()`);
      const previous = await page.evaluate(stateExpression);
      if (!previous.visibleText.includes(lang === 'zh' ? '开始 → 收拢 → 全部字节到达 → 读取' : 'started → gathered → all bytes arrived → read')) fail(scope, 'Step 4 lost the completed-read chain');
      await page.goto(`${BASE}?step=5`);
      await waitFor(page, `(() => { const f = document.querySelector('figure.viz'); return f?.dataset.animationStep === '4' && f.dataset.animationPhase === f.dataset.animationFinalPhase; })()`);
      const current = await page.evaluate(stateExpression);
      for (const required of ['128 B SWIZZLE', '3,2,1,0,7,6,5,4', '16 KiB', 'WGMMA']) if (!current.visibleText.includes(required)) fail(scope, `Step 5 missing ${required}`);
      const constructedMarker = lang === 'zh' ? '教学例' : 'teaching example';
      if (!current.visibleText.includes(constructedMarker)) fail(scope, `stage missing ${constructedMarker}`);
      const nextBase = BASE.replace('46-tensor-memory-transfer', '47-tensor-core-data-paths');
      await page.goto(`${nextBase}?step=4`);
      await waitFor(page, `(() => { const f = document.querySelector('figure.viz'); return f?.dataset.animationStep === '3' && f.dataset.animationPhase === f.dataset.animationFinalPhase; })()`);
      const next = await page.evaluate(stateExpression);
      for (const required of ['128 B', '3 XOR', 'slot 3', 'logical 2', 'slot 2', '14', 'wgmma']) {
        if (!next.visibleText.includes(required)) fail(scope, `Ch.47 Step 4 missing ${required}`);
      }
      seamEntries.push({ scope, lang, previousCaption: previous.captionText, currentCaption: current.captionText, nextCaption: next.captionText, constructedMarker, handoff: true });
    }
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
        expanded: document.querySelector('button.deep')?.getAttribute('aria-expanded'),
        open: panel.open,
        focusInside: panel.contains(document.activeElement),
        bodyOverflow: body.scrollWidth - body.clientWidth,
        documentOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        formulaOverflow, mathOverflow, mathCount: mathNodes.length, tableOverflow,
        rawMath: visibleBody.textContent.includes('$$') || visibleBody.textContent.includes(String.fromCharCode(92, 91)) || visibleBody.textContent.includes(String.fromCharCode(92, 93)),
        katexErrors: body.querySelectorAll('.katex-error').length,
        minStageFont: Math.min(...figures),
        captionOverflow: caption.scrollHeight - caption.clientHeight,
        heading: body.querySelector('h2')?.textContent,
        counter: document.querySelector('.counter')?.textContent.replace(/\\s+/g, ' ').trim(),
        text: visibleBody.textContent.replace(/\\s+/g, ' ').trim(),
      };
    })()`);
    if (record.expanded !== 'true' || !record.open || !record.focusInside) fail(scope, 'drawer identity or focus failed');
    const expectedCounter = `${String(STEP).padStart(2, '0')} / ${String(TOTAL).padStart(2, '0')}`;
    const expectedHeading = lang === 'zh' ? `第 ${STEP} 步` : `Step ${STEP}`;
    if (record.counter !== expectedCounter || !record.heading?.includes(expectedHeading)) fail(scope, `wrong drawer step: ${record.counter} ${record.heading}`);
    if (record.bodyOverflow > 1 || record.documentOverflow > 1 || record.captionOverflow > 1) fail(scope, `drawer overflow body=${record.bodyOverflow} page=${record.documentOverflow} caption=${record.captionOverflow}`);
    if (!record.mathCount || record.formulaOverflow.some((n) => n > 1) || record.mathOverflow.some((n) => n > 1) || record.tableOverflow.some((n) => n > 1)) fail(scope, 'formula or table overflow');
    if (record.rawMath || record.katexErrors) fail(scope, 'raw math or KaTeX error');
    if (record.minStageFont < 10) fail(scope, `drawer-open stage font ${record.minStageFont}`);
    if (STEP === 2) for (const required of ['globalDim', 'globalStrides', 'boxDim', 'tensorCoords', '128-byte', '16', '8,192', '1,040,384', lang === 'zh' ? '看不到' : 'cannot inspect', lang === 'zh' ? '不是 box 内局部坐标' : 'not box-local coordinates']) {
      if (!record.text.includes(required)) fail(scope, `deep missing ${required}`);
    }
    if (STEP === 2 && !record.text.includes(lang === 'zh' ? '不在本步深入展开' : 'Not expanded in this deep dive')) fail(scope, 'deep scope boundary missing');
    if (STEP === 3) {
      for (const required of ['cp.async.bulk.tensor', 'descriptor', '16,384', '16 KiB', '(0,0)', lang === 'zh' ? '内存访问' : 'memory access', lang === 'zh' ? '硬件的一次读或写' : 'hardware read or write']) {
        if (!record.text.includes(required)) fail(scope, `deep missing ${required}`);
      }
      if (!record.text.includes(lang === 'zh' ? '不在本步深入展开' : 'Not expanded in this deep dive')) fail(scope, 'deep scope boundary missing');
      if (record.text.includes('complete_tx') || record.text.includes('expect-tx')) fail(scope, 'completion details leaked into gather-only deep dive');
    }
    if (STEP === 4) {
      for (const required of ['cp.async.bulk.tensor.2d', 'mbarrier', 'complete_tx', 'expect-tx', '16,384', 'sm_90', 'B0', lang === 'zh' ? '到达计数器' : 'arrival counter']) {
        if (!record.text.includes(required)) fail(scope, `deep missing ${required}`);
      }
      if (!record.text.includes(lang === 'zh' ? '不在本步深入展开' : 'Not expanded in this deep dive')) fail(scope, 'deep scope boundary missing');
      if (!record.text.includes(lang === 'zh' ? '已等待' : 'waited')) fail(scope, 'deep completion outcome missing');
    }
    if (STEP === 5) {
      for (const required of ['CU_TENSOR_MAP_SWIZZLE_128B', '1,024', '16,384', '3, 2, 1, 0, 7, 6, 5, 4', 'WGMMA', 'dstMem', '127', '15 × 8 + 7', lang === 'zh' ? '不同位' : 'different bits', lang === 'zh' ? '依次排队' : 'one-after-another queue', lang === 'zh' ? '第 47 章第 4 步' : 'Ch. 47 Step 4', lang === 'zh' ? '两份' : 'separate']) {
        if (!record.text.includes(required)) fail(scope, `deep missing ${required}`);
      }
      if (!record.text.includes(lang === 'zh' ? '不在本步深入展开' : 'Not expanded in this deep dive')) fail(scope, 'deep scope boundary missing');
      if (!record.text.includes(lang === 'zh' ? '图外推导' : 'Derived · not drawn')) fail(scope, 'deep off-stage bank mapping is not labelled');
    }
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
    { lang: 'en', width: 1440, height: 900 },
    { lang: 'zh', width: 1440, height: 900 },
    { lang: 'zh', width: 360, height: 844 },
    { lang: 'zh', width: 390, height: 844 },
    { lang: 'zh', width: 430, height: 844 },
    { lang: 'en', width: 360, height: 844 },
    { lang: 'en', width: 390, height: 844 },
    { lang: 'en', width: 430, height: 844 },
    { lang: 'en', width: 1440, height: 900, reduced: true },
    { lang: 'zh', width: 390, height: 844, reduced: true },
  ];
  if (ENTRY === 'all' || ENTRY === 'direct') for (const config of configs) await stageEntry(config.lang, config.width, config.height, !!config.reduced);
  if (STEP > 1 && (ENTRY === 'all' || ENTRY === 'previous')) for (const config of configs.filter((item) => !item.reduced && ((item.lang === 'en' && item.width === 1440) || (item.lang === 'zh' && [1440, 390].includes(item.width))))) {
    await stageEntry(config.lang, config.width, config.height, false, 'previous');
  }
  if (ENTRY === 'all' || ENTRY === 'seam') for (const lang of ['en', 'zh']) await seamEntry(lang);
  if (!process.env.SKIP_DEEP && (ENTRY === 'all' || ENTRY === 'deep')) for (const lang of ['en', 'zh']) for (const width of [1440, 360, 390, 430]) await deepEntry(lang, width, width === 1440 ? 900 : 844);
} finally {
  await browser.close();
}

const stageStateCount = stageEntries.reduce((sum, entry) => sum + entry.states.length, 0);
const report = {
  step: STEP,
  totalSteps: TOTAL,
  entryMatrixNote: STEP === 1
    ? 'Single-step draft: direct ?step=1 entries only; no in-chapter previous entry exists. Two additional bilingual entries check the Ch.45 Step 4 to Ch.46 Step 1 hand-off.'
    : `Direct entries cover desktop, phone and reduced motion. English desktop, Chinese desktop and Chinese 390px also enter from the previous step. Two bilingual entries check the Step ${STEP - 1} to Step ${STEP} hand-off.`,
  stageEntryCount: stageEntries.length,
  seamEntryCount: seamEntries.length,
  stageStateCount,
  reducedStates: stageEntries.filter((entry) => entry.reduced).reduce((sum, entry) => sum + entry.states.length, 0),
  deepEntryCount: deepEntries.length,
  census: { M: stageEntries.every((entry) => entry.reduced || entry.mechanismChanges === FINAL_PHASE + 1) ? 1 : 0, S: 0, F: 0, X: stageEntries.some((entry) => !entry.reduced && entry.mechanismChanges !== FINAL_PHASE + 1) ? 1 : 0 },
  minDesktopFont: Math.min(...stageEntries.filter((entry) => entry.width === 1440).flatMap((entry) => entry.states.map((state) => state.minFont))),
  minPhoneFont: Math.min(...stageEntries.filter((entry) => entry.width < 600).flatMap((entry) => entry.states.map((state) => state.minFont))),
  maxPhoneControlsBottom: Math.max(...stageEntries.filter((entry) => entry.width < 600).flatMap((entry) => entry.states.map((state) => state.controlsBottom))),
  stageEntries, seamEntries, deepEntries, failures,
};
writeFileSync(`${OUT}report-s${STEP}.json`, JSON.stringify(report, null, 2));
console.log(JSON.stringify({ stageEntries: stageEntries.length, stageStateCount, reducedStates: report.reducedStates, seamEntries: seamEntries.length, deepEntries: deepEntries.length, census: report.census, minDesktopFont: report.minDesktopFont, minPhoneFont: report.minPhoneFont, maxPhoneControlsBottom: report.maxPhoneControlsBottom, failures }, null, 2));
if (failures.length) process.exitCode = 1;
