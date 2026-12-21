import { mkdirSync, writeFileSync } from 'node:fs';
import { launch, sleep } from './lib/browser.mjs';

const BASE = process.env.BASE || 'http://localhost:4325/learning-sglang/ml-sys/ch/37-off-policy-loss/';
const TAG = process.env.TAG || 'all';
const OUT = new URL('../.bot/out/ml37-step1-audit/', import.meta.url).pathname;
mkdirSync(OUT, { recursive: true });
const browser = await launch({ port: 0 });
const failures = [];
const stageEntries = [];
const deepEntries = [];
const fail = (scope, message) => failures.push(`${scope}: ${message}`);
const expectedIds = ['generate', 'reuse', 'reference', 'current', 'publish'];

async function waitFor(page, expression, timeout = 12000) {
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
    .map((r) => ({ text: r.text, left: r.left - sr.left, right: r.right - sr.right }));
  const overlaps = [];
  for (let i = 0; i < texts.length; i++) for (let j = i + 1; j < texts.length; j++) {
    const a = texts[i], b = texts[j];
    const x = Math.min(a.right, b.right) - Math.max(a.left, b.left);
    const y = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
    if (x > 1 && y > 1) overlaps.push([a.text, b.text, x, y]);
  }
  const events = [...fig.querySelectorAll('[data-timeline-event]')].map((el) => ({ id: el.dataset.timelineEvent, state: el.dataset.timelineState }));
  const controls = document.querySelector('.controls')?.getBoundingClientRect();
  const caption = document.querySelector('.caption');
  return {
    phase: +fig.dataset.animationPhase, finalPhase: +fig.dataset.animationFinalPhase,
    counter: document.querySelector('.counter')?.textContent.replace(/\\s+/g, ' ').trim(),
    aria: svg.getAttribute('aria-label'), captionText: caption?.textContent.replace(/\\s+/g, ' ').trim(),
    captionOverflow: caption ? caption.scrollHeight - caption.clientHeight : null,
    visibleText: texts.map((r) => r.text).join(' | '), events,
    legendStates: [...svg.querySelectorAll('[data-legend-state]')].map((el) => el.dataset.legendState),
    minFont: texts.length ? Math.min(...texts.map((r) => r.size)) : null,
    overflow, overlaps, documentOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    controlsBottom: controls?.bottom, captionTop: caption?.getBoundingClientRect().top,
    svgHeight: sr.height, viewportHeight: innerHeight,
  };
})()`;

function expectedState(phase, index) {
  if (index === 4) return phase === 4 ? 'current' : 'waiting';
  return phase > index ? 'done' : phase === index ? 'current' : 'waiting';
}

async function stageEntry(lang, width, height, entry) {
  const scope = `${lang}-${width}-${entry}`;
  const page = await browser.tab({ width, height, mobile: width < 600, reducedMotion: entry === 'reduced' });
  const states = [];
  try {
    const url = entry === 'initial' ? BASE : `${BASE}?step=1`;
    await page.goto(url);
    await page.evaluate(`localStorage.setItem('lang','${lang}'); localStorage.setItem('deep','0')`);
    await page.goto(url);
    await waitFor(page, `document.querySelector('figure.viz')?.dataset.animationStep === '0'`);
    await sleep(1000);
    const seen = new Set();
    const started = Date.now();
    while (Date.now() - started < 14000) {
      let state = await page.evaluate(stateExpression);
      if (!state) throw new Error('missing figure');
      if (!seen.has(state.phase)) {
        await sleep(350);
        state = await page.evaluate(stateExpression);
        seen.add(state.phase);
        states.push(state);
        if (state.counter !== '01 / 06') fail(scope, `counter ${state.counter}`);
        if (state.aria !== state.captionText) fail(scope, `ARIA/caption mismatch at phase ${state.phase}: ${JSON.stringify({ aria: state.aria, caption: state.captionText })}`);
        if (state.events.map((event) => event.id).join(',') !== expectedIds.join(',')) fail(scope, `wrong timeline IDs ${JSON.stringify(state.events)}`);
        for (const [index, id] of expectedIds.entries()) {
          const actual = state.events.find((event) => event.id === id)?.state;
          const expected = expectedState(state.phase, index);
          if (actual !== expected) fail(scope, `phase ${state.phase} ${id}: ${actual} != ${expected}`);
        }
        const expectedLegend = ['current', ...(state.phase > 0 ? ['done'] : []), ...(state.phase < 4 ? ['waiting'] : [])];
        if (state.legendStates.join(',') !== expectedLegend.join(',')) fail(scope, `phase ${state.phase} legend ${state.legendStates.join(',')} != ${expectedLegend.join(',')}`);
        for (const item of state.overflow) fail(scope, `phase ${state.phase} overflow ${JSON.stringify(item)}`);
        for (const item of state.overlaps) fail(scope, `phase ${state.phase} overlap ${JSON.stringify(item)}`);
        if (state.documentOverflow > 1 || state.captionOverflow > 1) fail(scope, `page=${state.documentOverflow} caption=${state.captionOverflow}`);
        if (state.minFont < 10) fail(scope, `phase ${state.phase} font ${state.minFont}`);
        if (width < 600 && state.controlsBottom > height + 1) fail(scope, `controls ${state.controlsBottom} > viewport ${height}`);
        if (width < 600 && state.captionTop >= state.controlsBottom) fail(scope, 'caption/control order');
        if (state.phase === state.finalPhase) {
          for (const text of ['update_weights', 'actor.set_version(3)', 'rollout.set_version(3)', 'v3']) {
            if (!state.visibleText.includes(text)) fail(scope, `missing final object ${text}`);
          }
          for (const text of width < 600 ? ['p_behave=0.25', 'p_prox=0.50', 'p_theta=0.75'] : ['p_behave = 0.25', 'p_prox = 0.50', 'p_theta = 0.75']) {
            if (!state.visibleText.includes(text)) fail(scope, `missing final probability ${text}`);
          }
          const boundary = lang === 'zh' ? '不同' : 'separate calls';
          if (!state.visibleText.includes(boundary)) fail(scope, `missing clock/broadcast boundary ${boundary}`);
          const handoff = lang === 'zh' ? ['第 36 章第 7 步', 't9', 'token x'] : ['Ch. 36 Step 7', 't9', 'token x'];
          for (const text of handoff) if (!state.visibleText.includes(text)) fail(scope, `missing t9 token identity ${text}`);
          const policyGloss = lang === 'zh' ? 'policy = 给 token 概率的那版权重' : 'policy = the weights that assign a token’s probability';
          if (!state.visibleText.includes(policyGloss)) fail(scope, 'missing on-stage policy gloss');
          if (width >= 600) {
            const mechanismTitle = lang === 'zh' ? '一个旧 token，三版权重' : 'One old token, three weight versions';
            if (!state.visibleText.includes(mechanismTitle)) fail(scope, 'missing mechanism title');
          }
          if (width < 600) {
            const generated = 't9 → token x';
            const next = lang === 'zh' ? 'v3 下轮 · 不给 x 打分' : 'v3 next · no score for x';
            if (!state.visibleText.includes(generated)) fail(scope, `missing phone generation/record ${generated}`);
            if (!state.visibleText.includes(next)) fail(scope, `missing phone v3 boundary ${next}`);
          }
        }
        if (entry === 'direct' && ((lang === 'en' && width === 1440) || (lang === 'zh' && width === 390))) {
          writeFileSync(`${OUT}${lang}-${width}-p${state.phase}.png`, await page.screenshot());
        }
      }
      if (state.phase === state.finalPhase) break;
      await sleep(80);
    }
    const expectedCount = entry === 'reduced' ? 1 : 5;
    if (seen.size !== expectedCount) fail(scope, `phase coverage ${seen.size}/${expectedCount}`);
    const first = states[0], last = states.at(-1);
    if (!last || last.phase !== 4) fail(scope, 'did not reach final phase');
    const signature = (state) => state.events.map((event) => `${event.id}:${event.state}`).join('|');
    if (entry !== 'reduced' && first && last && signature(first) === signature(last)) fail(scope, 'static mechanism');
    stageEntries.push({ scope, lang, width, entry, states });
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
    await waitFor(page, `document.querySelector('figure.viz')?.dataset.animationStep === '0'`);
    await sleep(1200);
    await page.press('D');
    await waitFor(page, `document.querySelector('#deep-panel')?.open === true`);
    const record = await page.evaluate(`(() => {
      const panel = document.querySelector('#deep-panel');
      const body = document.querySelector('.deep-body');
      return {
        expanded: document.querySelector('button.deep')?.getAttribute('aria-expanded'),
        open: panel.open, focusInside: panel.contains(document.activeElement),
        bodyOverflow: body.scrollWidth - body.clientWidth,
        documentOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        formulaOverflow: [...body.querySelectorAll('.katex-display')].map((el) => el.scrollWidth - el.clientWidth),
        tableOverflow: [...body.querySelectorAll('table')].map((el) => {
          const br = body.getBoundingClientRect(), r = el.getBoundingClientRect();
          return Math.max(br.left - r.left, r.right - br.right, 0);
        }),
        heading: body.querySelector('h2')?.textContent,
        text: body.textContent.replace(/\\s+/g, ' ').trim(),
      };
    })()`);
    if (record.expanded !== 'true' || !record.open || !record.focusInside) fail(scope, 'drawer did not open with focus');
    if (record.bodyOverflow > 1 || record.documentOverflow > 1) fail(scope, `overflow body=${record.bodyOverflow} document=${record.documentOverflow}`);
    if (record.formulaOverflow.some((n) => n > 1) || record.tableOverflow.some((n) => n > 1)) fail(scope, 'formula or table overflow');
    if (!record.heading?.includes('1')) fail(scope, `wrong heading ${record.heading}`);
    for (const text of ['update_weights', 'actor.set_version(3)', 'rollout.set_version(3)', '0.25', '0.50', '0.75']) {
      if (!record.text.includes(text)) fail(scope, `missing deep content ${text}`);
    }
    const boundary = lang === 'zh' ? '发布版本不等于广播权重' : 'Publishing a version is not the weight broadcast itself';
    if (!record.text.includes(boundary)) fail(scope, `missing deep clock/broadcast boundary ${boundary}`);
    const handoff = lang === 'zh' ? ['第 36 章第 7 步', 't9', 'token x'] : ['Ch. 36 Step 7', 't9', 'token x'];
    for (const text of handoff) if (!record.text.includes(text)) fail(scope, `missing deep t9 token identity ${text}`);
    await page.press('Escape');
    await waitFor(page, `document.querySelector('#deep-panel')?.open === false`);
    const focusReturned = await page.evaluate(`document.activeElement?.classList.contains('deep')`);
    if (!focusReturned) fail(scope, 'focus did not return');
    deepEntries.push({ scope, lang, width, ...record, focusReturned });
  } catch (error) {
    fail(scope, error.message);
  } finally {
    await page.close();
  }
}

const stageConfigs = TAG === 'ml252'
  ? [['en', 1440, 900], ['zh', 1440, 900], ['zh', 390, 844]]
  : [
    ['en', 1440, 900], ['zh', 1440, 900],
    ['en', 360, 780], ['zh', 360, 780],
    ['en', 390, 844], ['zh', 390, 844],
    ['en', 430, 932], ['zh', 430, 932],
  ];
for (const [lang, width, height] of stageConfigs) {
  await Promise.all([stageEntry(lang, width, height, 'direct'), stageEntry(lang, width, height, 'initial'), stageEntry(lang, width, height, 'reduced')]);
}
for (const lang of ['en', 'zh']) for (const [width, height] of [[1440, 900], [360, 780], [390, 844], [430, 932]]) {
  await deepEntry(lang, width, height);
}
browser.close();
const report = {
  stageEntryCount: stageEntries.length,
  stageStateCount: stageEntries.reduce((sum, entry) => sum + entry.states.length, 0),
  mechanismAnimationSteps: new Set(stageEntries.filter((entry) => entry.states.length > 1).map(() => 1)).size,
  deepEntryCount: deepEntries.length,
  failures,
  stageEntries,
  deepEntries: deepEntries.map(({ text, ...entry }) => entry),
};
writeFileSync(`${OUT}report-${TAG}.json`, JSON.stringify(report, null, 2));
console.log(JSON.stringify({ out: `${OUT}report-${TAG}.json`, stageEntryCount: report.stageEntryCount, stageStateCount: report.stageStateCount, mechanismAnimationSteps: report.mechanismAnimationSteps, deepEntryCount: report.deepEntryCount, failures }, null, 2));
if (failures.length) process.exitCode = 1;
