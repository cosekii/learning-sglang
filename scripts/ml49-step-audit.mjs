import { mkdirSync, writeFileSync } from 'node:fs';
import { launch, sleep } from './lib/browser.mjs';

const BASE = process.env.BASE || 'http://localhost:4342/learning-sglang/ml-sys/ch/49-nvfp4-block-scales/';
const OUT = process.env.OUT || new URL('../.bot/out/ml49-step1-audit/', import.meta.url).pathname;
const STEP = Number(process.env.STEP || 1);
const TOTAL = Number(process.env.TOTAL || 1);
const NEGATIVE = process.env.NEGATIVE === '1';
const NEGATIVE_STYLE = process.env.NEGATIVE_STYLE === '1';
const NEGATIVE_HIDE = process.env.NEGATIVE_HIDE === '1';
const FINAL_PHASE = [4, 4, 5, 6, 5, 6][STEP - 1];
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
  }));
  const keyRect = fig.querySelector('[data-mech="blue-key"] rect');
  const accentPaint = keyRect ? getComputedStyle(keyRect).stroke : '';
  const vars = new Set();
  for (const el of svg.querySelectorAll('*')) for (const name of ['fill', 'stroke']) {
    const match = (el.getAttribute(name) || '').match(/var\((--[^,)]+)\)/);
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
  if (STEP === 6) {
    const phaseRecords = ['replica-source', 'replica-rule', 'replica-p-0', 'replica-p-1', 'replica-p-2', 'replica-p-3', 'replica-final'];
    const current = state.records.find((record) => record.id === phaseRecords[state.phase]);
    if (!current) fail(scope, `phase ${state.phase} record ${phaseRecords[state.phase]} missing`);
    if (current?.state !== (state.phase === FINAL_PHASE ? 'complete' : 'current')) fail(scope, `phase record state=${current?.state}`);
    if (current?.highlighted !== (state.phase < FINAL_PHASE)) fail(scope, `phase record highlight=${current?.highlighted}`);
    const source = state.records.find((record) => record.id === 'replica-source');
    if (source?.state !== (state.phase === 0 ? 'current' : 'complete')) fail(scope, `source state=${source?.state}`);
    if (source?.value !== 'SFA=64,2;localLane=0;TCol=2;byte=2;byteOffset=10;logicalBytes=1') fail(scope, `source values=${source?.value}`);
    if (source?.highlighted !== (state.phase === 0)) fail(scope, `source highlight=${source?.highlighted}`);
    for (const required of ['SFA[64,2]', 'TCol', 'byte', '10 B']) {
      if (!source?.text.includes(required)) fail(scope, `source missing ${required}`);
    }
    if (width < 600 && !state.visibleText.includes(scope.startsWith('zh') ? 'MMA 读取' : 'read by the MMA')) fail(scope, 'phone partition consumer missing');
    if (width >= 600 && !scope.startsWith('zh') && !state.visibleText.includes('Ch. 48 Step 4')) fail(scope, 'chapter reference formatting missing');
    const partitions = [
      { p: 0, start: 0, end: 31, tlane: 0 }, { p: 1, start: 32, end: 63, tlane: 32 },
      { p: 2, start: 64, end: 95, tlane: 64 }, { p: 3, start: 96, end: 127, tlane: 96 },
    ];
    const compact = state.visibleText.replace(/\s+/g, '');
    for (const row of partitions) {
      const record = state.records.find((item) => item.id === `replica-p-${row.p}`);
      const expectedState = state.phase < row.p + 2 ? 'waiting' : state.phase === row.p + 2 ? 'current' : 'complete';
      if (record?.state !== expectedState) fail(scope, `replica-p-${row.p} state=${record?.state}, expected ${expectedState}`);
      if (record?.value !== `p=${row.p};start=${row.start};end=${row.end};TLane=${row.tlane};TCol=2;byte=2;byteOffset=10`) fail(scope, `replica-p-${row.p} values=${record?.value}`);
      if (record?.highlighted !== (state.phase === row.p + 2)) fail(scope, `replica-p-${row.p} highlight=${record?.highlighted}`);
      if (!record?.text.includes(`TLane ${row.start}${width < 600 ? '–' : '…'}${row.end}`)) fail(scope, `replica-p-${row.p} lane range missing`);
      const tuple = `(${row.tlane},2,2)`;
      if (state.phase < row.p + 2 && record?.text.includes(tuple)) fail(scope, `replica-p-${row.p} target ${tuple} appeared before its copy`);
      if (state.phase >= row.p + 2) {
        if (!record?.text.includes(tuple)) fail(scope, `replica-p-${row.p} target ${tuple} missing`);
        if (!record?.text.includes('10 B')) fail(scope, `replica-p-${row.p} local offset missing`);
      }
      if (state.phase === row.p + 2 && !compact.includes(`TLane=0+32×${row.p}=${row.tlane}`)) fail(scope, `replica-p-${row.p} exact TLane arithmetic missing`);
    }
    const progress = state.records.find((record) => record.id === 'replica-progress');
    if (state.phase < FINAL_PHASE) {
      const copies = Math.max(0, Math.min(4, state.phase - 1));
      if (progress?.value !== `completeCopies=${copies};totalCopies=4;SFA=64,2`) fail(scope, `progress values=${progress?.value}`);
      if (!progress?.text.includes(`: ${copies}/4`)) fail(scope, `visible copy count=${progress?.text}, expected ${copies}/4`);
      if (!state.mechanism.some((item) => item.kind === 'blue-key')) fail(scope, `phase ${state.phase} current swatch missing`);
      if (state.records.some((record) => record.id === 'replica-final')) fail(scope, 'final replication record appeared before completion');
    } else {
      if (progress) fail(scope, 'progress record remained at completion');
      if (state.mechanism.some((item) => item.kind === 'blue-key')) fail(scope, 'stale current swatch remains at completion');
      const final = state.records.find((record) => record.id === 'replica-final');
      if (final?.value !== 'SFA=64,2;logicalBytes=1;physicalCopies=4;TLanes=0,32,64,96;TCol=2;byte=2;replication=R4:32@TLane') fail(scope, `final values=${final?.value}`);
      for (const required of ['SFA[64,2]', '(0,2,2)', '(32,2,2)', '(64,2,2)', '(96,2,2)', 'R[4:32@TLane]', '10 B', '0,32,64,96']) {
        if (!state.visibleText.includes(required)) fail(scope, `final missing ${required}`);
      }
      if (!state.visibleText.includes(scope.startsWith('zh') ? '不同' : 'different')) fail(scope, 'final Step 5 comparison missing');
      if (width < 600 && !state.visibleText.includes(scope.startsWith('zh') ? 'MMA 读取全部 4 份' : 'MMA reads all 4 copies')) fail(scope, 'phone final MMA consumer missing');
      if (!compact.includes('0+32·p')) fail(scope, 'final general TLane formula missing');
    }
    return;
  }
  if (STEP === 5) {
    const phaseRecords = ['offset-source', 'offset-coordinates', 'offset-byte-rule', 'offset-formula', 'offset-comparison', 'offset-final'];
    const current = state.records.find((record) => record.id === phaseRecords[state.phase]);
    if (!current) fail(scope, `phase ${state.phase} record ${phaseRecords[state.phase]} missing`);
    if (current?.state !== (state.phase === FINAL_PHASE ? 'complete' : 'current')) fail(scope, `phase record state=${current?.state}`);
    if (current?.highlighted !== (state.phase < FINAL_PHASE)) fail(scope, `phase record highlight=${current?.highlighted}`);
    if (state.phase === 0 && !current?.text.includes(scope.startsWith('zh') ? '第 4 步已把这个逻辑字节装箱' : 'Step 4 packed this logical byte')) fail(scope, `corrected phase-0 source wording missing: ${current?.text}`);
    if (scope.startsWith('zh') && !state.captionText.includes('在 local lane 0 内')) fail(scope, `Chinese caption lacks the local-lane scope: ${state.captionText}`);
    const targetTcol = state.records.find((record) => record.id === 'offset-tcol-2');
    const expectedTcolState = state.phase < 1 ? 'waiting' : state.phase === 1 ? 'current' : 'complete';
    if (targetTcol?.state !== expectedTcolState) fail(scope, `target TCol state=${targetTcol?.state}, expected ${expectedTcolState}`);
    if (targetTcol?.value !== 'TCol=2;cellBytes=4') fail(scope, `target TCol values=${targetTcol?.value}`);
    if (targetTcol?.highlighted !== (state.phase === 1)) fail(scope, `target TCol highlight=${targetTcol?.highlighted}`);
    const target = state.records.find((record) => record.id === 'offset-target-cell');
    const expectedTargetState = state.phase < 2 ? 'waiting' : state.phase <= 3 ? 'current' : 'complete';
    if (target?.state !== expectedTargetState) fail(scope, `target cell state=${target?.state}, expected ${expectedTargetState}`);
    if (target?.value !== 'SFA=64,2;localLane=0;TCol=2;byte=2;byteOffset=10') fail(scope, `target cell values=${target?.value}`);
    if (target?.highlighted !== (state.phase === 2 || state.phase === 3)) fail(scope, `target cell highlight=${target?.highlighted}`);
    if (state.phase < 2 && target?.text.includes('byte 2')) fail(scope, 'target byte label appeared before the byte rule');
    if (state.phase >= 2 && !target?.text.includes('byte 2') && width >= 600) fail(scope, 'target byte label missing');
    if (state.phase >= 2 && width < 600 && !target?.text.includes('2')) fail(scope, 'phone target byte label missing');
    if (state.phase < 3 && target?.text.includes('10 B')) fail(scope, 'target offset appeared before its formula');
    if (state.phase >= 3 && !target?.text.includes('10 B')) fail(scope, `target offset 10 missing: ${target?.text}`);
    if (state.phase >= 3 && width >= 600 && !target?.text.includes('byte 2 · 10 B')) fail(scope, 'desktop target offset formula missing');
    const comparisons = [
      { tcol: 0, m: 0, offset: 2 }, { tcol: 1, m: 32, offset: 6 },
      { tcol: 2, m: 64, offset: 10 }, { tcol: 3, m: 96, offset: 14 },
    ];
    for (const row of comparisons) {
      const record = row.tcol === 2 ? target : state.records.find((item) => item.id === `offset-comparison-${row.tcol}`);
      if (!record) { fail(scope, `comparison cell ${row.tcol} missing`); continue; }
      if (record.value !== `SFA=${row.m},2;localLane=0;TCol=${row.tcol};byte=2;byteOffset=${row.offset}`) fail(scope, `comparison ${row.tcol} values=${record.value}`);
      if (row.tcol !== 2 && state.phase < 4 && record.text.includes(`${row.offset} B`)) fail(scope, `comparison ${row.tcol} offset appeared before comparison`);
      if (state.phase >= 4 && !record.text.includes(`${row.offset} B`)) fail(scope, `comparison ${row.tcol} visible offset ${row.offset} missing`);
    }
    if (state.phase === 4) {
      const comparison = state.records.find((record) => record.id === 'offset-comparison');
      if (comparison?.value !== 'rows=0,32,64,96;sfk=2;offsets=2,6,10,14;distinctCells=4') fail(scope, `comparison values=${comparison?.value}`);
      if (!state.visibleText.includes('2,6,10,14')) fail(scope, 'comparison offset list missing');
    }
    if (state.phase < FINAL_PHASE && !state.mechanism.some((item) => item.kind === 'blue-key')) fail(scope, `phase ${state.phase} current swatch missing`);
    if (state.phase === FINAL_PHASE) {
      if (state.mechanism.some((item) => item.kind === 'blue-key')) fail(scope, 'stale current swatch remains at completion');
      const final = state.records.find((record) => record.id === 'offset-final');
      if (final?.value !== 'target=SFA64,2;localLane=0;TCol=2;byte=2;byteOffset=10;offsets=2,6,10,14;distinctCells=4;replication=not-started') fail(scope, `final values=${final?.value}`);
      for (const required of ['SFA[64,2]', 'lane 0', 'TCol 2', 'byte 2', '10 B', '2,6,10,14']) {
        if (!state.visibleText.includes(required)) fail(scope, `final missing ${required}`);
      }
      if (!state.visibleText.includes(scope.startsWith('zh') ? '四个' : 'four') && !state.visibleText.includes('4 cells')) fail(scope, 'final distinct-cell conclusion missing');
      const nextQuestion = scope.startsWith('zh') ? (width < 600 ? '下一步：这个字节怎样到达四个 partition？' : '下一步：这个字节怎样到达四个 TMEM partition？') : width < 600 ? 'Next: how does this byte reach four partitions?' : 'Next: how does this byte reach four TMEM partitions?';
      if (!state.visibleText.includes(nextQuestion)) fail(scope, `final next-step question missing: ${nextQuestion}`);
      if (state.visibleText.includes('(32,2,2)')) fail(scope, 'replication result appeared before Step 6');
    } else if (state.records.some((record) => record.id === 'offset-final')) fail(scope, 'final record appeared before completion');
    return;
  }
  if (STEP === 4) {
    const logical = state.records.find((record) => record.id === 'logical-sfa-bytes');
    if (logical?.state !== (state.phase === 0 ? 'current' : 'complete')) fail(scope, `logical-sfa state=${logical?.state}`);
    if (logical?.value !== 'M=128;SF_K=4;scaleBytes=1;totalBytes=512') fail(scope, `logical-sfa=${logical?.value}`);
    if (logical?.highlighted !== (state.phase === 0)) fail(scope, `logical-sfa highlight=${logical?.highlighted}`);
    for (const required of [width < 600 ? '128×4×1 B = 512 B' : '128 rows × 4 scales × 1 B', width >= 600 ? '= 512 B' : scope.startsWith('zh') ? '逻辑 SFA' : 'LOGICAL SFA']) {
      if (!logical?.text.includes(required)) fail(scope, `logical-sfa visible text missing ${required}`);
    }
    const base = state.records.find((record) => record.id === 'base-tile-shape');
    const expectedBaseState = state.phase < 1 ? 'waiting' : state.phase === 1 ? 'current' : 'complete';
    if (base?.state !== expectedBaseState) fail(scope, `base-tile state=${base?.state}, expected ${expectedBaseState}`);
    if (base?.value !== 'lanes=32;bitsPerLane=128;bytesPerLane=16;totalBytes=512') fail(scope, `base-tile=${base?.value}`);
    if (base?.highlighted !== (state.phase === 1)) fail(scope, `base-tile highlight=${base?.highlighted}`);
    if (state.phase >= 1) {
      for (const required of [width < 600 ? '32 × 16 B = 512 B' : '32 lanes × 128 bits', width >= 600 ? '= 512 B' : '.32x128b']) {
        if (!base?.text.includes(required)) fail(scope, `base-tile visible text missing ${required}`);
      }
      if (width < 600 && !state.visibleText.includes(scope.startsWith('zh') ? '128 bit = 16 B' : '128 bits = 16 B')) fail(scope, 'phone bit-to-byte conversion missing');
    } else if (base?.text.includes('32 lanes × 128 bits') || base?.text.includes('32 × 16 B = 512 B')) fail(scope, 'base-tile shape appeared while waiting');
    const groups = [0, 32, 64, 96];
    for (const [index, representativeM] of groups.entries()) {
      const record = state.records.find((item) => item.id === `pack-group-${index}`);
      const expectedState = state.phase < index + 2 ? 'waiting' : state.phase === index + 2 ? 'current' : 'complete';
      if (record?.state !== expectedState) fail(scope, `pack-group-${index} state=${record?.state}, expected ${expectedState}`);
      const start = index * 32, end = start + 31;
      const expectedValues = `representativeM=${representativeM};localLane=0;Mgroup=${index};TCol=${index};rows=${start}-${end};rowBytes=4;groupBytes=128`;
      if (record?.value !== expectedValues) fail(scope, `pack-group-${index} values=${record?.value}`);
      if (record?.highlighted !== (state.phase === index + 2)) fail(scope, `pack-group-${index} highlight=${record?.highlighted}`);
      const groupLabel = width < 600 ? (scope.startsWith('zh') ? '行组' : 'group') : (scope.startsWith('zh') ? '行组' : 'row group');
      if (!record?.text.includes(`${groupLabel} ${index} · m=${start}${width < 600 ? '–' : '…'}${end}`)) fail(scope, `pack-group-${index} source range missing`);
      if (!record?.text.includes('32 rows × 4 B = 128 B')) fail(scope, `pack-group-${index} group bytes missing`);
      if (state.phase >= index + 2) {
        if (!record?.text.includes(`TCol ${index}`)) fail(scope, `pack-group-${index} visible TCol missing`);
        if (!record?.text.includes(`SFA[${representativeM},0:4]`)) fail(scope, `pack-group-${index} visible row missing`);
        if (width < 600 && !record?.text.includes('32 rows → lanes 0…31')) fail(scope, `pack-group-${index} phone lane distribution missing`);
        if (width >= 600 && !record?.text.includes('distributed across lanes 0…31')) fail(scope, `pack-group-${index} desktop lane distribution missing`);
      } else if (record?.text.includes(`SFA[${representativeM},0:4]`)) fail(scope, `pack-group-${index} destination appeared while waiting`);
    }
    if (state.phase < FINAL_PHASE && !state.mechanism.some((item) => item.kind === 'blue-key')) fail(scope, `phase ${state.phase} current swatch missing`);
    if (state.phase === FINAL_PHASE && state.mechanism.some((item) => item.kind === 'blue-key')) fail(scope, 'stale current swatch remains at completion');
    const total = state.records.find((record) => record.id === 'base-tile-total');
    if (state.phase === FINAL_PHASE) {
      if (total?.value !== 'rows=128;lanes=32;Mgroups=4;TColBytes=4;totalBytes=512') fail(scope, `base-tile-total=${total?.value}`);
      if (!total?.text.includes('32 lanes × 4 TCol × 4 B = 512 B')) fail(scope, `final base-tile byte total=${total?.text}`);
      if (width >= 600 && !total?.text.includes('128 rows = 32 lanes × 4 row groups')) fail(scope, `final row total=${total?.text}`);
    } else if (total) fail(scope, 'base-tile total appeared before completion');
    return;
  }
  if (STEP === 3) {
    const examples = [
      { aLow: 2, sfa: 1, aReal: 2, bLow: 1, sfb: 0.5, bReal: 0.5, contribution: 16 },
      { aLow: 1, sfa: 0.5, aReal: 0.5, bLow: 2, sfb: 2, bReal: 4, contribution: 32 },
      { aLow: 1, sfa: 2, aReal: 2, bLow: 1, sfb: 1, bReal: 1, contribution: 32 },
      { aLow: 2, sfa: 0.5, aReal: 1, bLow: 2, sfb: 0.5, bReal: 1, contribution: 16 },
    ];
    const running = [4, 20, 52, 84, 100];
    const start = state.records.find((record) => record.id === 'start-c');
    if (state.phase < FINAL_PHASE) {
      if (start?.state !== (state.phase === 0 ? 'current' : 'complete') || start.value !== 'C=4') fail(scope, `start-c=${JSON.stringify(start)}`);
      if (start?.highlighted !== (state.phase === 0)) fail(scope, `start-c highlight=${start?.highlighted}`);
      const completed = Math.min(state.phase, 4);
      const runningRecord = state.records.find((record) => record.id === 'running-total');
      const parts = examples.slice(0, completed).map((block) => block.contribution).join(',');
      const expected = `completed=${completed};parts=${parts};total=${running[completed]}`;
      if (runningRecord?.value !== expected) fail(scope, `running-total=${runningRecord?.value}, expected ${expected}`);
      if (!runningRecord?.text.includes(`= ${running[completed]} ·`)) fail(scope, `running-total visible value=${runningRecord?.text}, expected ${running[completed]}`);
      if (!state.mechanism.some((item) => item.kind === 'blue-key')) fail(scope, `phase ${state.phase} current swatch missing`);
    } else {
      if (start) fail(scope, 'stale start-c overlaps the final D card');
      if (state.mechanism.some((item) => item.kind === 'blue-key')) fail(scope, 'stale current swatch remains at completion');
      const sum = state.records.find((record) => record.id === 'dot-sum');
      if (sum?.value !== 'running=4,20,52,84,100;parts=16+32+32+16;scaledSum=96;C=4;D=100') fail(scope, `dot-sum=${sum?.value}`);
      for (const required of ['4→20→52→84→100', 'D=C+P0+P1+P2+P3', '16+32+32+16=96', 'D=4+96=100']) {
        if (!state.visibleText.includes(required)) fail(scope, `final missing ${required}`);
      }
    }
    for (const [index, block] of examples.entries()) {
      const record = state.records.find((item) => item.id === `dot-block-${index}`);
      const expectedState = state.phase < index + 1 ? 'waiting' : state.phase === index + 1 ? 'current' : 'complete';
      if (record?.state !== expectedState) fail(scope, `dot-block-${index} state=${record?.state}, expected ${expectedState}`);
      const expectedValues = `sfk=${index};pairs=16;A_low=${block.aLow};SFA=${block.sfa};A_real=${block.aReal};B_low=${block.bLow};SFB=${block.sfb};B_real=${block.bReal};contribution=${block.contribution}`;
      if (record?.value !== expectedValues) fail(scope, `dot-block-${index} values=${record?.value}`);
      if (record?.highlighted !== (state.phase === index + 1)) fail(scope, `dot-block-${index} highlight=${record?.highlighted}`);
      if (state.phase > index) {
        for (const required of [`A_real=${block.aLow}×${block.sfa}=${block.aReal}`, `B_real=${block.bLow}×${block.sfb}=${block.bReal}`]) {
          if (!record?.text.includes(required)) fail(scope, `dot-block-${index} visible scaling missing ${required}`);
        }
        const product = `P${index}=16×${block.aReal}×${block.bReal}=${block.contribution}`;
        if (!record?.text.includes(product)) fail(scope, `dot-block-${index} visible product missing ${product}`);
      } else if (record?.text.includes(`P${index}=16×`)) fail(scope, `dot-block-${index} product appeared while waiting`);
    }
    return;
  }
  if (STEP === 2) {
    const expectations = [
      ['scale-a', 1, `SFA=${NEGATIVE ? 2 : 1};A_low=2;A_real=2`],
      ['scale-b', 2, 'SFB=0.5;B_low=1;B_real=0.5'],
      ['block-product', 3, 'pairs=16;scaled=16'],
    ];
    for (const [id, index, value] of expectations) {
      const record = state.records.find((item) => item.id === id);
      const expectedState = state.phase < index ? 'waiting' : state.phase === index ? 'current' : 'complete';
      if (record?.state !== expectedState) fail(scope, `${id} state=${record?.state}, expected ${expectedState}`);
      if (record?.value !== value) fail(scope, `${id} values=${record?.value}, expected ${value}`);
      if (record?.highlighted !== (state.phase === index)) fail(scope, `${id} highlight=${record?.highlighted}, expected ${state.phase === index}`);
    }
    const counterfactual = state.records.find((item) => item.id === 'unscaled-product');
    if (counterfactual?.state !== (state.phase === FINAL_PHASE ? 'current' : 'waiting')) fail(scope, 'counterfactual state changed out of order');
    if (counterfactual?.value !== 'counterfactualScales=1;unscaled=32') fail(scope, `counterfactual=${counterfactual?.value}`);
    if (!state.mechanism.some((item) => item.kind === 'blue-key')) fail(scope, `phase ${state.phase} current swatch missing`);
    if (state.phase === FINAL_PHASE) {
      for (const required of ['SFA', 'SFB', 'A_real', 'B_real', '16×2×0.5=16', '16×2×1=32']) {
        if (!state.visibleText.includes(required)) fail(scope, `final missing ${required}`);
      }
    }
    return;
  }
  const blocks = [0, 1, 2, 3].map((sfk) => state.records.find((record) => record.id === `scale-block-${sfk}`));
  for (const [index, record] of blocks.entries()) {
    const expectedState = state.phase < index ? 'waiting' : state.phase === index ? 'current' : 'complete';
    if (record?.state !== expectedState) fail(scope, `scale-block-${index} state=${record?.state}, expected ${expectedState}`);
    const end = NEGATIVE && index === 0 ? 16 : index * 16 + 15;
    const accepted = state.phase >= index ? String([0, 17, 33, 63][index]) : '';
    const expectedValues = `sfk=${index};k=${index * 16}-${end};values=16;acceptedK=${accepted}`;
    if (record?.value !== expectedValues) fail(scope, `scale-block-${index} values=${record?.value}, expected ${expectedValues}`);
    const expectedHighlight = state.phase === index;
    if (record?.highlighted !== expectedHighlight) fail(scope, `scale-block-${index} highlight=${record?.highlighted}, expected ${expectedHighlight}`);
  }
  const probe = state.records.find((record) => record.id === 'k-probe');
  const k = [0, 17, 33, 63][Math.min(state.phase, 3)];
  const sfk = Math.floor(k / 16);
  const expectedProbe = state.phase === FINAL_PHASE ? 'probe=complete;acceptedK=0,17,33,63' : `k=${k};quotient=${sfk};remainder=${k % 16};sfk=${sfk}`;
  if (probe?.value !== expectedProbe) fail(scope, `k-probe=${probe?.value}, expected ${expectedProbe}`);
  const count = state.mechanism.find((item) => item.kind === 'scale-count');
  if (count?.value !== 'SF_K=4;formula=64/16=4;scope=total') fail(scope, `scale-count=${count?.value}, expected the constant total SF_K=4`);
  if (state.phase < FINAL_PHASE && !state.mechanism.some((item) => item.kind === 'blue-key')) fail(scope, `phase ${state.phase} current swatch missing`);
  if (state.phase === FINAL_PHASE && state.mechanism.some((item) => item.kind === 'blue-key')) fail(scope, 'stale current swatch remains with no current group');
  if (state.phase === FINAL_PHASE) {
    if (blocks.some((record) => record?.state !== 'complete')) fail(scope, 'final does not retain all four completed blocks');
    if (!state.visibleText.includes('// 16')) fail(scope, 'floor-division mechanism missing');
    for (const required of ['k = 0, 17, 33, 63', 'sfk = 0, 1, 2, 3']) {
      if (!state.visibleText.includes(required)) fail(scope, `final missing ${required}`);
    }
    const compact = state.visibleText.replace(/\s+/g, '');
    for (const k of [0, 17, 33, 63]) {
      const sfk = Math.floor(k / 16), remainder = k % 16;
      if (!compact.includes(`${k}//16=${sfk}`)) fail(scope, `final exact division missing for k=${k}`);
      if (!compact.includes(`r${remainder}`) && !compact.includes(`余${remainder}`)) fail(scope, `final remainder missing for k=${k}`);
    }
    if (!state.visibleText.includes(width < 600 ? 'k=0–15' : 'k=0…15')) fail(scope, 'first K range missing');
    if (!state.visibleText.includes(width < 600 ? 'k=48–63' : 'k=48…63')) fail(scope, 'last K range missing');
    if (!state.visibleText.includes('64 ÷ 16 = 4')) fail(scope, 'block-count formula missing');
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
    if (NEGATIVE_STYLE) await page.evaluate(`(() => { const style = document.createElement('style'); style.textContent = '.current-field > text { fill: rgb(28, 27, 25) !important; }'; document.head.appendChild(style); })()`);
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
        if (NEGATIVE && STEP === 3) await page.evaluate(`(() => {
          for (const el of document.querySelectorAll('[data-record="dot-block-1"] text')) {
            if (el.textContent.includes('P1=16×')) el.textContent = 'P1=16×0.5×4=33';
          }
        })()`);
        if (NEGATIVE && STEP === 4) await page.evaluate(`(() => {
          for (const el of document.querySelectorAll('[data-record="pack-group-2"] text')) {
            if (el.textContent.includes('TCol 2')) el.textContent = el.textContent.replace('TCol 2', 'TCol 3');
          }
        })()`);
        if (NEGATIVE && STEP === 5) await page.evaluate(`(() => {
          for (const el of document.querySelectorAll('[data-record="offset-target-cell"] text')) {
            if (el.textContent.includes('10 B')) el.textContent = el.textContent.replace('10 B', '11 B');
          }
        })()`);
        if (NEGATIVE && STEP === 6) await page.evaluate(`(() => {
          for (const el of document.querySelectorAll('[data-record="replica-p-1"] text')) {
            if (el.textContent.includes('(32,2,2)')) el.textContent = el.textContent.replace('(32,2,2)', '(32,2,3)');
          }
        })()`);
        if (NEGATIVE_HIDE && STEP === 3) await page.evaluate(`(() => {
          for (const el of document.querySelectorAll('[data-record="dot-block-1"] text')) {
            if (el.textContent.includes('P1=16×')) el.style.display = 'none';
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
      ? ['sfk', '64', '16', '3a24144defa6da03d4ab8a1dfcf513b18007d15f']
      : STEP === 2
        ? ['SFA', 'SFB', '0.5', '32', '16', '3a24144defa6da03d4ab8a1dfcf513b18007d15f']
        : STEP === 3
          ? ['SFA', 'SFB', '96', '100', '3a24144defa6da03d4ab8a1dfcf513b18007d15f']
          : STEP === 4
            ? ['SFA', '512', 'local_lane', 'Mgroup', 'TCol', '3a24144defa6da03d4ab8a1dfcf513b18007d15f']
            : STEP === 5
              ? ['SFA', 'byte_offset', 'local_lane', 'Mgroup', '10', '3a24144defa6da03d4ab8a1dfcf513b18007d15f']
              : ['SFA', 'warpx4', 'TLane', 'R[4:32@TLane]', '96', '289-322', '3a24144defa6da03d4ab8a1dfcf513b18007d15f'];
    for (const required of requiredDeep) {
      if (!record.text.includes(required)) fail(scope, `deep missing ${required}`);
    }
    if (STEP === 5) {
      const nextStep = lang === 'zh' ? '第 6 步沿用同一个逻辑字节' : 'Step 6 keeps the same logical byte';
      if (!record.text.includes(nextStep)) fail(scope, 'deep Next does not hand the same byte to Step 6');
    }
    if (STEP === 6) {
      const chainEnd = lang === 'zh' ? '规划中的六步链条到此闭合' : 'This closes the planned six-step chain';
      if (!record.text.includes(chainEnd)) fail(scope, 'deep Next does not close the six-step chain');
      const consumerPhase = lang === 'zh' ? '开头始终点明消费者' : 'The header names the consumer throughout';
      if (!record.text.includes(consumerPhase)) fail(scope, 'deep consumer phase wording is stale');
      if (record.text.includes(lang === 'zh' ? '第 7 步' : 'Step 7')) fail(scope, 'deep Next promises an unwritten Step 7');
    }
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
  step: STEP, totalSteps: TOTAL,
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
