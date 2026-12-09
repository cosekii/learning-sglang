import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { launch, sleep } from './lib/browser.mjs';

const BASE = process.env.BASE || 'http://localhost:4321/learning-sglang/ml-sys/ch/25-over-sampling-rollout/';
const OUT_DIR = fileURLToPath(new URL('../.bot/out/ml25-audit/', import.meta.url));
mkdirSync(OUT_DIR, { recursive: true });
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
    const style = getComputedStyle(svg);
    return style.display !== 'none' && style.visibility !== 'hidden' && +style.opacity >= 0.05;
  };
  const sr = svg.getBoundingClientRect();
  const texts = [...svg.querySelectorAll('text')].filter(shown).map((el) => {
    const r = el.getBoundingClientRect();
    const ctm = el.getScreenCTM();
    return {
      text: el.textContent.trim(), left: r.left, right: r.right, top: r.top, bottom: r.bottom,
      chrome: el.classList.contains('loops'),
      size: parseFloat(getComputedStyle(el).fontSize) * (ctm ? Math.hypot(ctm.b, ctm.d) : 1),
    };
  });
  const overflow = texts.filter((r) => !r.chrome && (r.left < sr.left - 1 || r.right > sr.right + 1 || r.top < sr.top - 1 || r.bottom > sr.bottom + 1));
  const overlaps = [];
  for (let i = 0; i < texts.length; i++) for (let j = i + 1; j < texts.length; j++) {
    const a = texts[i], b = texts[j];
    const x = Math.min(a.right, b.right) - Math.max(a.left, b.left);
    const y = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
    if (x > 1 && y > 1) overlaps.push([a.text, b.text, x, y]);
  }
  const vars = new Set();
  for (const el of svg.querySelectorAll('*')) for (const name of ['fill', 'stroke']) {
    const match = (el.getAttribute(name) || '').match(/var\\((--[^,)]+)/);
    if (match) vars.add(match[1]);
  }
  const controls = document.querySelector('.controls')?.getBoundingClientRect();
  const captionEl = document.querySelector('.caption');
  const captionRect = captionEl?.getBoundingClientRect();
  const purposeRect = svg.querySelector('[data-purpose-flow]').getBoundingClientRect();
  return {
    step: +fig.dataset.animationStep + 1,
    phase: +fig.dataset.animationPhase,
    finalPhase: +fig.dataset.animationFinalPhase,
    counter: document.querySelector('.counter')?.textContent.replace(/\\s+/g, ' ').trim(),
    aria: svg.getAttribute('aria-label'),
    captionText: captionEl?.textContent.replace(/\\s+/g, ' ').trim(),
    captionOverflow: captionEl ? captionEl.scrollHeight - captionEl.clientHeight : null,
    visibleText: texts.map((r) => r.text).join(' | '),
    minFont: texts.length ? Math.min(...texts.map((r) => r.size)) : null,
    overflow, overlaps,
    undefinedVars: [...vars].filter((name) => !getComputedStyle(svg).getPropertyValue(name).trim()),
    bars: [...svg.querySelectorAll('[data-request-bar]')].map((el) => ({ id: el.getAttribute('data-request-bar'), width: +el.getAttribute('width') })),
    purposeVisible: shown(svg.querySelector('[data-purpose-flow]')),
    documentOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    controlsTop: controls?.top,
    controlsBottom: controls?.bottom,
    captionTop: captionRect?.top,
    purposeTop: purposeRect.top,
    purposeBottom: purposeRect.bottom,
    purposeInViewport: shown(svg.querySelector('[data-purpose-flow]')) && purposeRect.top >= 0 && purposeRect.bottom <= innerHeight,
    svgHeight: sr.height,
    documentHeight: document.documentElement.scrollHeight,
    viewportHeight: innerHeight,
  };
})()`;
new Function(stateExpression);

async function stageEntry(lang, width, height, entry) {
  const scope = `s1-${lang}-${width}-${entry}`;
  const page = await browser.tab({ width, height, mobile: width < 600 });
  const states = [];
  try {
    const url = entry === 'direct' ? `${BASE}?step=1` : BASE;
    await page.goto(url);
    await page.evaluate(`localStorage.setItem('lang','${lang}'); localStorage.setItem('deep','0')`);
    await page.goto(url);
    await waitFor(page, `document.querySelector('figure.viz')?.dataset.animationStep === '0'`);
    const seen = new Set();
    const started = Date.now();
    while (Date.now() - started < 12000) {
      let state = await page.evaluate(stateExpression);
      if (!seen.has(state.phase)) {
        await sleep(180);
        state = await page.evaluate(stateExpression);
        seen.add(state.phase);
        states.push(state);
        if (state.counter !== '01 / 08') fail(scope, `counter ${state.counter}`);
        if (state.aria !== state.captionText) fail(scope, `ARIA/caption mismatch phase ${state.phase}`);
        if (!state.visibleText.includes('over-sampling') && !state.visibleText.includes('超额采样')) fail(scope, 'over-sampling definition missing');
        if (!state.visibleText.includes('rollout =')) fail(scope, 'rollout definition missing');
        if (!state.visibleText.includes('request =')) fail(scope, 'request definition missing');
        for (const item of state.overflow) fail(scope, `phase ${state.phase} SVG overflow ${JSON.stringify(item)}`);
        for (const item of state.overlaps) fail(scope, `phase ${state.phase} text overlap ${JSON.stringify(item)}`);
        for (const name of state.undefinedVars) fail(scope, `undefined colour ${name}`);
        if (state.documentOverflow > 1 || state.captionOverflow > 1) fail(scope, `page=${state.documentOverflow} caption=${state.captionOverflow}`);
        if (state.minFont < 10) fail(scope, `phase ${state.phase} font ${state.minFont}`);
        if (state.phase === 0 && (state.purposeVisible || state.bars.some((bar) => bar.width !== 0))) fail(scope, 'purpose or completion revealed too early');
        if (seen.size === 1 || state.phase === state.finalPhase) writeFileSync(`${OUT_DIR}${scope}-p${state.phase}.png`, await page.screenshot());
      }
      if (state.phase === state.finalPhase) break;
      await sleep(90);
    }
    const first = states[0], last = states.at(-1);
    if (!first || !last || last.phase !== 3 || seen.size !== 4) fail(scope, `phase coverage ${seen.size}/4`);
    if (first && last && (!last.purposeVisible || !last.purposeInViewport || last.bars.some((bar) => bar.width <= 0))) fail(scope, 'mechanism did not reach its completed state');
    if (last) {
      for (const value of ['PROMPT BATCH', 'ROLLOUT', 'REWARD', 'TRAINER', '4.1', '9 s']) {
        if (!last.visibleText.includes(value)) fail(scope, `missing purpose or time value ${value}`);
      }
      const chain = ['PROMPT BATCH', 'ROLLOUT', 'REWARD', 'TRAINER'].map((value) => last.visibleText.indexOf(value));
      if (chain.some((index, i) => index < 0 || (i > 0 && index <= chain[i - 1]))) fail(scope, 'consumer chain order missing');
      if (!last.visibleText.includes('Ch. 6 Steps 1–4') && !last.visibleText.includes('第 6 章第 1–4 步')) fail(scope, 'Ch. 6 reference missing');
      if (!last.visibleText.includes('only this rule waits for E and F') && !last.visibleText.includes('只有这种规则要等 E、F')) fail(scope, 'wait-for-all scope missing');
    }
    stageEntries.push({ scope, lang, width, height, entry, states });
  } catch (error) {
    fail(scope, error.stack || error.message);
  } finally {
    await page.close();
  }
}

async function deepEntry(lang, width, height) {
  const scope = `deep-s1-${lang}-${width}`;
  const page = await browser.tab({ width, height, mobile: width < 600 });
  try {
    await page.goto(`${BASE}?step=1`);
    await page.evaluate(`localStorage.setItem('lang','${lang}'); localStorage.setItem('deep','0')`);
    await page.goto(`${BASE}?step=1`);
    await waitFor(page, `document.querySelector('figure.viz')?.dataset.animationStep === '0'`);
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
      return {
        expanded: document.querySelector('button.deep')?.getAttribute('aria-expanded'),
        open: panel.open,
        focusInside: panel.contains(document.activeElement),
        bodyOverflow: body.scrollWidth - body.clientWidth,
        documentOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        formulaOverflow: [...body.querySelectorAll('.katex-display')].map((el) => el.scrollWidth - el.clientWidth),
        tableOverflow: [...body.querySelectorAll('table')].map((el) => { const r = el.getBoundingClientRect(); return Math.max(br.left - r.left, r.right - br.right, 0); }),
        rawMath: /\\$\\$|\\\\\\[|\\\\\\]/.test(body.textContent),
        katexErrors: body.querySelectorAll('.katex-error').length,
        minStageFont: Math.min(...figures),
        captionOverflow: document.querySelector('.caption').scrollHeight - document.querySelector('.caption').clientHeight,
        text: body.textContent.replace(/\\s+/g, ' ').trim(),
      };
    })()`);
    if (record.expanded !== 'true' || !record.open || !record.focusInside) fail(scope, 'drawer identity or focus failed');
    if (record.bodyOverflow > 1 || record.documentOverflow > 1 || record.captionOverflow > 1) fail(scope, `drawer overflow body=${record.bodyOverflow} page=${record.documentOverflow} caption=${record.captionOverflow}`);
    if (record.formulaOverflow.some((n) => n > 1) || record.tableOverflow.some((n) => n > 1)) fail(scope, 'formula or table overflow');
    if (record.rawMath || record.katexErrors) fail(scope, 'raw math or KaTeX error');
    if (record.minStageFont < 10) fail(scope, `drawer-open stage font ${record.minStageFont}`);
    for (const value of ['PROMPT BATCH → ROLLOUT → REWARD → TRAINER', '4.1']) if (!record.text.includes(value)) fail(scope, `deep missing ${value}`);
    if (!record.text.includes('Ch. 6 Steps 1–4') && !record.text.includes('第 6 章第 1–4 步')) fail(scope, 'deep Ch. 6 reference missing');
    if (!record.text.includes('does not say that reward or training starts') && !record.text.includes('不表示 reward 或 trainer')) fail(scope, 'consumer timing boundary missing');
    writeFileSync(`${OUT_DIR}${scope}.png`, await page.screenshot());
    await page.press('Escape');
    await waitFor(page, `!document.querySelector('#deep-panel')?.open && document.activeElement?.classList.contains('deep')`);
    deepEntries.push({ scope, lang, width, height, ...record });
  } catch (error) {
    fail(scope, error.stack || error.message);
  } finally {
    await page.close();
  }
}

try {
  for (const config of [
    { lang: 'en', width: 1440, height: 900 },
    { lang: 'zh', width: 1440, height: 900 },
    { lang: 'zh', width: 390, height: 844 },
  ]) for (const entry of ['direct', 'initial']) await stageEntry(config.lang, config.width, config.height, entry);
  for (const lang of ['en', 'zh']) for (const width of [1440, 360, 390, 430]) {
    await deepEntry(lang, width, width === 1440 ? 900 : 844);
  }
} finally {
  await browser.close();
}

const report = { stageEntries, deepEntries, failures };
writeFileSync(`${OUT_DIR}ml25-s1-audit.json`, JSON.stringify(report, null, 2));
console.log(JSON.stringify({ stageEntries: stageEntries.length, stageStates: stageEntries.reduce((n, e) => n + e.states.length, 0), deepEntries: deepEntries.length, failures }, null, 2));
if (failures.length) process.exitCode = 1;
