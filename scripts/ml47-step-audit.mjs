import { mkdirSync, writeFileSync } from 'node:fs';
import { launch, sleep } from './lib/browser.mjs';

const BASE = process.env.BASE || 'http://localhost:4995/learning-sglang/ml-sys/ch/47-tensor-core-data-paths/';
const OUT = process.env.OUT || new URL('../.bot/out/ml47-audit/', import.meta.url).pathname;
const NEGATIVE = process.env.NEGATIVE === '1';
const SKIP_DEEP = process.env.SKIP_DEEP === '1';
const FINAL_PHASE = 4;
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
    text: el.textContent.replace(/\\s+/g, ' ').trim(),
    x: el.getBoundingClientRect().x, y: el.getBoundingClientRect().y,
  }));
  const vars = new Set();
  for (const el of svg.querySelectorAll('*')) for (const name of ['fill', 'stroke']) {
    const match = (el.getAttribute(name) || '').match(/var\((--[^,)]+)\)/);
    if (match) vars.add(match[1]);
  }
  const undefinedVars = [...vars].filter((name) => !getComputedStyle(svg).getPropertyValue(name).trim());
  const firstRect = fig.querySelector('rect');
  const firstFill = firstRect ? getComputedStyle(firstRect).fill : null;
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
    overflow, overlaps, footnoteCollisions, undefinedVars, firstFill, mechanism,
    documentOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    controlsBottom: controls?.bottom, counterBottom: counter?.bottom,
    svgHeight: sr.height, documentHeight: document.documentElement.scrollHeight, viewportHeight: innerHeight,
  };
})()`;
new Function(stateExpression);

const expectedGenerationState = (index, phase) => phase < index + 1 ? 'waiting' : phase === index + 1 ? 'current' : 'complete';

async function stageEntry(lang, width, height, reduced = false) {
  const scope = `${lang}-${width}-direct${reduced ? '-reduced' : ''}`;
  const page = await browser.tab({ width, height, mobile: width < 600, reducedMotion: reduced });
  const states = [];
  const signatures = new Set();
  try {
    await page.goto(`${BASE}?step=1`);
    await page.evaluate(`localStorage.setItem('lang','${lang}'); localStorage.setItem('deep','0')`);
    await page.goto(`${BASE}?step=1`);
    await waitFor(page, `document.querySelector('figure.viz')?.dataset.animationStep === '0'`);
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
        if (state.counter !== '01 / 01') fail(scope, `counter ${state.counter}`);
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
        const mechState = (kind, id) => state.mechanism.find((m) => m.kind === kind && (!id || m.id === id))?.state;
        if (mechState('equation') !== (state.phase === 0 ? 'current' : 'complete')) fail(scope, `phase ${state.phase} equation state`);
        if (mechState('next-preview') !== (state.phase === FINAL_PHASE ? 'current' : 'waiting')) fail(scope, `phase ${state.phase} preview state`);
        for (const [index, id] of ['ampere', 'hopper', 'blackwell'].entries()) {
          const generation = state.mechanism.find((m) => m.kind === 'generation' && m.id === id);
          const expected = expectedGenerationState(index, state.phase);
          if (generation?.state !== expected) fail(scope, `phase ${state.phase} ${id}=${generation?.state}, expected ${expected}`);
          const expectedValues = { ampere: 'A,B,C,D=registers', hopper: 'A=registers|SMEM;B=SMEM;C,D=registers', blackwell: 'A,B=SMEM;C,D=TMEM' }[id];
          if (generation?.value !== expectedValues) fail(scope, `phase ${state.phase} ${id} values=${generation?.value}`);
          if (expected === 'waiting' && generation?.text.includes('→')) fail(scope, `phase ${state.phase} ${id} revealed its path early`);
        }
        const currentKinds = state.mechanism.filter((m) => m.state === 'current').map((m) => m.id);
        const expectedCurrent = ['equation', 'ampere', 'hopper', 'blackwell', 'next-preview'][state.phase];
        if (currentKinds.length !== 1 || currentKinds[0] !== expectedCurrent) fail(scope, `phase ${state.phase} current=${currentKinds}, expected ${expectedCurrent}`);
        if (state.mechanism.filter((m) => m.kind === 'blue-key').length !== 1) fail(scope, `phase ${state.phase} blue key missing`);
        if (state.phase === FINAL_PHASE) {
          const expectedCount = NEGATIVE ? 129 : 128;
          const preview = state.mechanism.find((m) => m.kind === 'next-preview');
          if (preview?.value !== `${expectedCount}/32=4`) fail(scope, `preview=${preview?.value}, expected ${expectedCount}/32=4`);
          for (const required of ['D = A × B + C', 'AMPERE', 'HOPPER', 'BLACKWELL', '16 × 8', '128', '32 lanes = 32', '4']) {
            if (!state.visibleText.includes(required)) fail(scope, `final missing ${required}`);
          }
          const registerDefinition = width === 1440 ? (lang === 'zh' ? 'register = 每个 lane 的 | 小存储' : 'registers = each lane’s | small storage') : (lang === 'zh' ? '每个 lane 的小存储' : 'each lane’s small storage');
          const smemDefinition = width === 1440 ? (lang === 'zh' ? 'SMEM = 芯片内 | 共享存储' : 'SMEM = shared | on-chip storage') : (lang === 'zh' ? '芯片内共享存储' : 'shared on-chip storage');
          const tmemDefinition = width === 1440 ? (lang === 'zh' ? 'TMEM = lane + column | 存储' : 'TMEM = lane + column | storage') : (lang === 'zh' ? 'lane + column 存储' : 'lane + column storage');
          const inputDefinition = width === 1440 ? (lang === 'zh' ? 'A、B = 输入的小块数' : 'A, B = input number blocks') : (lang === 'zh' ? 'A,B = 输入的小块数' : 'A,B = input blocks');
          const workerDefinition = lang === 'zh' ? '32 个计算单元' : '32 workers';
          const readDirection = width === 1440 ? (lang === 'zh' ? '读取 A、B、C：register' : 'read A, B, C: registers') : (lang === 'zh' ? '读取 A、B、C：register' : 'read A,B,C: registers');
          const motivation = lang === 'zh' ? (width === 1440 ? '结果也会算错' : '结果出错') : 'wrong result';
          if (!state.visibleText.includes(readDirection)) fail(scope, 'explicit Ampere read direction missing');
          if (!state.visibleText.includes(motivation)) fail(scope, 'wrong-element motivation missing');
          if (!state.visibleText.includes(inputDefinition)) fail(scope, 'A/B input definition missing');
          if (!state.visibleText.includes(workerDefinition)) fail(scope, 'lane worker definition missing');
          if (!state.visibleText.includes(registerDefinition)) fail(scope, `register definition missing: ${registerDefinition}`);
          if (!state.visibleText.includes(smemDefinition)) fail(scope, `SMEM definition missing: ${smemDefinition}`);
          if (!state.visibleText.includes(tmemDefinition)) fail(scope, `TMEM definition missing: ${tmemDefinition}`);
        }
        if ((lang === 'en' && width === 1440) || (lang === 'zh' && width === 390)) {
          const label = state.phase === FINAL_PHASE ? 'final' : `p${state.phase}`;
          writeFileSync(`${OUT}s1-${lang}-${width}-direct-${label}.png`, await page.screenshot());
        }
      }
      if (seen.has(FINAL_PHASE)) break;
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
    await page.goto(`${BASE}?step=1`);
    await page.evaluate(`localStorage.setItem('lang','${lang}'); localStorage.setItem('deep','0')`);
    await page.goto(`${BASE}?step=1`);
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
    const expectedHeading = lang === 'zh' ? '第 1 步' : 'Step 1';
    if (record.counter !== '01 / 01' || !record.heading?.includes(expectedHeading)) fail(scope, `wrong drawer step: ${record.counter} ${record.heading}`);
    if (record.bodyOverflow > 1 || record.documentOverflow > 1 || record.captionOverflow > 1) fail(scope, `drawer overflow body=${record.bodyOverflow} page=${record.documentOverflow} caption=${record.captionOverflow}`);
    if (!record.mathCount || record.formulaOverflow.some((n) => n > 1) || record.mathOverflow.some((n) => n > 1) || record.tableOverflow.some((n) => n > 1)) fail(scope, 'formula or table overflow');
    if (record.rawMath || record.katexErrors) fail(scope, 'raw math or KaTeX error');
    if (record.minStageFont < 10) fail(scope, `drawer-open stage font ${record.minStageFont}`);
    for (const required of ['Ampere', 'Hopper', 'Blackwell', '128', '32', '3a24144defa6da03d4ab8a1dfcf513b18007d15f']) {
      if (!record.text.includes(required)) fail(scope, `deep missing ${required}`);
    }
    if (!record.text.includes(lang === 'zh' ? '不在本步深入展开' : 'Not expanded in this deep dive')) fail(scope, 'deep scope boundary missing');
    await page.press('Tab');
    const tabInside = await page.evaluate(`document.querySelector('#deep-panel').contains(document.activeElement)`);
    if (!tabInside) fail(scope, 'Tab escaped drawer');
    if ((lang === 'en' && width === 1440) || (lang === 'zh' && width === 390)) writeFileSync(`${OUT}s1-${scope}.png`, await page.screenshot());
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
  ];
  for (const config of configs) await stageEntry(config.lang, config.width, config.height, !!config.reduced);
  if (!SKIP_DEEP) for (const lang of ['en', 'zh']) for (const width of [1440, 360, 390, 430]) await deepEntry(lang, width, width === 1440 ? 900 : 844);
} finally {
  await browser.close();
}

const stageStateCount = stageEntries.reduce((sum, entry) => sum + entry.states.length, 0);
const report = {
  step: 1, totalSteps: 1,
  entryMatrixNote: 'Single-step draft and new part: direct ?step=1 entries only; no in-chapter previous entry or required prior-chapter question exists.',
  stageEntryCount: stageEntries.length, stageStateCount,
  reducedStates: stageEntries.filter((entry) => entry.reduced).reduce((sum, entry) => sum + entry.states.length, 0),
  deepEntryCount: deepEntries.length,
  census: { M: stageEntries.every((entry) => entry.reduced || entry.mechanismChanges === FINAL_PHASE + 1) ? 1 : 0, S: 0, F: 0, X: stageEntries.some((entry) => !entry.reduced && entry.mechanismChanges !== FINAL_PHASE + 1) ? 1 : 0 },
  minDesktopFont: Math.min(...stageEntries.filter((entry) => entry.width === 1440).flatMap((entry) => entry.states.map((state) => state.minFont))),
  minPhoneFont: Math.min(...stageEntries.filter((entry) => entry.width < 600).flatMap((entry) => entry.states.map((state) => state.minFont))),
  maxPhoneControlsBottom: Math.max(...stageEntries.filter((entry) => entry.width < 600).flatMap((entry) => entry.states.map((state) => state.controlsBottom))),
  stageEntries, deepEntries, failures,
};
writeFileSync(`${OUT}report-s1.json`, JSON.stringify(report, null, 2));
console.log(JSON.stringify({ stageEntries: stageEntries.length, stageStateCount, reducedStates: report.reducedStates, deepEntries: deepEntries.length, census: report.census, minDesktopFont: report.minDesktopFont, minPhoneFont: report.minPhoneFont, maxPhoneControlsBottom: report.maxPhoneControlsBottom, failures }, null, 2));
if (failures.length) process.exitCode = 1;
