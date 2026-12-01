// Omni-25: verify StreamQueue terminal outcomes across phases, languages and entries.
import { writeFileSync, mkdirSync } from 'node:fs';
import { launch, sleep } from '../../scripts/lib/browser.mjs';

const base = (process.env.BASE || 'http://localhost:4355/learning-sglang').replace(/\/$/, '');
const chapter = `${base}/omni/ch/04-readiness-contracts/`;
const outDir = process.env.OUT || '.bot/out/omni25-step5-matrix';
mkdirSync(outDir, { recursive: true });

const STATE = `(() => {
  const root = document.querySelector('[data-animation-step]');
  const svg = document.querySelector('.canvas svg');
  const sr = svg.getBoundingClientRect();
  const visible = (el) => {
    const r = el.getBoundingClientRect();
    if (!r.width || !r.height || getComputedStyle(el).visibility === 'hidden') return false;
    for (let n = el; n && n !== svg; n = n.parentElement) {
      if (Number(getComputedStyle(n).opacity) <= 0.05 || getComputedStyle(n).display === 'none') return false;
    }
    return true;
  };
  const texts = [...svg.querySelectorAll('text')].filter((el) => el.textContent.trim() && visible(el));
  const boxes = texts.map((el) => {
    const r = el.getBoundingClientRect();
    return { text: el.textContent.trim(), x0: r.x, y0: r.y, x1: r.right, y1: r.bottom,
      font: parseFloat(getComputedStyle(el).fontSize) * sr.width / svg.viewBox.baseVal.width };
  });
  const overlaps = [];
  for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) {
    const a = boxes[i], b = boxes[j];
    if (Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0) > 2 && Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0) > 2) {
      overlaps.push(a.text + ' <> ' + b.text);
    }
  }
  const rects = [...svg.querySelectorAll('rect')].filter(visible).map((el) => {
    const cs = getComputedStyle(el);
    return [el.getAttribute('x'), el.getAttribute('y'), el.getAttribute('width'), cs.fill, cs.stroke, cs.strokeDasharray].join(':');
  });
  return {
    step: root.getAttribute('data-animation-step'), phase: root.getAttribute('data-animation-phase'),
    final: root.getAttribute('data-animation-final-phase'), counter: document.querySelector('.counter')?.textContent.replace(/\\s+/g, ' ').trim(),
    text: texts.map((el) => el.textContent.trim()).join('|'), signature: texts.map((el) => el.textContent.trim()).concat(rects).join('|'),
    closePaint: [...svg.querySelectorAll('[data-terminal-swatch="close"], [data-terminal-panel="close"], [data-terminal-signal="close"]')].map((el) => ({ kind: el.hasAttribute('data-terminal-swatch') ? 'swatch' : el.hasAttribute('data-terminal-panel') ? 'panel' : 'signal', attribute: el.getAttribute('stroke'), computed: getComputedStyle(el).stroke })),
    late: svg.querySelector('[data-terminal-late]')?.textContent || '',
    minFont: Math.min(...boxes.map((b) => b.font)),
    outOfSvg: boxes.filter((b) => b.x0 < sr.x - 1 || b.x1 > sr.right + 1 || b.y0 < sr.y - 1 || b.y1 > sr.bottom + 1),
    overlaps, pageOverflow: document.documentElement.scrollWidth - innerWidth,
  };
})()`;

async function waitFor(page, expression, timeout = 24000) {
  const start = Date.now();
  while (Date.now() - start < timeout) {
    if (await page.evaluate(expression)) return true;
    await sleep(60);
  }
  return false;
}
const waitPhase = (page, phase) => waitFor(page, `document.querySelector('[data-animation-step]')?.getAttribute('data-animation-phase') === '${phase}'`);
const setLang = async (page, lang) => {
  const error = await page.evaluate(`(() => { try { localStorage.setItem('lang', '${lang}'); document.documentElement.dataset.lang = '${lang}'; window.dispatchEvent(new CustomEvent('langchange', { detail: '${lang}' })); return null; } catch (e) { return e.stack; } })()`);
  if (error) throw new Error(error);
};

async function openEntry(page, entry, lang) {
  if (entry === 'direct') {
    await page.goto(`${chapter}?step=5`);
  } else {
    await page.goto(`${chapter}?step=4`);
    await setLang(page, lang);
    await waitFor(page, `document.querySelector('[data-animation-step]')?.getAttribute('data-animation-step') === '3'`);
    await sleep(750);
    await page.press('ArrowRight');
  }
  await setLang(page, lang);
  return waitFor(page, `document.querySelector('[data-animation-step]')?.getAttribute('data-animation-step') === '4' && document.querySelector('.counter')?.textContent.replace(/\\s+/g, ' ').trim() === '05 / 05'`);
}

function checkState(result, state, phase) {
  const failures = [];
  if (!result.entered || state.counter !== '05 / 05' || state.step !== '4' || state.final !== '4' || state.phase !== String(phase)) failures.push('identity');
  if (state.text.includes('StreamSignal(is_done=true)') !== (phase >= 1)) failures.push('done signal timing');
  if (state.text.includes('StreamSignal(error=E)') !== (phase >= 2)) failures.push('error signal timing');
  if (state.text.includes('queues[A] removed') !== (phase >= 3)) failures.push('close timing');
  if (state.late.includes('chunk 1') !== (phase >= 4)) failures.push('late chunk timing');
  if (state.closePaint.length !== 3 || state.closePaint.some((paint) => (paint.kind === 'swatch' || phase >= 3) && (paint.attribute !== 'var(--fg)' || paint.computed === 'none'))) failures.push(`close paint: ${JSON.stringify(state.closePaint)}`);
  if (phase >= 1 && !state.text.includes('get(A) → None')) failures.push('done did not return None');
  if (phase >= 2 && !state.text.includes('get(A) raises E')) failures.push('error was not raised');
  if (state.outOfSvg.length) failures.push(`outOfSvg: ${JSON.stringify(state.outOfSvg)}`);
  if (state.overlaps.length) failures.push(`overlaps: ${JSON.stringify(state.overlaps)}`);
  if (state.pageOverflow) failures.push(`pageOverflow: ${state.pageOverflow}`);
  if (state.minFont < 10) failures.push(`minFont: ${state.minFont}`);
  return failures;
}

const browser = await launch({ port: 0 });
const results = [];
const directFinals = new Map();
try {
  for (const combo of [
    { name: 'en-desktop', lang: 'en', vp: {} },
    { name: 'zh-desktop', lang: 'zh', vp: {} },
    { name: 'zh-390', lang: 'zh', vp: { width: 390, height: 844, mobile: true } },
  ]) {
    for (const entry of ['direct', 'previous']) {
      const page = await browser.tab(combo.vp);
      const result = { kind: 'stage', step: 5, combo: combo.name, entry, states: [], failures: [] };
      result.entered = await openEntry(page, entry, combo.lang);
      for (const phase of entry === 'direct' ? [0, 1, 2, 3, 4] : [0, 4]) {
        if (!await waitPhase(page, phase)) result.failures.push(`phase ${phase} timeout`);
        await sleep(450);
        const state = await page.evaluate(STATE);
        const record = { phase, ...state, failures: checkState(result, state, phase) };
        result.failures.push(...record.failures);
        result.states.push(record);
        writeFileSync(`${outDir}/s5-${combo.name}-${entry}-p${phase}.png`, await page.screenshot());
      }
      if (entry === 'direct') {
        for (let i = 1; i < result.states.length; i++) {
          if (result.states[i].signature === result.states[i - 1].signature) result.failures.push(`static mechanism ${i - 1}→${i}`);
        }
        directFinals.set(combo.name, result.states.at(-1).signature);
      } else if (directFinals.get(combo.name) !== result.states.at(-1).signature) {
        result.failures.push('direct/previous final mismatch');
      }
      results.push(result);
      await page.close();
    }
  }

  for (const lang of ['en', 'zh']) {
    for (const width of [1440, 360, 390, 430]) {
      const page = await browser.tab(width === 1440 ? {} : { width, height: 844, mobile: true });
      const result = { kind: 'deep', step: 5, combo: `${lang}-${width}`, states: [], failures: [] };
      result.entered = await openEntry(page, 'direct', lang);
      await waitPhase(page, 4);
      await sleep(450);
      await page.evaluate(`if (!document.querySelector('#deep-panel').open) document.querySelector('.deep').click()`);
      if (!await waitFor(page, `document.querySelector('#deep-panel')?.open === true`)) result.failures.push('deep did not open');
      await sleep(250);
      const deep = await page.evaluate(`(() => {
        const panel = document.querySelector('#deep-panel'), body = document.querySelector('.deep-body');
        return { expanded: document.querySelector('.deep').getAttribute('aria-expanded'), open: panel.open,
          focusInside: panel.contains(document.activeElement), deepOverflow: body.scrollWidth - body.clientWidth,
          pageOverflow: document.documentElement.scrollWidth - innerWidth, katexErrors: body.querySelectorAll('.katex-error').length,
          hasQueueSemantics: body.textContent.includes('put_done()') && body.textContent.includes('put_error()') && body.textContent.includes('close()'),
          wide: [...body.querySelectorAll('*')].filter((el) => {
            const r = el.getBoundingClientRect(), b = body.getBoundingClientRect();
            return r.right > b.right + 1 || r.left < b.left - 1;
          }).slice(0, 8).map((el) => ({ tag: el.tagName, className: String(el.className), text: el.textContent.replace(/\\s+/g, ' ').trim().slice(0, 160) })),
          scrollWide: [...body.querySelectorAll('*')].filter((el) => el.scrollWidth > el.clientWidth + 1).slice(0, 12).map((el) => ({ tag: el.tagName, className: String(el.className), client: el.clientWidth, scroll: el.scrollWidth, text: el.textContent.replace(/\\s+/g, ' ').trim().slice(0, 160) })),
          children: [...body.children].map((el) => { const r = el.getBoundingClientRect(); return { tag: el.tagName, client: el.clientWidth, scroll: el.scrollWidth, left: r.left, right: r.right, text: el.textContent.replace(/\\s+/g, ' ').trim().slice(0, 120) }; }) };
      })()`);
      if (deep.expanded !== 'true' || !deep.open || !deep.focusInside || deep.deepOverflow || deep.pageOverflow || deep.katexErrors || !deep.hasQueueSemantics) result.failures.push(`deep: ${JSON.stringify(deep)}`);
      const stage = await page.evaluate(STATE);
      if (stage.minFont < 10 || stage.outOfSvg.length || stage.overlaps.length) result.failures.push(`drawer stage: minFont=${stage.minFont}, out=${JSON.stringify(stage.outOfSvg)}, overlaps=${JSON.stringify(stage.overlaps)}`);
      for (let i = 0; i < 6; i++) {
        await page.press('Tab');
        if (!await page.evaluate(`document.querySelector('#deep-panel').contains(document.activeElement)`)) result.failures.push(`Tab ${i + 1} escaped`);
      }
      writeFileSync(`${outDir}/s5-${lang}-${width}-deep.png`, await page.screenshot());
      await page.press('Escape');
      await sleep(150);
      const closed = await page.evaluate(`!document.querySelector('#deep-panel').open && document.activeElement === document.querySelector('.deep')`);
      if (!closed) result.failures.push('Escape/focus return');
      result.states.push({ ...deep, minFont: stage.minFont, closed });
      results.push(result);
      await page.close();
    }
  }
} finally {
  await browser.close();
}

const summary = {
  entries: results.length,
  stageEntries: results.filter((r) => r.kind === 'stage').length,
  stageStates: results.filter((r) => r.kind === 'stage').reduce((n, r) => n + r.states.length, 0),
  deepStates: results.filter((r) => r.kind === 'deep').length,
  minFont: Math.min(...results.filter((r) => r.kind === 'stage').flatMap((r) => r.states.map((s) => s.minFont))),
  failures: results.flatMap((r) => r.failures.map((f) => ({ kind: r.kind, step: r.step, combo: r.combo, entry: r.entry, failure: f }))),
};
writeFileSync(`${outDir}/report.json`, JSON.stringify({ summary, results }, null, 2));
console.log(JSON.stringify(summary, null, 2));
process.exit(summary.failures.length ? 1 : 0);
