import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { launch, sleep } from '../../scripts/lib/browser.mjs';

const BASE = process.env.BASE || 'http://localhost:4953/learning-sglang/ml-sys/ch/24-fixed-base-tokenization/';
const OUT = fileURLToPath(new URL('./ml138-audit/', import.meta.url));
mkdirSync(OUT, { recursive: true });
const browser = await launch({ port: 0 });
const failures = [];
const stageEntries = [];
const deepEntries = [];
const negativeControls = [];
const urlFor = (lang, step) => `${BASE}?step=${step}`;

const STATE = `(() => {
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
  const overflow = texts.filter((r) => r.left < sr.left - 1 || r.right > sr.right + 1)
    .map((r) => ({ text: r.text, left: r.left - sr.left, right: r.right - sr.right }));
  const overlaps = [];
  for (let i = 0; i < texts.length; i++) for (let j = i + 1; j < texts.length; j++) {
    const a = texts[i], b = texts[j];
    const x = Math.min(a.right, b.right) - Math.max(a.left, b.left);
    const y = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
    if (x > 1 && y > 1) overlaps.push([a.text, b.text, x, y]);
  }
  const mechanism = [...fig.querySelectorAll('[data-full-render], [data-mismatch-arithmetic], [data-mismatch-kind], [data-check-match], [data-check-warning], [data-training-record], [data-case-summary]')].map((el) => ({
    full: el.getAttribute('data-full-render'),
    arithmetic: el.hasAttribute('data-mismatch-arithmetic'),
    kind: el.hasAttribute('data-mismatch-kind'),
    match: el.hasAttribute('data-check-match'),
    warning: el.hasAttribute('data-check-warning'),
    training: el.getAttribute('data-training-record'),
    summary: el.getAttribute('data-case-summary'),
    state: el.getAttribute('data-training-state'),
    visible: shown(el),
    text: el.textContent.replace(/\\s+/g, ' ').trim(),
  }));
  const panel = fig.querySelector('[data-case-panel="mismatch"]')?.getBoundingClientRect();
  const mismatchText = [...fig.querySelectorAll('[data-full-render="mismatch"], [data-mismatch-arithmetic], [data-mismatch-kind]')].filter(shown).map((el) => {
    const r = el.getBoundingClientRect();
    return { text: el.textContent.trim(), outside: panel ? Math.max(panel.left - r.left, r.right - panel.right, panel.top - r.top, r.bottom - panel.bottom, 0) : null };
  });
  const recordContainment = [...fig.querySelectorAll('[data-training-record], [data-case-summary]')].filter(shown).map((el) => {
    const training = el.getAttribute('data-training-record');
    const panelEl = training ? fig.querySelector('[data-case-panel="' + training + '"]') : fig.querySelector('[data-summary-panel]');
    const pr = panelEl?.getBoundingClientRect();
    const r = el.getBoundingClientRect();
    return { text: el.textContent.trim(), outside: pr ? Math.max(pr.left - r.left, r.right - pr.right, pr.top - r.top, r.bottom - pr.bottom, 0) : null };
  });
  const caption = document.querySelector('.caption');
  const controls = document.querySelector('.controls')?.getBoundingClientRect();
  return {
    step: +fig.dataset.animationStep + 1,
    phase: +fig.dataset.animationPhase,
    finalPhase: +fig.dataset.animationFinalPhase,
    counter: document.querySelector('.counter')?.textContent.replace(/\\s+/g, ' ').trim(),
    aria: svg.getAttribute('aria-label'),
    captionText: caption?.textContent.replace(/\\s+/g, ' ').trim(),
    captionOverflow: caption ? caption.scrollHeight - caption.clientHeight : null,
    overflow, overlaps, mechanism, mismatchText, recordContainment,
    minFont: texts.length ? Math.min(...texts.map((r) => r.size)) : null,
    documentOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    controlsBottom: controls?.bottom,
    svgHeight: sr.height,
    documentHeight: document.documentElement.scrollHeight,
    viewportHeight: innerHeight,
    phone: innerWidth < 600,
  };
})()`;
new Function(STATE);

async function waitFor(page, expression, timeout = 15000) {
  const start = Date.now();
  while (Date.now() - start < timeout) {
    if (await page.evaluate(expression)) return;
    await sleep(80);
  }
  throw new Error(`Timed out: ${expression}`);
}

function stateProblems(scope, state, lang) {
  const problems = [];
  const visible = (field, value = true) => state.mechanism.some((m) => m[field] === value && m.visible);
  const text = (field, value = true) => state.mechanism.find((m) => m[field] === value)?.text || '';
  if (state.step !== 6 || state.counter !== '06 / 07') problems.push(`wrong identity ${state.step} ${state.counter}`);
  if (state.aria !== state.captionText) problems.push(`ARIA differs from caption ${JSON.stringify({ aria: state.aria, caption: state.captionText })}`);
  for (const item of state.overflow) problems.push(`SVG overflow ${JSON.stringify(item)}`);
  for (const item of state.overlaps) problems.push(`text overlap ${JSON.stringify(item)}`);
  for (const item of state.mismatchText) if (item.outside > 1) problems.push(`mismatch text outside panel ${item.text}: ${item.outside}`);
  for (const item of state.recordContainment) if (item.outside > 1) problems.push(`record text outside panel ${item.text}: ${item.outside}`);
  if (state.minFont < 10) problems.push(`font ${state.minFont}`);
  if (state.documentOverflow > 1 || state.captionOverflow > 1) problems.push(`page=${state.documentOverflow} caption=${state.captionOverflow}`);
  if (state.viewportHeight < 850 && state.controlsBottom > state.viewportHeight + 1) problems.push(`controls below viewport ${state.controlsBottom}`);
  if (state.phase === 0 && (visible('full', 'match') || visible('full', 'mismatch'))) problems.push('full render appeared before phase 1');
  if (state.phase >= 1 && state.phase <= 2 && !visible('full', 'match')) problems.push('matching full render missing');
  if (state.phase >= 3 && !state.phone && !visible('full', 'match')) problems.push('desktop matching render missing');
  if (state.phase < 3 && visible('full', 'mismatch')) problems.push('mismatch appeared too early');
  if (state.phase >= 1 && state.phase <= 2 && !text('full', 'match').includes('chat template')) problems.push('matching template path missing');
  if (state.phase >= 1 && state.phase <= 2 && !text('full', 'match').includes('10')) problems.push('matching count missing');
  if (state.phase === 2 && (!visible('match') || state.mechanism.find((m) => m.training === 'match')?.state !== 'continues')) problems.push('match did not pass and continue');
  if (state.phase >= 3) {
    if (!visible('full', 'mismatch') || !visible('arithmetic') || !visible('kind')) problems.push('mismatch mechanism incomplete');
    if (!text('full', 'mismatch').includes('inference') || !text('full', 'mismatch').includes('8')) problems.push('inference template or count missing');
    if (!/10\s*−\s*2\s*=\s*8/.test(text('arithmetic'))) problems.push(`bad arithmetic ${text('arithmetic')}`);
    if (!text('kind').includes('271') || !text('kind').includes('198 | 198')) problems.push('Step 2 concrete IDs missing');
    if (lang === 'en' && !text('kind').includes('Step 2 call seam')) problems.push('Step 2 contrast missing');
    if (lang === 'zh' && !text('kind').includes('第 2 步调用接缝')) problems.push('中文 Step 2 对照缺失');
  }
  if (state.phase < 4 && visible('warning')) problems.push('warning appeared before comparison');
  if (state.phase === 4) {
    if (!visible('warning') || state.mechanism.find((m) => m.training === 'mismatch')?.state !== 'continues') problems.push('warning did not preserve training');
    if (!state.mechanism.some((m) => m.training === 'mismatch' && m.text.includes('10'))) problems.push('joined ten-ID consumer missing');
    if (state.phone && !visible('summary', 'match')) problems.push('phone final matching summary missing');
  }
  return problems.map((problem) => `${scope}: ${problem}`);
}

async function stageEntry(lang, width, entry, reduced = false) {
  const height = width < 600 ? 844 : 900;
  const scope = `${lang}-${width}-${entry}${reduced ? '-reduced' : ''}`;
  const page = await browser.tab({ width, height, mobile: width < 600, reducedMotion: reduced });
  const states = [];
  try {
    const startStep = entry === 'previous' ? 5 : 6;
    const url = urlFor(lang, startStep);
    await page.goto(url);
    await page.evaluate(`localStorage.setItem('lang','${lang}'); localStorage.setItem('deep','0')`);
    await page.goto(url);
    await waitFor(page, `document.querySelector('figure.viz')?.dataset.animationStep === '${startStep - 1}'`);
    if (entry === 'previous') {
      await sleep(250);
      await page.press('ArrowRight');
    }
    await waitFor(page, `document.querySelector('figure.viz')?.dataset.animationStep === '5'`);
    const seen = new Set();
    const started = Date.now();
    while (Date.now() - started < 15000) {
      await sleep(120);
      let state = await page.evaluate(STATE);
      if (!state) throw new Error('missing figure');
      if (seen.has(state.phase)) {
        if (state.phase === state.finalPhase) break;
        continue;
      }
      await sleep(450);
      state = await page.evaluate(STATE);
      seen.add(state.phase);
      states.push(state);
      failures.push(...stateProblems(`${scope}-p${state.phase}`, state, lang));
      if ((scope === 'en-1440-direct' && [1, 3, 4].includes(state.phase)) || (scope === 'zh-390-direct' && state.phase === 4)) {
        writeFileSync(`${OUT}${scope}-p${state.phase}.png`, await page.screenshot());
      }
      if (state.phase === state.finalPhase) break;
    }
    if (seen.size !== (reduced ? 1 : 5) || states.at(-1)?.phase !== 4) failures.push(`${scope}: phase coverage ${[...seen]}`);
    if (!reduced && JSON.stringify(states[0]?.mechanism) === JSON.stringify(states.at(-1)?.mechanism)) failures.push(`${scope}: static mechanism`);
    stageEntries.push({ scope, phases: [...seen], states: states.length, minFont: Math.min(...states.map((s) => s.minFont)), maxControlsBottom: Math.max(...states.map((s) => s.controlsBottom || 0)) });
    if (scope === 'en-1440-direct') {
      const before = failures.length;
      await page.evaluate(`document.querySelector('[data-mismatch-arithmetic]').textContent = '9 − 2 = 7 · R0 R1 removed'`);
      const mutated = await page.evaluate(STATE);
      const detected = stateProblems(`${scope}-negative`, mutated, lang);
      negativeControls.push({ name: 'wrong arithmetic detected', passed: detected.some((p) => p.includes('bad arithmetic')) });
      if (!detected.some((p) => p.includes('bad arithmetic'))) failures.push(`${scope}: arithmetic negative control did not fail`);
      if (failures.length !== before) throw new Error('negative control leaked into main failures');
    }
  } catch (error) {
    failures.push(`${scope}: ${error.stack}`);
  } finally {
    await page.close();
  }
}

async function deepEntry(lang, width) {
  const height = width < 600 ? 844 : 900;
  const scope = `${lang}-${width}`;
  const page = await browser.tab({ width, height, mobile: width < 600 });
  try {
    const url = urlFor(lang, 6);
    await page.goto(url);
    await page.evaluate(`localStorage.setItem('lang','${lang}'); localStorage.setItem('deep','0')`);
    await page.goto(url);
    await waitFor(page, `document.querySelector('figure.viz')?.dataset.animationPhase === '4'`);
    await page.press('d');
    await waitFor(page, `document.querySelector('#deep-panel')?.open === true`);
    const result = await page.evaluate(`(() => {
      const body = document.querySelector('.deep-body');
      const panel = document.querySelector('#deep-panel');
      const br = body.getBoundingClientRect();
      const wide = [...body.querySelectorAll('.katex-display .katex, table')].map((el) => {
        const r = el.getBoundingClientRect();
        return { kind: el.tagName + '.' + el.className, overflow: Math.max(br.left - r.left, r.right - br.right, 0) };
      }).filter((r) => r.overflow > 1);
      return {
        expanded: document.querySelector('button.deep')?.getAttribute('aria-expanded'),
        focusInside: panel.contains(document.activeElement),
        text: body.textContent.replace(/\\s+/g, ' ').trim(),
        bodyOverflow: body.scrollWidth - body.clientWidth,
        documentOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        wide,
      };
    })()`);
    if (result.expanded !== 'true' || !result.focusInside) failures.push(`${scope}: drawer did not open with focus`);
    if (result.bodyOverflow > 1 || result.documentOverflow > 1 || result.wide.length) failures.push(`${scope}: deep overflow ${JSON.stringify(result)}`);
    if (!result.text.includes('10') || !result.text.includes('8')) failures.push(`${scope}: deep counts missing`);
    if (lang === 'en' && (!result.text.includes('inference template') || !result.text.includes('Step 2') || !result.text.includes('local encode-call boundary'))) failures.push(`${scope}: deep mismatch distinction missing`);
    if (lang === 'zh' && (!result.text.includes('inference 模板') || !result.text.includes('第 2 步的 encode 调用边界'))) failures.push(`${scope}: 中文 deep 对照缺失`);
    if (scope === 'en-1440' || scope === 'zh-390') writeFileSync(`${OUT}deep-${scope}.png`, await page.screenshot());
    await page.press('Escape');
    await waitFor(page, `document.querySelector('#deep-panel')?.open === false`);
    await sleep(200);
    const returned = await page.evaluate(`document.activeElement === document.querySelector('button.deep')`);
    if (!returned) failures.push(`${scope}: focus did not return to launcher`);
    deepEntries.push({ scope, bodyOverflow: result.bodyOverflow, documentOverflow: result.documentOverflow, wide: result.wide, focusReturned: returned });
  } catch (error) {
    failures.push(`${scope}: ${error.stack}`);
  } finally {
    await page.close();
  }
}

const entries = [
  ['en', 1440, 'direct'], ['en', 1440, 'previous'],
  ['zh', 1440, 'direct'], ['zh', 1440, 'previous'],
  ...[360, 390, 430].flatMap((width) => [['zh', width, 'direct'], ['zh', width, 'previous']]),
  ...[360, 390, 430].flatMap((width) => [['en', width, 'direct'], ['en', width, 'previous']]),
  ['en', 1440, 'direct', true], ['en', 390, 'direct', true], ['zh', 390, 'direct', true],
];
for (const [lang, width, entry, reduced] of entries) {
  const scope = `${lang}-${width}-${entry}${reduced ? '-reduced' : ''}`;
  if (!process.env.SCOPE || process.env.SCOPE === scope) await stageEntry(lang, width, entry, reduced);
}
if (!process.env.SCOPE) for (const lang of ['en', 'zh']) for (const width of [1440, 360, 390, 430]) await deepEntry(lang, width);
const report = { stageEntries, deepEntries, negativeControls, failures, census: { M: failures.length ? null : 1, S: 0, F: 0, X: 0 } };
writeFileSync(`${OUT}report.json`, JSON.stringify(report, null, 2));
browser.close();
console.log(JSON.stringify({ stageEntries: stageEntries.length, stageStates: stageEntries.reduce((n, e) => n + e.states, 0), deepEntries: deepEntries.length, negativeControls, failures }, null, 2));
if (failures.length) process.exit(1);
