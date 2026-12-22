import { mkdirSync, writeFileSync } from 'node:fs';
import { launch, sleep } from './lib/browser.mjs';

const BASE = process.env.BASE || 'http://localhost:4991/learning-sglang/ml-sys/ch/45-tile-reuse/';
const OUT = process.env.OUT || new URL('../.bot/out/ml45-audit/', import.meta.url).pathname;
const STEP = Number(process.env.STEP || 4);
const TOTAL = Number(process.env.TOTAL || 4);
const FINAL_PHASE = 5;
const NEGATIVE = process.env.NEGATIVE === '1';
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
    for (let node = el; node && node !== svg; node = node.parentElement) {
      const style = getComputedStyle(node);
      if (style.display === 'none' || style.visibility === 'hidden' || +style.opacity < 0.05) return false;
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
    flops: el.getAttribute('data-flops'), bytes: el.getAttribute('data-bytes'),
    width: el.getAttribute('width'), text: el.textContent.replace(/\\s+/g, ' ').trim(),
  }));
  const vars = new Set();
  for (const el of svg.querySelectorAll('*')) for (const name of ['fill', 'stroke']) {
    const match = (el.getAttribute(name) || '').match(/var\((--[^,)]+)\)/);
    if (match) vars.add(match[1]);
  }
  const undefinedVars = [...vars].filter((name) => !getComputedStyle(svg).getPropertyValue(name).trim());
  const firstFill = fig.querySelector('rect') ? getComputedStyle(fig.querySelector('rect')).fill : null;
  const controls = document.querySelector('.controls')?.getBoundingClientRect();
  const counter = document.querySelector('.counter')?.getBoundingClientRect();
  const captionEl = document.querySelector('.caption');
  const recapEl = fig.querySelector('[data-mech="l2-recap"]');
  const nextEl = fig.querySelector('[data-mech="l2-next"]');
  const recapBeforeNext = !recapEl || !nextEl || recapEl.getBoundingClientRect().bottom <= nextEl.getBoundingClientRect().top + 1;
  const dimensionNotes = [...svg.querySelectorAll('[data-dimension-role]')].filter(shown).map((el) => {
    const r = el.getBoundingClientRect();
    return { role: el.getAttribute('data-dimension-role'), text: el.textContent.trim(), left: r.left, right: r.right, top: r.top, bottom: r.bottom };
  });
  const panelRect = (selector) => {
    const el = svg.querySelector(selector);
    if (!el) return null;
    const r = el.getBoundingClientRect();
    return { left: r.left, right: r.right, top: r.top, bottom: r.bottom };
  };
  const tilePanel = panelRect('[data-tile-panel]');
  const derivePanel = panelRect('[data-derive-panel]');
  return {
    phase: +fig.dataset.animationPhase,
    finalPhase: +fig.dataset.animationFinalPhase,
    counter: document.querySelector('.counter')?.textContent.replace(/\\s+/g, ' ').trim(),
    aria: svg.getAttribute('aria-label'),
    captionText: captionEl?.textContent.replace(/\\s+/g, ' ').trim(),
    captionOverflow: captionEl ? captionEl.scrollHeight - captionEl.clientHeight : null,
    visibleText: texts.map((r) => r.text).join(' | '),
    minFont: texts.length ? Math.min(...texts.map((r) => r.size)) : null,
    overflow, overlaps, footnoteCollisions, undefinedVars, firstFill, mechanism, dimensionNotes, tilePanel, derivePanel,
    documentOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    controlsBottom: controls?.bottom,
    counterBottom: counter?.bottom,
    recapBeforeNext,
    svgHeight: sr.height,
    documentHeight: document.documentElement.scrollHeight,
    viewportHeight: innerHeight,
  };
})()`;
new Function(stateExpression);

const NAIVE = [0, 4, 8, 12, 16, 16];
const LOADED = [0, 4, 6, 8, 8, 8];
const FORMULAS = [
  'C00 = 0 + A00(1)×B00(5) + A01(2)×B10(7) = 19',
  'C01 = 0 + A00(1)×B01(6) + A01(2)×B11(8) = 22',
  'C10 = 0 + A10(3)×B00(5) + A11(4)×B10(7) = 43',
  'C11 = 0 + A10(3)×B01(6) + A11(4)×B11(8) = 50',
];
const SHAPE_IDS = ['1x7', '2x6', '3x5', '4x4'];
const SHAPE_FLOPS = [28, 48, 60, 64];
const SHAPE_INTENSITIES = ['0.875', '1.5', '1.875', '2'];
const L2_HBM = [0, 32, 32, 48, 48, 48];
const L2_HITS = [0, 0, 0, 16, 16, 16];
const L2_A0_STATES = ['shared', 'retained', 'retained', 'reused', 'reused', 'reused'];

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
    if (entry === 'previous') {
      await waitFor(page, `(() => { const f = document.querySelector('figure.viz'); return f?.dataset.animationStep === '${STEP - 2}' && f.dataset.animationPhase === f.dataset.animationFinalPhase; })()`);
      await page.press('ArrowRight');
    }
    await waitFor(page, `document.querySelector('figure.viz')?.dataset.animationStep === '${STEP - 1}'`);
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
        signatures.add(state.mechanism.map((m) => `${m.kind}:${m.id}:${m.state}:${m.value}:${m.text}`).join('|'));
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
        const count = (kind) => state.mechanism.filter((m) => m.kind === kind).length;
        if (STEP === 1) {
          const expectedNaive = NEGATIVE && phase === FINAL_PHASE ? 31 : NAIVE[phase] * 2;
          const expectedLoaded = LOADED[phase] * 2;
          const counterValue = (kind) => state.mechanism.find((m) => m.kind === kind)?.value;
          if (count('output') !== phase * 2 && phase < FINAL_PHASE) fail(scope, `phase ${phase} outputs=${count('output')}, expected ${phase * 2}`);
          if (phase === FINAL_PHASE && count('output') !== 8) fail(scope, `final outputs=${count('output')}, expected 8`);
          const expectedKeptCells = Math.max(LOADED[phase] - 4, 0);
          if (count('loaded-cell') !== expectedKeptCells) fail(scope, `phase ${phase} kept cells=${count('loaded-cell')}, expected ${expectedKeptCells}`);
          for (const cell of state.mechanism.filter((m) => m.kind === 'loaded-cell')) if (cell.state !== 'loaded') fail(scope, `phase ${phase} kept cell ${cell.id} state=${cell.state}`);
          if (count('current-legend') !== (phase >= 1 ? 1 : 0)) fail(scope, `phase ${phase} current legend count=${count('current-legend')}`);
          if (count('kept-legend') !== (phase >= 2 ? 1 : 0)) fail(scope, `phase ${phase} kept legend count=${count('kept-legend')}`);
          if (counterValue('naive-counter') !== String(NAIVE[phase])) fail(scope, `phase ${phase} naive counter=${counterValue('naive-counter')}, expected ${NAIVE[phase]}`);
          if (counterValue('reuse-counter') !== String(LOADED[phase])) fail(scope, `phase ${phase} reuse counter=${counterValue('reuse-counter')}, expected ${LOADED[phase]}`);
          const formulas = state.mechanism.filter((m) => m.kind === 'reuse-formula');
          const expectedFormula = phase === 0 ? 'C[i,j] = A[i,0]×B[0,j] + A[i,1]×B[1,j]' : FORMULAS[Math.min(phase - 1, FORMULAS.length - 1)];
          if (formulas.length !== (width < 600 ? 1 : 2)) fail(scope, `phase ${phase} formulas=${formulas.length}`);
          for (const formula of formulas) if (!formula.text.startsWith(expectedFormula)) fail(scope, `phase ${phase} formula=${formula.text}, expected prefix ${expectedFormula}`);
          for (const required of ['A[i,k]', 'B[k,j]', 'C[i,j]']) if (!state.visibleText.includes(required)) fail(scope, `phase ${phase} missing index heading ${required}`);
          const logicalAccounts = state.mechanism.filter((m) => m.kind === 'logical-account');
          const expectedLogicalLabel = NEGATIVE ? 'missing logical label' : width < 600
            ? lang === 'zh' ? '逻辑账 · 不同 A+B' : 'LOGICAL A+B · ONCE'
            : lang === 'zh' ? '逻辑账 · 不同 A+B 各计一次' : 'LOGICAL LOAD-ONCE · DISTINCT A+B';
          if (logicalAccounts.length !== 1 || logicalAccounts[0].state !== 'distinct-values' || !logicalAccounts[0].text.includes(expectedLogicalLabel)) {
            fail(scope, `phase ${phase} logical account=${JSON.stringify(logicalAccounts)}, expected ${expectedLogicalLabel}`);
          }
          const logicalScope = lang === 'zh' ? '不指定存储层' : 'no memory level or transfer path';
          if (!state.visibleText.includes(logicalScope)) fail(scope, `phase ${phase} missing logical-account scope ${logicalScope}`);
          const accounts = state.mechanism.filter((m) => m.kind === 'byte-account');
          if (accounts.length !== 2) fail(scope, `phase ${phase} byte accounts=${accounts.length}, expected 2`);
          for (const account of accounts) {
            const expectedValues = account.id === 'naive' ? NAIVE[phase] : LOADED[phase];
            if (account.value !== String(expectedValues) || account.bytes !== String(expectedValues * 2)) {
              fail(scope, `phase ${phase} ${account.id} account values=${account.value} bytes=${account.bytes}, expected ${expectedValues}/${expectedValues * 2}`);
            }
            const valueText = lang === 'zh' ? `${expectedValues} 个值 × 2` : `${expectedValues} values × 2`;
            if (!account.text.includes(valueText)) fail(scope, `phase ${phase} ${account.id} missing byte multiplication ${valueText}: ${account.text}`);
            if (width >= 600 && !account.text.includes('bytes/')) fail(scope, `phase ${phase} ${account.id} missing bytes-per-value unit: ${account.text}`);
          }
          const bars = state.mechanism.filter((m) => m.kind === 'byte-bar');
          const naiveBytes = bars.filter((bar) => bar.id === 'naive').reduce((sum, bar) => sum + Number(bar.value) * 2, 0);
          const reuseBytes = bars.filter((bar) => bar.id === 'reuse').reduce((sum, bar) => sum + Number(bar.value) * 2, 0);
          if (naiveBytes !== expectedNaive || reuseBytes !== expectedLoaded) fail(scope, `phase ${phase} byte totals naive=${naiveBytes}/${expectedNaive} reuse=${reuseBytes}/${expectedLoaded}`);
          for (const bar of bars) {
            const maxWidth = width < 600 ? 62 : 280;
            const expectedWidth = maxWidth * Number(bar.value) * 2 / 32;
            if (Math.abs(Number(bar.width) - expectedWidth) > 0.01) fail(scope, `phase ${phase} ${bar.id} bar width=${bar.width}, expected ${expectedWidth}`);
          }
          if (phase === FINAL_PHASE) {
            for (const required of ['16 FLOPs', '19', '22', '43', '50', '32 bytes', '16 bytes']) {
              if (!state.visibleText.includes(required) && !state.captionText.includes(required)) fail(scope, `final missing ${required}`);
            }
            const conventionParts = width < 600
              ? [lang === 'zh' ? '4 输出 ×（2 乘 + 2 加）= 16 FLOPs' : '4 outputs × (2× + 2+) = 16 FLOPs']
              : ['2× + 2+ = 4 FLOPs'];
            for (const required of conventionParts) if (!state.visibleText.includes(required)) fail(scope, `final missing FLOP convention ${required}`);
          }
        } else if (STEP === 2) {
          const mechState = (kind) => state.mechanism.find((m) => m.kind === kind)?.state;
          const matrixShapes = state.mechanism.filter((m) => m.kind === 'matrix-shape');
          const matrixCells = state.mechanism.filter((m) => m.kind === 'matrix-cell');
          if (matrixShapes.length !== 3 || matrixCells.length !== 12) fail(scope, `phase ${phase} matrix shapes=${matrixShapes.length} cells=${matrixCells.length}, expected 3/12`);
          for (const id of ['A', 'B', 'C']) {
            const shape = matrixShapes.find((m) => m.id === id);
            const expectedLabels = width < 600 ? { A: 'A=Mt×K', B: 'B=K×Nt', C: 'C=Mt×Nt' } : { A: 'A = Mt × K', B: 'B = K × Nt', C: 'C = Mt × Nt' };
            if (shape?.state !== 'shown' || shape.value !== '2x2') fail(scope, `phase ${phase} matrix ${id} state=${shape?.state} shape=${shape?.value}`);
            if (!shape?.text.includes(expectedLabels[id])) fail(scope, `phase ${phase} matrix ${id} label=${shape?.text}, expected ${expectedLabels[id]}`);
            if (matrixCells.filter((m) => m.id.startsWith(`${id}-`)).length !== 4) fail(scope, `phase ${phase} matrix ${id} does not have four cells`);
          }
          const sharedKRoles = lang === 'zh'
            ? [width < 600 ? 'K：A 列，B 行' : 'K = A 的列数 = B 的行数', width < 600 ? 'K = 每格乘积数' : '= 每个 C 输出的乘积数']
            : [width < 600 ? 'K: A columns, B rows' : 'K = A columns = B rows', width < 600 ? 'K = products per C' : '= products per C output'];
          for (const required of sharedKRoles) {
            if (!state.visibleText.includes(required)) fail(scope, `phase ${phase} missing shared-K role ${required}`);
          }
          const dimensionRoles = lang === 'zh'
            ? width < 600 ? ['Mt=C 行数', 'Nt=C 列数'] : ['Mt：A 和 C 的行数', 'Nt：B 和 C 的列数']
            : width < 600 ? ['Mt=C rows', 'Nt=C columns'] : ['Mt: A and C rows', 'Nt: B and C columns'];
          for (const required of dimensionRoles) if (!state.visibleText.includes(required)) fail(scope, `phase ${phase} missing Mt/Nt definition ${required}`);
          if (width >= 600) {
            if (!state.tilePanel || !state.derivePanel || !state.dimensionNotes.length) fail(scope, `phase ${phase} missing dimension-containment geometry`);
            for (const note of state.dimensionNotes) {
              if (state.tilePanel && (note.left < state.tilePanel.left - 1 || note.right > state.tilePanel.right + 1 || note.top < state.tilePanel.top - 1 || note.bottom > state.tilePanel.bottom + 1)) {
                fail(scope, `phase ${phase} ${note.role} note escapes tile panel ${JSON.stringify(note)}`);
              }
              if (state.derivePanel && note.right > state.derivePanel.left + 1) fail(scope, `phase ${phase} ${note.role} note crosses into derive panel by ${note.right - state.derivePanel.left}`);
            }
          }
          const bytesPerValue = width < 600 ? 'b=2 bytes' : lang === 'zh' ? 'b=2 bytes/值' : 'b=2 bytes/value';
          if (!state.visibleText.includes(bytesPerValue)) fail(scope, `phase ${phase} missing byte unit ${bytesPerValue}`);
          if (count('intensity-k-check') !== (phase >= 4 ? 1 : 0)) fail(scope, `phase ${phase} K-doubling check count=${count('intensity-k-check')}`);
          if (phase >= 4) {
            const check = state.mechanism.find((m) => m.kind === 'intensity-k-check');
            for (const required of ['16', '32', 'K']) if (!check?.text.includes(required)) fail(scope, `phase ${phase} K-doubling check missing ${required}: ${check?.text}`);
            if (width >= 600) {
              for (const required of ['F: 16 → 32 FLOPs', 'D: 16 → 32 bytes', '16÷16 = 32÷32 = 1']) {
                if (!check?.text.includes(required)) fail(scope, `phase ${phase} desktop K-doubling check missing ${required}: ${check?.text}`);
              }
            } else {
              const fixedCondition = lang === 'zh' ? 'Mt、Nt、b 不变' : 'Mt,Nt,b fixed';
              for (const required of ['F:16→32', 'D:16→32', 'K÷K=1', fixedCondition, 'I=2·Mt·Nt/[b·(Mt+Nt)]']) {
                if (!check?.text.includes(required)) fail(scope, `phase ${phase} phone K-doubling check missing ${required}: ${check?.text}`);
              }
            }
          }
          if (count('current-calculation-legend') !== (phase >= 1 ? 1 : 0)) fail(scope, `phase ${phase} current-calculation legend count=${count('current-calculation-legend')}`);
          if (mechState('intensity-work') !== (phase >= 1 ? 'derived' : 'pending')) fail(scope, `phase ${phase} work state=${mechState('intensity-work')}`);
          if (mechState('intensity-bytes') !== (phase >= 2 ? 'derived' : 'pending')) fail(scope, `phase ${phase} bytes state=${mechState('intensity-bytes')}`);
          if (mechState('intensity-ratio') !== (phase >= 3 ? 'derived' : 'pending')) fail(scope, `phase ${phase} ratio state=${mechState('intensity-ratio')}`);
          if (count('intensity-cancel') !== (phase >= 4 ? 1 : 0)) fail(scope, `phase ${phase} cancellation count=${count('intensity-cancel')}`);
          if (count('intensity-result') !== (phase >= 3 ? 1 : 0)) fail(scope, `phase ${phase} result count=${count('intensity-result')}`);
          if (phase === FINAL_PHASE) {
            for (const required of ['16 FLOPs', '16 bytes', '1 FLOP/byte', '0.5 FLOP/byte', width < 600 ? 'K÷K=1' : 'K ÷ K = 1', 'Mt', 'Nt']) {
              if (!state.visibleText.includes(required) && !state.captionText.includes(required)) fail(scope, `final missing ${required}`);
            }
            if (count('h100-peak-model') !== 1) fail(scope, `peak-model count=${count('h100-peak-model')}`);
            const expectedPeak = NEGATIVE ? '999' : '295';
            for (const required of ['H100', '989', '3.35', expectedPeak]) if (!state.visibleText.includes(required)) fail(scope, `final peak model missing ${required}`);
            if (!state.visibleText.includes('D=HBM') && !state.visibleText.includes('D 来自 HBM')) fail(scope, 'conditional HBM denominator missing');
            if (state.visibleText.includes('≪')) fail(scope, 'unexplained much-less-than symbol');
            const plainComparison = lang === 'zh' ? ['远低于', '低于', '更低'] : ['far below', 'below'];
            if (!plainComparison.some((text) => state.visibleText.includes(text))) fail(scope, 'plain-language peak comparison missing');
          }
        } else if (STEP === 3) {
          const expectedLegendCount = phase === 0 ? 0 : 1;
          if (count('shape-legend') !== expectedLegendCount) fail(scope, `phase ${phase} legend count=${count('shape-legend')}, expected ${expectedLegendCount}`);
          if (width < 600 && !state.visibleText.includes('I: FLOP/byte')) fail(scope, `phase ${phase} missing shared intensity unit`);
          for (const required of ['Mt+Nt=8', 'K=2', 'b=2', 'D = 2 × 8 × 2 = 32 bytes', 'Mt,Nt=1,2,3,...', 'Mt≤Nt']) {
            if (!state.visibleText.includes(required)) fail(scope, `phase ${phase} missing fixed experiment or enumeration rule ${required}`);
          }
          const mirrorRule = lang === 'zh' ? '交换后和、积不变' : 'swap: same sum+product';
          if (!state.visibleText.includes(mirrorRule)) fail(scope, `phase ${phase} missing mirror deduplication rule ${mirrorRule}`);
          const stageAndCaption = `${state.visibleText} ${state.captionText}`;
          if (!stageAndCaption.includes(lang === 'zh' ? '固定 32-byte 输入预算' : 'fixed 32-byte input budget')) {
            fail(scope, `phase ${phase} missing fixed-input-budget condition`);
          }
          for (const absolute of lang === 'zh' ? ['只改变输出形状', '只改形状'] : ['only the output shape changes', 'change only the output shape']) {
            if (stageAndCaption.includes(absolute)) fail(scope, `phase ${phase} absolute shape-change claim ${absolute}`);
          }
          const candidates = state.mechanism.filter((m) => m.kind === 'shape-candidate');
          if (candidates.length !== 4) fail(scope, `phase ${phase} shape candidates=${candidates.length}, expected 4`);
          const visibleCount = Math.min(phase, 4);
          for (let i = 0; i < candidates.length; i++) {
            const candidate = candidates[i];
            const expectedFlops = i < visibleCount ? SHAPE_FLOPS[i] + (NEGATIVE && phase === FINAL_PHASE && i === 3 ? 1 : 0) : null;
            const expectedIntensity = i < visibleCount ? SHAPE_INTENSITIES[i] : null;
            const expectedState = phase === FINAL_PHASE ? (i === 3 ? 'best' : 'complete') : phase === i + 1 ? 'current' : i < visibleCount ? 'complete' : 'waiting';
            if (candidate.id !== SHAPE_IDS[i]) fail(scope, `phase ${phase} candidate ${i} id=${candidate.id}`);
            if (candidate.state !== expectedState) fail(scope, `phase ${phase} ${candidate.id} state=${candidate.state}, expected ${expectedState}`);
            if (candidate.value !== expectedIntensity) fail(scope, `phase ${phase} ${candidate.id} intensity=${candidate.value}, expected ${expectedIntensity}`);
            if (candidate.flops !== (expectedFlops === null ? null : String(expectedFlops))) fail(scope, `phase ${phase} ${candidate.id} FLOPs=${candidate.flops}, expected ${expectedFlops}`);
            if (candidate.bytes !== '32') fail(scope, `phase ${phase} ${candidate.id} bytes=${candidate.bytes}, expected 32`);
            const outputs = [7, 12, 15, 16][i];
            const mt = i + 1, nt = 8 - mt;
            const visibleParts = i >= visibleCount ? [] : width < 600 ? [
              `${mt} × ${nt} = ${outputs}`,
              `${SHAPE_FLOPS[i]} FLOPs`,
              i === 3 ? 'I=2 FLOP/byte' : `I=${SHAPE_INTENSITIES[i]}`,
            ] : [
              `${mt} × ${nt}`,
              lang === 'zh' ? `${outputs} 个输出格` : `${outputs} output cells`,
              `F = ${SHAPE_FLOPS[i]} FLOPs`,
              'D = 32 bytes',
              `I = ${SHAPE_FLOPS[i]} ÷ 32`,
              `= ${SHAPE_INTENSITIES[i]} FLOP/byte`,
            ];
            for (const required of visibleParts) if (!candidate.text.includes(required)) fail(scope, `phase ${phase} ${candidate.id} visible record missing ${required}: ${candidate.text}`);
            if (i >= visibleCount && candidate.text.includes('FLOPs')) fail(scope, `phase ${phase} ${candidate.id} revealed work early: ${candidate.text}`);
          }
          if (!state.visibleText.includes('D = 2 × 8 × 2 = 32 bytes')) fail(scope, `phase ${phase} missing visible shared input account`);
          const proof = state.mechanism.find((m) => m.kind === 'shape-proof');
          if (proof?.state !== (phase === FINAL_PHASE ? 'proved' : 'waiting')) fail(scope, `phase ${phase} proof=${proof?.state}`);
          if (phase < FINAL_PHASE) {
            const goalParts = lang === 'zh' ? ['D、K 固定', 'I 越高', '16 个输出'] : ['fixed d,k', 'higher i', '16 outputs'];
            for (const required of goalParts) if (!proof?.text.toLowerCase().includes(required.toLowerCase())) fail(scope, `phase ${phase} proof goal missing ${required}: ${proof?.text}`);
          }
          if (phase === FINAL_PHASE) {
            for (const required of ['1 × 7', '2 × 6', '3 × 5', '4 × 4', '64 FLOPs', '32 bytes', '2 FLOP/byte', '16 − (Mt − 4)²']) {
              if (!state.visibleText.includes(required) && !state.captionText.includes(required)) fail(scope, `final missing ${required}`);
            }
            const conclusion = lang === 'zh' ? 'I 也最高' : 'highest intensity';
            if (!state.captionText.includes(conclusion)) fail(scope, `final caption missing square-intensity conclusion ${conclusion}`);
            const symbolParts = lang === 'zh' ? ['² = 自乘', '≤ = 最多', '≥ = 至少'] : width < 600 ? ['² = self×self', '≤ = at most', '≥ = at least'] : ['² = times itself', '≤ = at most', '≥ = at least'];
            for (const required of symbolParts) if (!state.visibleText.includes(required)) fail(scope, `final missing symbol explanation ${required}`);
          }
        } else {
          const counterValue = (kind) => state.mechanism.find((m) => m.kind === kind)?.value;
          const mechState = (kind, id) => state.mechanism.find((m) => m.kind === kind && m.id === id)?.state;
          const intensityScopes = lang === 'zh'
            ? width < 600 ? ['第2步I:全部输入', 'I(HBM):只算HBM'] : ['第 2 步 I：全部输入字节', 'I(HBM)：只算 HBM bytes，不算 L2']
            : width < 600 ? ['Step 2 I: all input', 'I(HBM): HBM only'] : ['Step 2 I: all input bytes', 'I(HBM): HBM bytes only, L2 excluded'];
          for (const required of intensityScopes) if (!state.visibleText.includes(required)) fail(scope, `phase ${phase} missing intensity denominator ${required}`);
          const outcomeTitle = lang === 'zh' ? '独立结果' : width < 600 ? 'separate outcomes' : 'separate miss and hit outcomes';
          if (!state.visibleText.includes(outcomeTitle)) fail(scope, `phase ${phase} missing separate-outcomes title ${outcomeTitle}`);
          const partitions = state.mechanism.filter((m) => m.kind === 'l2-partition');
          const expectedPartition = NEGATIVE ? 'wrong-partition' : 'A0×[B0|B1]=[C0|C1]';
          if (partitions.length !== 1 || partitions[0].state !== 'shown' || partitions[0].value !== expectedPartition) {
            fail(scope, `phase ${phase} partition=${JSON.stringify(partitions)}, expected ${expectedPartition}`);
          }
          for (const required of ['A0(4×2)', 'B0(2×4)', 'B1(2×4)', 'C0(4×4)', 'C1(4×4)', '2×8', '4×8', '8 values', '16 bytes']) {
            if (!partitions[0]?.text.includes(required)) fail(scope, `phase ${phase} partition missing ${required}: ${partitions[0]?.text}`);
          }
          for (const id of ['C0', 'C1']) {
            const tile = state.mechanism.find((m) => m.kind === 'l2-tile' && m.id === id);
            const required = `A0×${id === 'C0' ? 'B0' : 'B1'}`;
            if (!tile?.text.replace(/\s/g, '').includes(required)) fail(scope, `phase ${phase} ${id} missing multiplication ${required}: ${tile?.text}`);
          }
          if (/C[01]=A0\+B[01]/.test(state.visibleText.replace(/\s/g, ''))) fail(scope, `phase ${phase} matrix addition label remains`);
          const expectedHbm = L2_HBM[phase] + (NEGATIVE && phase === FINAL_PHASE ? 1 : 0);
          if (counterValue('l2-hbm') !== String(expectedHbm)) fail(scope, `phase ${phase} HBM=${counterValue('l2-hbm')}, expected ${expectedHbm}`);
          if (counterValue('l2-hit') !== String(L2_HITS[phase])) fail(scope, `phase ${phase} L2 hits=${counterValue('l2-hit')}, expected ${L2_HITS[phase]}`);
          if (mechState('l2-input', 'A0') !== L2_A0_STATES[phase]) fail(scope, `phase ${phase} A0=${mechState('l2-input', 'A0')}, expected ${L2_A0_STATES[phase]}`);
          if (count('l2-cache-copy') !== (phase >= 1 ? 1 : 0)) fail(scope, `phase ${phase} L2 copies=${count('l2-cache-copy')}, expected ${phase >= 1 ? 1 : 0}`);
          if (mechState('l2-tile', 'C0') !== (phase >= 1 ? 'done' : 'waiting')) fail(scope, `phase ${phase} C0=${mechState('l2-tile', 'C0')}`);
          const expectedC1 = phase >= 3 ? 'done' : phase === 2 ? 'needs-input' : 'waiting';
          if (mechState('l2-tile', 'C1') !== expectedC1) fail(scope, `phase ${phase} C1=${mechState('l2-tile', 'C1')}, expected ${expectedC1}`);
          const cases = state.mechanism.filter((m) => m.kind === 'l2-case');
          if (cases.length !== (phase >= 4 ? 2 : 0)) fail(scope, `phase ${phase} cases=${cases.length}`);
          if (phase >= 4) {
            for (const testCase of cases) {
              const expectedBytes = testCase.id === 'miss' ? '64' : '48';
              if (testCase.value !== expectedBytes) fail(scope, `phase ${phase} ${testCase.id} bytes=${testCase.value}, expected ${expectedBytes}`);
              const expectedState = NEGATIVE ? 'sequential' : 'alternative';
              if (testCase.state !== expectedState) fail(scope, `phase ${phase} ${testCase.id} outcome=${testCase.state}, expected ${expectedState}`);
              const caseLabel = width < 600
                ? testCase.id === 'miss' ? lang === 'zh' ? 'A·未命中' : 'A·MISS' : lang === 'zh' ? 'B·命中' : 'B·HIT'
                : testCase.id === 'miss' ? lang === 'zh' ? '结果 A · 未命中' : 'CASE A · MISS' : lang === 'zh' ? '结果 B · 命中' : 'CASE B · HIT';
              if (!testCase.text.includes(caseLabel)) fail(scope, `phase ${phase} ${testCase.id} missing alternative label ${caseLabel}: ${testCase.text}`);
            }
          }
          if (count('l2-savings') !== (phase === FINAL_PHASE ? 1 : 0)) fail(scope, `phase ${phase} savings count=${count('l2-savings')}`);
          if (count('l2-next') !== (phase === FINAL_PHASE ? 1 : 0)) fail(scope, `phase ${phase} next count=${count('l2-next')}`);
          if (count('l2-recap') !== (phase === FINAL_PHASE ? 1 : 0)) fail(scope, `phase ${phase} recap count=${count('l2-recap')}`);
          if (phase === FINAL_PHASE) {
            const recap = state.mechanism.find((m) => m.kind === 'l2-recap');
            const expectedRecap = NEGATIVE ? 'wrong-recap' : 'load-once|square-max-intensity|l2-hbm-savings';
            if (recap?.state !== 'shown' || recap.value !== expectedRecap) fail(scope, `final recap=${JSON.stringify(recap)}, expected ${expectedRecap}`);
            if (!state.recapBeforeNext) fail(scope, 'three-rule recap is not before the A0 to C0 handoff');
            const recapRules = lang === 'zh'
              ? width < 600 ? ['1 只装一次', '+ 在 tile 内复用', '2 I=F÷D', '固定 D：方形 I 最大', '3 L2 命中', '省 HBM'] : ['1 · tile 内复用：只装一次', '2 · I=F÷D · 固定 D：方形 I 最大', '3 · L2 命中：少读 HBM bytes']
              : width < 600 ? ['1 load once', '+ reuse within tile', '2 I=F÷D', 'fixed D: square=max I', '3 L2 hit', 'save HBM'] : ['1 · LOAD ONCE; REUSE WITHIN A TILE', '2 · I=F÷D · FIXED D: SQUARE HAS MAX I', '3 · L2 HIT: SAVE HBM BYTES'];
            for (const required of recapRules) if (!state.visibleText.includes(required)) fail(scope, `final missing recap rule ${required}`);
            const phoneScope = lang === 'zh' ? '构造命中：A0 留下 · 计数，不是实测' : 'constructed hit: A0 kept · counted, not measured';
            if (width < 600 && !state.visibleText.includes(phoneScope)) fail(scope, `final missing constructed-hit scope ${phoneScope}`);
            for (const required of ['A0', '128', '64', '48', '16', '25', '2.67']) {
              if (!state.visibleText.includes(required) && !state.captionText.includes(required)) fail(scope, `final missing ${required}`);
            }
            const hbmLabels = width < 600
              ? ['I(HBM)=2', 'I(HBM)≈2.67']
              : lang === 'zh' ? ['命中 I(HBM)=2.67'] : ['hit I(HBM)=2.67'];
            for (const required of hbmLabels) if (!state.visibleText.includes(required)) fail(scope, `final missing scoped HBM intensity label ${required}`);
            for (const bare of ['A·MISS·I=2', 'A·未命中·I=2', 'B·HIT·I≈2.67', 'B·命中·I≈2.67', 'hit 2.67', '命中 I=2.67']) {
              if (state.visibleText.includes(bare)) fail(scope, `final bare intensity label ${bare}`);
            }
            if (count('h100-peak-model') !== 1) fail(scope, `peak-model count=${count('h100-peak-model')}`);
            const expectedPeak = NEGATIVE ? '999' : '295';
            for (const required of ['H100', '989', '3.35', expectedPeak]) if (!state.visibleText.includes(required)) fail(scope, `final peak model missing ${required}`);
            if (state.visibleText.includes('≪')) fail(scope, 'unexplained much-less-than symbol');
            const plainComparison = lang === 'zh' ? ['远低于', '低于', '更低'] : ['far below', 'below'];
            if (!plainComparison.some((text) => state.visibleText.includes(text))) fail(scope, 'plain-language peak comparison missing');
            if (width === 1440) for (const required of [
              '64 bytes', '48 bytes',
              lang === 'zh' ? '64 中少 16 = HBM 减少 25%' : '16 fewer of 64 = 25% less HBM',
              'I(HBM) = 128÷64 = 2', 'I(HBM) = 128÷48 ≈ 2.67',
              lang === 'zh' ? 'L2 提供 = 16 bytes' : 'from L2 = 16 bytes',
              lang === 'zh' ? 'C0 读取 → 留下 → C1 命中' : 'C0 read → kept → C1 hit',
            ]) {
              if (!state.visibleText.includes(required)) fail(scope, `final desktop missing ${required}`);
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
    if (!reduced && seen.size !== FINAL_PHASE + 1) fail(scope, `expected 6 phases, got ${[...seen]}`);
    if (reduced && (!seen.has(FINAL_PHASE) || states.length !== 1)) fail(scope, 'reduced motion did not land directly on final phase');
    if (signatures.size < (reduced ? 1 : FINAL_PHASE + 1)) fail(scope, 'mechanism evidence did not change');
    stageEntries.push({ scope, lang, width, height, reduced, mechanismChanges: signatures.size, states });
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
  if (STEP > 1) configs.push(
    { lang: 'en', width: 1440, height: 900, entry: 'previous' },
    { lang: 'zh', width: 1440, height: 900, entry: 'previous' },
    { lang: 'zh', width: 390, height: 844, entry: 'previous' },
  );
  for (const config of configs) await stageEntry(config.lang, config.width, config.height, !!config.reduced, config.entry || 'direct');
  if (!process.env.SKIP_DEEP) for (const lang of ['en', 'zh']) for (const width of [1440, 360, 390, 430]) await deepEntry(lang, width, width === 1440 ? 900 : 844);
} finally {
  await browser.close();
}

const stageStateCount = stageEntries.reduce((sum, entry) => sum + entry.states.length, 0);
const report = {
  step: STEP,
  totalSteps: TOTAL,
  entryMatrixNote: STEP === 1 ? 'Single-step draft: direct ?step=1 entries only; no in-chapter previous entry exists.' : 'Direct entries at every language and viewport, plus previous-step entries on English desktop, Chinese desktop and Chinese 390px.',
  stageEntryCount: stageEntries.length,
  stageStateCount,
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
