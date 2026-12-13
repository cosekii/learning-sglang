import { mkdirSync, writeFileSync } from 'node:fs';
import { launch, sleep } from './lib/browser.mjs';

const BASE = process.env.BASE || 'http://localhost:4977/learning-sglang/ml-sys/ch/42-state-dict/';
const STEP = Number(process.env.STEP || 3);
if (![1, 2, 3].includes(STEP)) throw new Error('STEP must be 1, 2 or 3');
const OUT = new URL('../.bot/out/ml42-audit/', import.meta.url).pathname;
const FINAL_PHASE = STEP === 2 ? 6 : 5;
const TOTAL_STEPS = 3;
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
  const mechanism = [...fig.querySelectorAll('[data-state-entry], [data-layer-breakdown], [data-entry-total], [data-storage-question], [data-tie-name], [data-shared-parameter], [data-name-account], [data-payload-account], [data-next-check], [data-derived-account], [data-official-metadata], [data-count-comparison], [data-chapter-account]')].map((el) => ({
    kind: el.hasAttribute('data-state-entry') ? 'entry' : el.hasAttribute('data-layer-breakdown') ? 'layer' : el.hasAttribute('data-entry-total') ? 'total' : el.hasAttribute('data-storage-question') ? 'question' : el.hasAttribute('data-tie-name') ? 'tie-name' : el.hasAttribute('data-shared-parameter') ? 'shared' : el.hasAttribute('data-name-account') ? 'account' : el.hasAttribute('data-payload-account') ? 'payload' : el.hasAttribute('data-next-check') ? 'next' : el.hasAttribute('data-derived-account') ? 'derived' : el.hasAttribute('data-official-metadata') ? 'official' : el.hasAttribute('data-count-comparison') ? 'comparison' : 'chapter',
    id: el.getAttribute('data-state-entry') || el.getAttribute('data-layer-breakdown') || el.getAttribute('data-entry-total') || el.getAttribute('data-tie-name') || 'storage',
    state: el.getAttribute('data-state'), text: el.textContent.replace(/\s+/g, ' ').trim(),
  }));
  const vars = new Set();
  for (const el of svg.querySelectorAll('*')) for (const name of ['fill', 'stroke']) {
    const match = (el.getAttribute(name) || '').match(/var\\((--[^,)]+)\\)/);
    if (match) vars.add(match[1]);
  }
  const undefinedVars = [...vars].filter((name) => !getComputedStyle(svg).getPropertyValue(name).trim());
  const controls = document.querySelector('.controls')?.getBoundingClientRect();
  const counter = document.querySelector('.counter')?.getBoundingClientRect();
  const captionEl = document.querySelector('.caption');
  const tieArrowCount = fig.querySelectorAll('path[marker-end="url(#tie-arrow)"]').length;
  const sharedSwatchFill = fig.querySelector('[data-shared-swatch]')?.getAttribute('fill') || null;
  const officialSwatchFill = fig.querySelector('[data-official-swatch]')?.getAttribute('fill') || null;
  const bars = [...fig.querySelectorAll('rect[data-bar]')].map((el) => ({
    kind: el.getAttribute('data-bar'), x: el.x.baseVal.value, width: el.width.baseVal.value,
  }));
  return {
    phase: +fig.dataset.animationPhase,
    finalPhase: +fig.dataset.animationFinalPhase,
    counter: document.querySelector('.counter')?.textContent.replace(/\\s+/g, ' ').trim(),
    aria: svg.getAttribute('aria-label'),
    captionText: captionEl?.textContent.replace(/\\s+/g, ' ').trim(),
    captionOverflow: captionEl ? captionEl.scrollHeight - captionEl.clientHeight : null,
    visibleText: texts.map((r) => r.text).join(' | '),
    minFont: texts.length ? Math.min(...texts.map((r) => r.size)) : null,
    overflow, overlaps, footnoteCollisions, undefinedVars, mechanism, tieArrowCount, sharedSwatchFill, officialSwatchFill, bars,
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

async function stageEntry(lang, width, height, entry, reduced = false) {
  const scope = `${lang}-${width}-${entry}${reduced ? '-reduced' : ''}`;
  const page = await browser.tab({ width, height, mobile: width < 600, reducedMotion: reduced });
  const states = [];
  const signatures = new Set();
  try {
    const url = entry === 'bare' ? BASE : `${BASE}?step=${STEP}`;
    await page.goto(url);
    await page.evaluate(`localStorage.setItem('lang','${lang}'); localStorage.setItem('deep','0')`);
    await page.goto(entry === 'previous' ? `${BASE}?step=${STEP - 1}` : url);
    if (entry === 'previous') {
      await waitFor(page, `document.querySelector('figure.viz')?.dataset.animationStep === '${STEP - 2}'`);
      await sleep(800);
      await page.press('ArrowRight');
    }
    await waitFor(page, `document.querySelector('figure.viz')?.dataset.animationStep === '${STEP - 1}'`);
    const seen = new Set();
    const started = Date.now();
    while (Date.now() - started < 16000) {
      let state = await page.evaluate(stateExpression);
      if (!state) throw new Error('missing figure');
      if (!seen.has(state.phase)) {
        await sleep(400);
        state = await page.evaluate(stateExpression);
        seen.add(state.phase);
        states.push(state);
        signatures.add(state.mechanism.map((m) => `${m.kind}:${m.id}:${m.state}:${m.text}`).join('|'));
        if (state.counter !== `0${STEP} / 0${TOTAL_STEPS}`) fail(scope, `counter ${state.counter}`);
        if (state.aria !== state.captionText) fail(scope, `ARIA/caption mismatch phase ${state.phase}`);
        for (const item of state.overflow) fail(scope, `phase ${state.phase} overflow ${JSON.stringify(item)}`);
        for (const item of state.overlaps) fail(scope, `phase ${state.phase} overlap ${JSON.stringify(item)}`);
        for (const item of state.footnoteCollisions) fail(scope, `phase ${state.phase} footnote collision ${JSON.stringify(item)}`);
        for (const name of state.undefinedVars) fail(scope, `undefined colour ${name}`);
        if (state.documentOverflow > 1 || state.captionOverflow > 1) fail(scope, `page=${state.documentOverflow} caption=${state.captionOverflow}`);
        if (state.minFont < 10) fail(scope, `phase ${state.phase} font ${state.minFont}`);
        if (width < 600 && (state.controlsBottom > height + 1 || state.counterBottom > height + 1)) {
          fail(scope, `controls below viewport controls=${state.controlsBottom} counter=${state.counterBottom} height=${height}`);
        }
        if (STEP === 1) {
          const counted = state.mechanism.filter((m) => m.kind === 'entry' && m.state === 'counted');
          const expectedCounted = reduced ? 4 : Math.min(state.phase + 1, 4);
          if (counted.length !== expectedCounted) fail(scope, `phase ${state.phase} counted=${counted.length}, expected ${expectedCounted}`);
          const layer = state.mechanism.find((m) => m.kind === 'layer');
          const expectedLayer = reduced || state.phase >= 1 ? 'derived' : 'waiting';
          if (layer?.state !== expectedLayer) fail(scope, `phase ${state.phase} layer=${layer?.state}, expected ${expectedLayer}`);
          const total = state.mechanism.find((m) => m.kind === 'total');
          const expectedTotal = reduced || state.phase >= 4 ? 'summed' : 'waiting';
          if (total?.state !== expectedTotal) fail(scope, `phase ${state.phase} total=${total?.state}, expected ${expectedTotal}`);
          const questions = state.mechanism.filter((m) => m.kind === 'question');
          const expectedQuestions = reduced || state.phase >= 5 ? 1 : 0;
          if (questions.length !== expectedQuestions) fail(scope, `phase ${state.phase} storage question count=${questions.length}, expected ${expectedQuestions}`);
          if (state.phase === 0 && !reduced) {
            if (counted.some((m) => m.id !== 'embedding')) fail(scope, 'negative control: later entry appeared in phase 0');
            if (state.visibleText.includes('2,858.12890625 MiB')) fail(scope, 'negative control: total appeared before all entries');
          }
          if (state.phase === state.finalPhase) {
            for (const required of ['model.embed_tokens.weight', 'model.layers.0–15', 'model.norm.weight', 'lm_head.weight', '60,821,504', '973,144,064', '147', '1,498,482,688', '2,996,965,376', '2,858.12890625 MiB', '238.18', '501', '1,856.125', '0.00390625', 'MiB']) {
              if (!state.visibleText.includes(required)) fail(scope, `final missing ${required}`);
            }
            if (state.visibleText.includes('2,357.12890625')) fail(scope, 'final jumped to the next step distinct-storage account');
          }
        } else if (STEP === 2) {
          const names = state.mechanism.filter((m) => m.kind === 'tie-name' && m.state === 'listed').map((m) => m.id).sort();
          if (names.join(',') !== 'embedding,lm-head') fail(scope, `phase ${state.phase} tied names ${names}`);
          const shared = state.mechanism.find((m) => m.kind === 'shared');
          const expectedShared = ['waiting', 'configured', 'assigned', 'linked', 'linked', 'linked', 'linked'][state.phase];
          if (shared?.state !== expectedShared) fail(scope, `phase ${state.phase} shared=${shared?.state}, expected ${expectedShared}`);
          const account = state.mechanism.find((m) => m.kind === 'account');
          const expectedAccount = state.phase >= 4 ? 'compared' : 'waiting';
          if (account?.state !== expectedAccount) fail(scope, `phase ${state.phase} account=${account?.state}, expected ${expectedAccount}`);
          const payload = state.mechanism.find((m) => m.kind === 'payload');
          const expectedPayload = state.phase >= 5 ? 'derived' : 'waiting';
          if (payload?.state !== expectedPayload) fail(scope, `phase ${state.phase} payload=${payload?.state}, expected ${expectedPayload}`);
          const next = state.mechanism.filter((m) => m.kind === 'next');
          if (next.length !== (state.phase === 6 ? 1 : 0)) fail(scope, `phase ${state.phase} next-check count=${next.length}`);
          const expectedArrows = width >= 600 && state.phase >= 3 ? 2 : 0;
          if (state.tieArrowCount !== expectedArrows) fail(scope, `phase ${state.phase} tie arrows=${state.tieArrowCount}, expected ${expectedArrows}`);
          const expectedSwatch = state.phase >= 2 ? 'var(--gen)' : 'var(--line)';
          if (width >= 600 && state.sharedSwatchFill !== expectedSwatch) fail(scope, `phase ${state.phase} shared swatch=${state.sharedSwatchFill}, expected ${expectedSwatch}`);
          if (width < 600 && state.phase >= 3 && !state.visibleText.includes(lang === 'zh' ? '2 个名字 → 1 份参数' : '2 names → 1 Parameter')) {
            fail(scope, `phase ${state.phase} phone link text missing`);
          }
          const expectedBars = state.phase >= 5 ? 2 : 0;
          if (state.bars.length !== expectedBars) fail(scope, `phase ${state.phase} bars=${state.bars.length}, expected ${expectedBars}`);
          if (state.bars.length === 2) {
            const full = state.bars.find((bar) => bar.kind === 'name-sum');
            const distinct = state.bars.find((bar) => bar.kind === 'distinct');
            const fullWidth = width >= 600 ? 320 : 90;
            const expectedWidth = fullWidth * 2357.12890625 / 2858.12890625;
            if (!full || !distinct || full.x !== distinct.x) fail(scope, 'bar origins or identities differ');
            if (full && distinct && (Math.abs(full.width - fullWidth) > 0.001 || Math.abs(distinct.width - expectedWidth) > 0.001)) {
              fail(scope, `bar scale full=${full.width} distinct=${distinct.width}, expected ${fullWidth} and ${expectedWidth}`);
            }
          }
          if (state.phase === 0) {
            if (state.visibleText.includes('2,357.12890625')) fail(scope, 'negative control: deduplicated payload appeared before tying');
            if (shared?.state !== 'waiting') fail(scope, 'negative control: storage identity resolved before config');
          }
          if (state.phase === state.finalPhase) {
            for (const required of ['model.embed_tokens', 'lm_head.weight', '1,002 MiB', 'tie_word_embeddings', 'true', '262,668,288', '501 MiB', '147', '1,498,482,688', '1,235,814,400', '2,471,628,800', '1,048,576', '2,357.12890625 MiB', '2,858.12890625', lang === 'zh' ? '官方 BF16' : 'official BF16']) {
              if (!state.visibleText.includes(required)) fail(scope, `final missing ${required}`);
            }
            if (state.visibleText.includes('official BF16 parameter count = 1,235,814,400')) fail(scope, 'negative control: official count asserted before Step 3');
            if (state.visibleText.includes('measured VRAM =')) fail(scope, 'negative control: payload presented as measured VRAM');
            if (state.visibleText.includes('named_parameters') || state.visibleText.includes('remove_duplicate')) fail(scope, 'negative control: extra enumeration API remained in simplified step');
          }
        } else {
          const derived = state.mechanism.filter((m) => m.kind === 'derived' && m.state === 'carried');
          if (derived.length !== 1 || !derived[0].text.includes('1,498,482,688') || !derived[0].text.includes('262,668,288') || !derived[0].text.includes('1,235,814,400')) {
            fail(scope, `phase ${state.phase} derived account missing or incomplete`);
          }
          const official = state.mechanism.find((m) => m.kind === 'official');
          const expectedOfficial = ['waiting', 'revision', 'bf16', 'total', 'total', 'total'][state.phase];
          if (official?.state !== expectedOfficial) fail(scope, `phase ${state.phase} official=${official?.state}, expected ${expectedOfficial}`);
          if (state.phase < 2 && official?.text.includes('1,235,814,400')) {
            fail(scope, 'negative control: official BF16 value appeared before the metadata phase');
          }
          if (state.phase < 3 && (official?.text.includes('all values') || official?.text.includes('全部值'))) fail(scope, 'negative control: all-values total appeared early');
          const comparison = state.mechanism.find((m) => m.kind === 'comparison');
          const expectedComparison = state.phase >= 4 ? 'matched' : 'waiting';
          if (comparison?.state !== expectedComparison) fail(scope, `phase ${state.phase} comparison=${comparison?.state}, expected ${expectedComparison}`);
          if (state.phase < 4 && comparison?.text.includes('=0')) fail(scope, 'negative control: zero difference appeared before comparison');
          const chapter = state.mechanism.filter((m) => m.kind === 'chapter' && m.state === 'closed');
          if (chapter.length !== (state.phase === 5 ? 1 : 0)) fail(scope, `phase ${state.phase} chapter account count=${chapter.length}`);
          const expectedOfficialSwatch = state.phase >= 2 ? 'var(--gen)' : 'var(--line)';
          if (width >= 600 && state.officialSwatchFill !== expectedOfficialSwatch) fail(scope, `phase ${state.phase} official swatch=${state.officialSwatchFill}`);
          if (state.phase === state.finalPhase) {
            for (const required of ['1,498,482,688', '262,668,288', '1,235,814,400', '2,357.12890625', lang === 'zh' ? '保存版本' : 'saved version', lang === 'zh' ? '官方 BF16' : 'official BF16', '501 MiB']) {
              if (!state.visibleText.includes(required)) fail(scope, `final missing ${required}`);
            }
            if (width >= 600) {
              for (const required of ['meta-llama/Llama-3.2-1B-Instruct', lang === 'zh' ? 'BF16 值数' : 'BF16 value count', lang === 'zh' ? '只比较总计值数' : 'exact value-count match', lang === 'zh' ? '全部值' : 'all values']) {
                if (!state.visibleText.includes(required)) fail(scope, `desktop final missing ${required}`);
              }
            } else {
              for (const required of ['BF16 =', lang === 'zh' ? '全部值' : 'all values', lang === 'zh' ? '只比值数' : 'counts only']) {
                if (!state.visibleText.includes(required)) fail(scope, `phone final missing ${required}`);
              }
            }
            if (chapter.length !== 1 || !chapter[0].text.includes('1,498,482,688') || !chapter[0].text.includes('262,668,288') || !chapter[0].text.includes('1,235,814,400')) {
              fail(scope, 'final chapter account lost its causal chain');
            }
            if (state.visibleText.includes('measured VRAM =')) fail(scope, 'negative control: metadata presented as measured VRAM');
          }
        }
        if (state.phase === state.finalPhase || (state.phase === 2 && ((lang === 'en' && width === 1440) || (lang === 'zh' && width === 390)))) {
          writeFileSync(`${OUT}s${STEP}-${scope}-${state.phase === state.finalPhase ? 'final' : 'mid'}.png`, await page.screenshot());
        }
      }
      if (seen.has(FINAL_PHASE) || (reduced && seen.size)) break;
      await sleep(80);
    }
    if (!reduced && seen.size !== FINAL_PHASE + 1) fail(scope, `expected ${FINAL_PHASE + 1} phases, got ${[...seen]}`);
    if (reduced && (!seen.has(FINAL_PHASE) || states.length !== 1)) fail(scope, 'reduced motion did not land directly on final phase');
    const reducedRecord = STEP === 1 ? '2,858.12890625 MiB' : STEP === 2 ? '2,357.12890625 MiB' : '1,235,814,400';
    if (signatures.size < (reduced ? 1 : FINAL_PHASE + 1) || (reduced && !states[0].visibleText.includes(reducedRecord))) {
      fail(scope, 'mechanism evidence did not change or reduced final lost records');
    }
    stageEntries.push({ scope, lang, width, height, entry, reduced, mechanismChanges: signatures.size, states });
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
    if (record.counter !== `0${STEP} / 0${TOTAL_STEPS}` || !record.heading?.includes(lang === 'zh' ? `第 ${STEP} 步` : `Step ${STEP}`)) fail(scope, `wrong drawer step: ${record.counter} ${record.heading}`);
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
  const configs = STEP === 1 ? [
    { lang: 'en', width: 1440, height: 900, entry: 'direct' },
    { lang: 'en', width: 1440, height: 900, entry: 'bare' },
    { lang: 'zh', width: 1440, height: 900, entry: 'direct' },
    { lang: 'zh', width: 1440, height: 900, entry: 'bare' },
    { lang: 'zh', width: 360, height: 844, entry: 'direct' },
    { lang: 'zh', width: 390, height: 844, entry: 'direct' },
    { lang: 'zh', width: 430, height: 844, entry: 'direct' },
    { lang: 'en', width: 360, height: 844, entry: 'direct' },
    { lang: 'en', width: 390, height: 844, entry: 'direct' },
    { lang: 'en', width: 430, height: 844, entry: 'direct' },
    { lang: 'en', width: 1440, height: 900, entry: 'direct', reduced: true },
    { lang: 'zh', width: 390, height: 844, entry: 'direct', reduced: true },
  ] : [
    { lang: 'en', width: 1440, height: 900, entry: 'direct' },
    { lang: 'en', width: 1440, height: 900, entry: 'previous' },
    { lang: 'zh', width: 1440, height: 900, entry: 'direct' },
    { lang: 'zh', width: 1440, height: 900, entry: 'previous' },
    { lang: 'zh', width: 360, height: 844, entry: 'direct' },
    { lang: 'zh', width: 390, height: 844, entry: 'direct' },
    { lang: 'zh', width: 390, height: 844, entry: 'previous' },
    { lang: 'zh', width: 430, height: 844, entry: 'direct' },
    { lang: 'en', width: 360, height: 844, entry: 'direct' },
    { lang: 'en', width: 390, height: 844, entry: 'direct' },
    { lang: 'en', width: 430, height: 844, entry: 'direct' },
    { lang: 'en', width: 1440, height: 900, entry: 'direct', reduced: true },
    { lang: 'zh', width: 390, height: 844, entry: 'direct', reduced: true },
  ];
  for (const config of configs) await stageEntry(config.lang, config.width, config.height, config.entry, !!config.reduced);
  for (const lang of ['en', 'zh']) for (const width of [1440, 360, 390, 430]) await deepEntry(lang, width, width === 1440 ? 900 : 844);
} finally {
  await browser.close();
}

const stageStateCount = stageEntries.reduce((sum, entry) => sum + entry.states.length, 0);
const report = {
  step: STEP,
  entryMatrixNote: STEP === 1 ? 'Bare and ?step=1 URLs are covered. No previous in-chapter step exists.' : `Direct ?step=${STEP} and previous-step ArrowRight entries are covered for English desktop, Chinese desktop and Chinese 390px.`,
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
