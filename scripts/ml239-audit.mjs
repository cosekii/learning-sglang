import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { launch, sleep } from './lib/browser.mjs';

const BASE = process.env.BASE || 'http://localhost:4324/learning-sglang/ml-sys/ch/26-constraint-decoding/';
const OUT = process.env.OUT || fileURLToPath(new URL('../.bot/out/ml239-audit/', import.meta.url));
mkdirSync(OUT, { recursive: true });
const browser = await launch({ port: 0 });
const failures = [];
const stageEntries = [];
const deepEntries = [];
const fail = (scope, message) => failures.push(`${scope}: ${message}`);
const urlFor = (step) => `${BASE}?step=${step}`;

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
      const s = getComputedStyle(node);
      if (s.display === 'none' || s.visibility === 'hidden' || +s.opacity < 0.05) return false;
    }
    const s = getComputedStyle(svg);
    return s.display !== 'none' && s.visibility !== 'hidden' && +s.opacity >= 0.05;
  };
  const sr = svg.getBoundingClientRect();
  const texts = [...svg.querySelectorAll('text')].filter((el) => shown(el) && !el.classList.contains('loops')).map((el) => {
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
  const records = [...fig.querySelectorAll('[data-parser-record]')].map((el) => ({
    id: el.getAttribute('data-parser-record'),
    prefix: el.getAttribute('data-prefix'),
    u: Number(el.getAttribute('data-u')),
    decision: el.getAttribute('data-next-decision'),
    last: el.getAttribute('data-last-char'),
    history: el.getAttribute('data-history'),
    text: el.textContent.replace(/\\s+/g, ' ').trim(),
    bottom: el.getBoundingClientRect().bottom,
  }));
  const vars = new Set();
  for (const el of svg.querySelectorAll('*')) for (const name of ['fill', 'stroke']) {
    const match = (el.getAttribute(name) || '').match(/var\\((--[^,)]+)/);
    if (match) vars.add(match[1]);
  }
  const undefinedVars = [...vars].filter((name) => !getComputedStyle(svg).getPropertyValue(name).trim());
  const captionEl = document.querySelector('.caption');
  const controls = document.querySelector('.controls')?.getBoundingClientRect();
  return {
    step: +fig.dataset.animationStep + 1,
    phase: +fig.dataset.animationPhase,
    finalPhase: +fig.dataset.animationFinalPhase,
    counter: document.querySelector('.counter')?.textContent.replace(/\\s+/g, ' ').trim(),
    aria: svg.getAttribute('aria-label'),
    captionText: captionEl?.textContent.replace(/\\s+/g, ' ').trim(),
    captionTop: captionEl?.getBoundingClientRect().top,
    captionOverflow: captionEl ? captionEl.scrollHeight - captionEl.clientHeight : null,
    visibleText: texts.map((r) => r.text).join(' | '),
    minFont: texts.length ? Math.min(...texts.map((r) => r.size)) : null,
    smallFonts: texts.filter((r) => r.size < 10).map((r) => ({ text: r.text, size: r.size })),
    overflow, overlaps, undefinedVars, records,
    legacyCards: fig.querySelectorAll('[data-parent-state]').length,
    documentOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    controlsBottom: controls?.bottom,
    svgHeight: sr.height,
    documentHeight: document.documentElement.scrollHeight,
    viewportHeight: innerHeight,
  };
})()`;
new Function(stateExpression);

const events = [
  { phase: 1, record: 'A', char: '(' },
  { phase: 2, record: 'A', char: '(' },
  { phase: 3, record: 'A', char: ')' },
  { phase: 4, record: 'A', char: ')' },
  { phase: 5, record: 'B', char: '(' },
  { phase: 6, record: 'B', char: ')' },
];
function expectedRecord(id, phase) {
  let prefix = '', u = 0, last = 'start';
  const history = ['empty'];
  for (const event of events.filter((item) => item.record === id && item.phase <= phase)) {
    prefix += event.char;
    u += event.char === '(' ? 1 : -1;
    last = `+ ${event.char}`;
    history.push(prefix);
  }
  return { id, prefix: prefix || 'empty', u, decision: u > 0 ? 'accept' : 'reject', last, history: history.join(' → ') };
}
const finalA = expectedRecord('A', 6), finalB = expectedRecord('B', 6);
if (finalA.prefix !== '(())' || finalA.u !== 0 || finalB.prefix !== '()' || finalB.u !== 0) {
  throw new Error('Parser audit arithmetic drifted');
}

function checkState(scope, state, width, height) {
  if (state.counter !== '06 / 08') fail(scope, `counter ${state.counter}, expected 06 / 08`);
  if (state.aria !== state.captionText) fail(scope, `ARIA/caption mismatch in phase ${state.phase}`);
  if (state.finalPhase !== 6) fail(scope, `final phase ${state.finalPhase}, expected 6`);
  for (const item of state.overflow) fail(scope, `phase ${state.phase} SVG overflow ${JSON.stringify(item)}`);
  for (const item of state.overlaps) fail(scope, `phase ${state.phase} text overlap ${JSON.stringify(item)}`);
  for (const name of state.undefinedVars) fail(scope, `undefined colour ${name}`);
  if (state.documentOverflow > 1 || state.captionOverflow > 1) fail(scope, `page=${state.documentOverflow} caption=${state.captionOverflow}`);
  if (state.minFont < 10) fail(scope, `phase ${state.phase} font ${JSON.stringify(state.smallFonts)}`);
  if (width < 600 && (state.controlsBottom > height + 1 || state.captionTop > height + 1)) {
    fail(scope, `phone reading order geometry ${JSON.stringify({ captionTop: state.captionTop, controlsBottom: state.controlsBottom, svgHeight: state.svgHeight, documentHeight: state.documentHeight })}`);
  }
  if (width < 600 && state.records.some((record) => record.bottom > height + 1)) fail(scope, 'parser record below first screen');
  if (state.legacyCards) fail(scope, `${state.legacyCards} prewritten parent-state cards remain`);
  if (scope.includes('-zh-')) {
    if (/empty|last:|start|\+ [()]/.test(state.visibleText)) fail(scope, `unlocalized parser text: ${state.visibleText}`);
    if (!state.visibleText.includes('空')) fail(scope, 'localized empty label missing');
    for (const id of ['A', 'B']) {
      const expected = expectedRecord(id, state.phase);
      const actual = state.records.find((record) => record.id === id);
      if (!actual) continue;
      const last = expected.last === 'start' ? '开始' : `收下 ${expected.last.slice(2)}`;
      const expectedLabel = width < 600 ? last : `最近字符: ${last}`;
      if (!actual.text.includes(expectedLabel)) fail(scope, `phase ${state.phase} record ${id} missing ${expectedLabel}`);
      if (state.phase === 6) {
        const pathParts = id === 'A' ? ['空 → ( → ((', '→ (() → (())'] : ['空 → (', '→ ()'];
        for (const part of pathParts) if (!actual.text.includes(part)) fail(scope, `record ${id} localized path missing ${part}`);
      }
    }
  } else {
    if (/空|开始|收下|最近字符/.test(state.visibleText)) fail(scope, `Chinese parser text leaked into English: ${state.visibleText}`);
    for (const id of ['A', 'B']) {
      const expected = expectedRecord(id, state.phase);
      const actual = state.records.find((record) => record.id === id);
      if (!actual) continue;
      const expectedLabel = width < 600 ? expected.last : `last: ${expected.last}`;
      if (!actual.text.includes(expectedLabel)) fail(scope, `phase ${state.phase} record ${id} English label changed; missing ${expectedLabel}`);
      if (state.phase === 6) {
        const pathParts = id === 'A' ? ['empty → ( → ((', '→ (() → (())'] : ['empty → (', '→ ()'];
        for (const part of pathParts) if (!actual.text.includes(part)) fail(scope, `record ${id} English path changed; missing ${part}`);
      }
    }
  }
  for (const id of ['A', 'B']) {
    const expected = expectedRecord(id, state.phase);
    const actual = state.records.find((record) => record.id === id);
    if (!actual) {
      fail(scope, `phase ${state.phase}: record ${id} missing`);
      continue;
    }
    for (const key of ['prefix', 'u', 'decision', 'last', 'history']) {
      if (actual[key] !== expected[key]) fail(scope, `phase ${state.phase} record ${id} ${key}=${actual[key]}, expected ${expected[key]}`);
    }
  }
  if (state.phase < 4 && state.records.some((record) => record.prefix === '(())')) fail(scope, 'negative control: nested final prefix appeared early');
  if (state.phase < 6 && state.records.some((record) => record.prefix === '()')) fail(scope, 'negative control: independent final prefix appeared early');
  if (state.phase === 6 && !/Next:|下一步/.test(state.visibleText)) fail(scope, 'next-step handoff missing');
}

function checkTransitions(scope, states) {
  for (let i = 1; i < states.length; i++) {
    const before = states[i - 1], after = states[i];
    if (after.phase !== before.phase + 1) continue;
    const changed = ['A', 'B'].filter((id) => JSON.stringify(before.records.find((record) => record.id === id)) !== JSON.stringify(after.records.find((record) => record.id === id)));
    const expected = events.find((event) => event.phase === after.phase)?.record;
    if (JSON.stringify(changed) !== JSON.stringify([expected])) fail(scope, `phase ${before.phase}→${after.phase}: changed records ${changed}, expected only ${expected}`);
  }
}

async function stageEntry(lang, width, height, entry, reduced = false) {
  const scope = `s6-${lang}-${width}-${entry}${reduced ? '-reduced' : ''}`;
  const page = await browser.tab({ width, height, mobile: width < 600, reducedMotion: reduced });
  const states = [];
  try {
    const direct = entry === 'direct';
    const startStep = direct ? 6 : 5;
    const url = urlFor(startStep);
    await page.goto(url);
    await page.evaluate(`localStorage.setItem('lang','${lang}'); localStorage.setItem('deep','0')`);
    await page.goto(url);
    await waitFor(page, `document.querySelector('figure.viz')?.dataset.animationStep === '${startStep - 1}'`);
    if (!direct) {
      await sleep(250);
      await page.press('ArrowRight');
    }
    await waitFor(page, `document.querySelector('figure.viz')?.dataset.animationStep === '5'`);
    const seen = new Set();
    const started = Date.now();
    while (Date.now() - started < 20000) {
      let state = await page.evaluate(stateExpression);
      if (!state) throw new Error('missing figure');
      if (state.step !== 6) throw new Error(`wrong step ${state.step}`);
      if (!seen.has(state.phase)) {
        await sleep(450);
        state = await page.evaluate(stateExpression);
        seen.add(state.phase);
        states.push(state);
        checkState(scope, state, width, height);
        if ((lang === 'zh' && width === 390 && entry === 'direct' && !reduced) || (lang === 'en' && width === 1440 && entry === 'direct' && !reduced && [0, 2, 6].includes(state.phase))) {
          writeFileSync(`${OUT}s6-${lang}-${width}-p${state.phase}.png`, await page.screenshot());
        }
        if (state.phase === state.finalPhase) break;
      }
    }
    const expectedPhases = reduced ? [6] : [0, 1, 2, 3, 4, 5, 6];
    if (JSON.stringify([...seen]) !== JSON.stringify(expectedPhases)) fail(scope, `phases ${JSON.stringify([...seen])}, expected ${expectedPhases}`);
    if (!reduced) checkTransitions(scope, states);
    stageEntries.push({ scope, lang, width, entry, reduced, states });
  } catch (error) {
    fail(scope, error.stack || String(error));
  } finally {
    await page.close();
  }
}

async function deepEntry(lang, width) {
  const scope = `s6-${lang}-${width}-deep`;
  const height = width < 600 ? 844 : 900;
  const page = await browser.tab({ width, height, mobile: width < 600, reducedMotion: true });
  try {
    await page.goto(urlFor(6));
    await page.evaluate(`localStorage.setItem('lang','${lang}'); localStorage.setItem('deep','0')`);
    await page.goto(urlFor(6));
    await waitFor(page, `document.querySelector('figure.viz')?.dataset.animationStep === '5'`);
    await page.evaluate(`document.querySelector('button.deep')?.click()`);
    await waitFor(page, `document.querySelector('button.deep')?.getAttribute('aria-expanded') === 'true'`);
    const state = await page.evaluate(`(() => {
      const body = document.querySelector('.deep-body');
      const panel = document.querySelector('#deep-panel');
      const bodyRect = body.getBoundingClientRect();
      const outside = [...body.querySelectorAll('.katex-display, table')].map((el) => {
        const r = el.getBoundingClientRect();
        return { kind: el.tagName, left: r.left - bodyRect.left, right: r.right - bodyRect.right };
      }).filter((r) => r.left < -1 || r.right > 1);
      return {
        expanded: document.querySelector('button.deep')?.getAttribute('aria-expanded'),
        panelOpen: !!panel,
        focusInside: panel?.contains(document.activeElement),
        bodyOverflow: body.scrollWidth - body.clientWidth,
        documentOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        outside,
        text: body.innerText.replace(/\\s+/g, ' ').trim(),
      };
    })()`);
    if (!state.expanded || !state.panelOpen || !state.focusInside) fail(scope, `drawer state ${JSON.stringify(state)}`);
    if (state.bodyOverflow > 1 || state.documentOverflow > 1 || state.outside.length) fail(scope, `drawer overflow ${JSON.stringify(state)}`);
    for (const text of lang === 'zh' ? ['每次只收一个字符', '(())', '独立记录', '最近字符'] : ['one character', '(())', 'independent record']) {
      if (!state.text.includes(text)) fail(scope, `deep parser fact missing ${text}`);
    }
    if (lang === 'zh') for (const row of [
      'A，第 0 相 开始 空 0 拒绝',
      'A，第 1 相 收下 ( ( 1 接受',
      'A，第 2 相 收下 ( (( 2 接受',
      'A，第 3 相 收下 ) (() 1 接受',
      'A，第 4 相 收下 ) (()) 0 拒绝',
      'B，第 0–4 相 开始 空 0 拒绝',
      'B，第 5 相 收下 ( ( 1 接受',
      'B，第 6 相 收下 ) () 0 拒绝',
    ]) if (!state.text.includes(row)) fail(scope, `deep localized row mismatch: ${row}`);
    deepEntries.push({ scope, lang, width, ...state });
  } catch (error) {
    fail(scope, error.stack || String(error));
  } finally {
    await page.close();
  }
}

for (const [lang, width, entry, reduced] of [
  ['en', 1440, 'direct', false], ['en', 1440, 'previous', false],
  ['zh', 1440, 'direct', false], ['zh', 1440, 'previous', false],
  ['zh', 360, 'direct', false], ['zh', 360, 'previous', false],
  ['zh', 390, 'direct', false], ['zh', 390, 'previous', false],
  ['zh', 430, 'direct', false], ['zh', 430, 'previous', false],
  ['en', 360, 'direct', false], ['en', 390, 'direct', false],
  ['en', 430, 'direct', false], ['en', 430, 'previous', false],
  ['en', 1440, 'direct', true], ['zh', 390, 'direct', true],
]) await stageEntry(lang, width, width < 600 ? 844 : 900, entry, reduced);
for (const lang of ['en', 'zh']) for (const width of [1440, 360, 390, 430]) await deepEntry(lang, width);

await browser.close();
const report = { stageEntries, deepEntries, failures };
writeFileSync(`${OUT}report.json`, JSON.stringify(report, null, 2));
console.log(JSON.stringify({ stageEntries: stageEntries.length, stageStates: stageEntries.reduce((n, entry) => n + entry.states.length, 0), deepStates: deepEntries.length, failures }, null, 2));
if (failures.length) process.exit(1);
