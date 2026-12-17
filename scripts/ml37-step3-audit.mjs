import { mkdirSync, writeFileSync } from 'node:fs';
import { launch, sleep } from './lib/browser.mjs';

const BASE = process.env.BASE || 'http://localhost:4325/learning-sglang/ml-sys/ch/37-off-policy-loss/';
const OUT = new URL('../.bot/out/ml37-step3-audit/', import.meta.url).pathname;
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
    .map((r) => ({ text: r.text, left: r.left - sr.left, right: r.right - sr.right }));
  const overlaps = [];
  for (let i = 0; i < texts.length; i++) for (let j = i + 1; j < texts.length; j++) {
    const a = texts[i], b = texts[j];
    const x = Math.min(a.right, b.right) - Math.max(a.left, b.left);
    const y = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
    if (x > 1 && y > 1) overlaps.push([a.text, b.text, x, y]);
  }
  const controls = document.querySelector('.controls')?.getBoundingClientRect();
  const caption = document.querySelector('.caption');
  return {
    phase: +fig.dataset.animationPhase, finalPhase: +fig.dataset.animationFinalPhase,
    counter: document.querySelector('.counter')?.textContent.replace(/\\s+/g, ' ').trim(),
    aria: svg.getAttribute('aria-label'), captionText: caption?.textContent.replace(/\\s+/g, ' ').trim(),
    captionOverflow: caption ? caption.scrollHeight - caption.clientHeight : null,
    visibleText: texts.map((r) => r.text).join(' | '),
    advantageParts: [...fig.querySelectorAll('[data-advantage-part]')].map((el) => ({ id: el.dataset.advantagePart, state: el.dataset.state })),
    ratioMarker: fig.querySelector('[data-ratio-marker]')?.getAttribute('data-ratio-marker') ?? null,
    cards: [...fig.querySelectorAll('[data-card]')].map((el) => el.dataset.card),
    cardPanelFills: [...fig.querySelectorAll('[data-card] rect')].map((el) => ({ fill: el.getAttribute('fill'), stroke: el.getAttribute('stroke') })),
    cardDividerCount: fig.querySelectorAll('[data-card] line').length,
    minFont: texts.length ? Math.min(...texts.map((r) => r.size)) : null,
    overflow, overlaps, documentOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    controlsBottom: controls?.bottom, captionTop: caption?.getBoundingClientRect().top,
    svgHeight: sr.height, viewportHeight: innerHeight,
  };
})()`;

async function stageEntry(lang, width, height, entry) {
  const scope = `${lang}-${width}-${entry}`;
  const page = await browser.tab({ width, height, mobile: width < 600, reducedMotion: entry === 'reduced' });
  const states = [];
  let previousText = null;
  try {
    const url = `${BASE}?step=${entry === 'previous' ? 2 : 3}`;
    await page.goto(url);
    await page.evaluate(`localStorage.setItem('lang','${lang}'); localStorage.setItem('deep','0')`);
    await page.goto(url);
    if (entry === 'previous') {
      await waitFor(page, `document.querySelector('figure.viz')?.dataset.animationStep === '1'`);
      await waitFor(page, `document.querySelector('figure.viz')?.dataset.animationPhase === document.querySelector('figure.viz')?.dataset.animationFinalPhase`);
      previousText = await page.evaluate(`[...document.querySelectorAll('figure.viz svg text')].map((el) => el.textContent.trim()).join(' | ')`);
      for (const text of ['w = 2.00', 'r = 1.50']) {
        if (!previousText.includes(text)) fail(scope, `missing Step 2 handoff ${text}`);
      }
      await page.press('ArrowRight');
    }
    await waitFor(page, `document.querySelector('figure.viz')?.dataset.animationStep === '2'`);
    await sleep(250);
    const seen = new Set();
    const started = Date.now();
    while (Date.now() - started < 17000) {
      let state = await page.evaluate(stateExpression);
      if (!state) throw new Error('missing figure');
      if (!seen.has(state.phase)) {
        await sleep(350);
        state = await page.evaluate(stateExpression);
        seen.add(state.phase);
        states.push(state);
        if (state.counter !== '03 / 06') fail(scope, `counter ${state.counter}`);
        if (state.aria !== state.captionText) fail(scope, `ARIA/caption mismatch at phase ${state.phase}`);
        const parts = Object.fromEntries(state.advantageParts.map((part) => [part.id, part.state]));
        if (parts.rewards !== 'shown') fail(scope, `phase ${state.phase} rewards ${parts.rewards}`);
        if (parts.expectation !== (state.phase >= 1 ? 'shown' : 'waiting')) fail(scope, `phase ${state.phase} expectation ${parts.expectation}`);
        if (parts.inheritance !== (state.phase >= 2 ? 'shown' : 'waiting')) fail(scope, `phase ${state.phase} inheritance ${parts.inheritance}`);
        const expectedMarker = state.phase < 3 ? null : state.phase === 3 ? '1.5' : '1.2';
        if (state.ratioMarker !== expectedMarker) fail(scope, `phase ${state.phase} ratio ${state.ratioMarker} != ${expectedMarker}`);
        const expectedCards = state.phase >= 6 ? ['positive-loss', 'negative-loss'] : state.phase >= 5 ? ['positive-loss'] : [];
        if (state.cards.join(',') !== expectedCards.join(',')) fail(scope, `phase ${state.phase} cards ${state.cards.join(',')}`);
        if (state.phase === 3 || state.phase === 4) {
          for (const text of ['raw r = 1.50', lang === 'zh' ? '只有 clip(r)' : 'only clip(r)']) {
            if (!state.visibleText.includes(text)) fail(scope, `phase ${state.phase} missing raw/clip boundary ${text}`);
          }
        }
        for (const item of state.overflow) fail(scope, `phase ${state.phase} overflow ${JSON.stringify(item)}`);
        for (const item of state.overlaps) fail(scope, `phase ${state.phase} overlap ${JSON.stringify(item)}`);
        if (state.documentOverflow > 1 || state.captionOverflow > 1) fail(scope, `page=${state.documentOverflow} caption=${state.captionOverflow}`);
        if (state.minFont < 10) fail(scope, `phase ${state.phase} font ${state.minFont}`);
        if (width < 600 && state.controlsBottom > height + 1) fail(scope, `controls ${state.controlsBottom} > viewport ${height}`);
        if (width < 600 && state.captionTop >= state.controlsBottom) fail(scope, 'caption/control order');
        if (state.phase === state.finalPhase) {
          if (width < 600 && (state.cardPanelFills.length !== 1 || state.cardPanelFills[0].fill !== 'var(--panel)' || state.cardPanelFills[0].stroke !== 'var(--line)')) {
            fail(scope, `phone examples lack a neutral shared panel ${JSON.stringify(state.cardPanelFills)}`);
          }
          if (width < 600 && state.cardDividerCount !== 0) fail(scope, `phone example divider count ${state.cardDividerCount}`);
          for (const text of ['[1, 0]', '0.50', '+0.50', '−0.50', 'a = reward', 'Ch. 6 Step 5', 'Ch. 19 Step 1', width < 600 ? (lang === 'zh' ? '手算' : 'a=+2') : (lang === 'zh' ? '手算例' : 'HAND EXAMPLE'), lang === 'zh' ? '最小化 loss' : 'minimize loss']) {
            if (!state.visibleText.includes(text)) fail(scope, `missing final object ${text}`);
          }
          if (width >= 600 && lang === 'en') {
            for (const text of ['each response token inherits', 'a = ±2 for hand arithmetic']) {
              if (!state.visibleText.includes(text)) fail(scope, `missing final inheritance ${text}`);
            }
          }
          if (width < 600 && lang === 'en') {
            for (const text of ['response tokens inherit', 'cards: a = ±2']) {
              if (!state.visibleText.includes(text)) fail(scope, `missing final inheritance ${text}`);
            }
          }
          for (const text of ['raw r = 1.50', '−min(a r, a clip(r))', lang === 'zh' ? '不再推高 p_theta' : 'no further p_theta push']) {
            if (!state.visibleText.includes(text)) fail(scope, `missing final selected-branch consequence ${text}`);
          }
          for (const text of ['A = +2', 'A = −2', 'A=+2', 'A=−2', '−min(A r, A clip(r))']) {
            if (state.visibleText.includes(text)) fail(scope, `stale advantage/token notation ${text}`);
          }
        }
        if (entry === 'direct' && ((lang === 'en' && width === 1440) || (lang === 'zh' && width === 390))) {
          writeFileSync(`${OUT}${lang}-${width}-p${state.phase}.png`, await page.screenshot());
        }
      }
      if (state.phase === state.finalPhase) break;
      await sleep(80);
    }
    const expectedCount = entry === 'reduced' ? 1 : 7;
    if (seen.size !== expectedCount) fail(scope, `phase coverage ${seen.size}/${expectedCount}`);
    const first = states[0], last = states.at(-1);
    if (!last || last.phase !== 6) fail(scope, 'did not reach final phase');
    const signature = (state) => `${state.advantageParts.map((part) => `${part.id}:${part.state}`).join('|')} / ${state.ratioMarker} / ${state.cards.join(',')}`;
    if (entry !== 'reduced' && first && last && signature(first) === signature(last)) fail(scope, 'static mechanism');
    stageEntries.push({ scope, lang, width, entry, previousText, states });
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
    await page.goto(`${BASE}?step=3`);
    await page.evaluate(`localStorage.setItem('lang','${lang}'); localStorage.setItem('deep','0')`);
    await page.goto(`${BASE}?step=3`);
    await waitFor(page, `document.querySelector('figure.viz')?.dataset.animationStep === '2'`);
    await sleep(1000);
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
    if (!record.heading?.includes('3')) fail(scope, `wrong heading ${record.heading}`);
    for (const text of ['[1,0]', '0.50', '+0.50', '−0.50', 'a>0', lang === 'zh' ? '第 6 章第 5 步' : 'Ch. 6 Step 5', lang === 'zh' ? '第 19 章第 1 步' : 'Ch. 19 Step 1', '+2', '−2', lang === 'zh' ? '原目标' : 'original objective']) {
      if (!record.text.includes(text)) fail(scope, `missing deep content ${text}`);
    }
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

for (const [lang, width, height] of [
  ['en', 1440, 900], ['zh', 1440, 900],
  ['en', 360, 780], ['zh', 360, 780],
  ['en', 390, 844], ['zh', 390, 844],
  ['en', 430, 932], ['zh', 430, 932],
]) {
  await Promise.all([stageEntry(lang, width, height, 'direct'), stageEntry(lang, width, height, 'previous'), stageEntry(lang, width, height, 'reduced')]);
}
for (const lang of ['en', 'zh']) for (const [width, height] of [[1440, 900], [360, 780], [390, 844], [430, 932]]) {
  await deepEntry(lang, width, height);
}
browser.close();
const report = {
  stageEntryCount: stageEntries.length,
  stageStateCount: stageEntries.reduce((sum, entry) => sum + entry.states.length, 0),
  mechanismAnimationSteps: new Set(stageEntries.filter((entry) => entry.states.length > 1).map(() => 3)).size,
  deepEntryCount: deepEntries.length,
  failures,
  stageEntries,
  deepEntries: deepEntries.map(({ text, ...entry }) => entry),
};
writeFileSync(`${OUT}report.json`, JSON.stringify(report, null, 2));
console.log(JSON.stringify({ out: `${OUT}report.json`, stageEntryCount: report.stageEntryCount, stageStateCount: report.stageStateCount, mechanismAnimationSteps: report.mechanismAnimationSteps, deepEntryCount: report.deepEntryCount, failures }, null, 2));
if (failures.length) process.exitCode = 1;
