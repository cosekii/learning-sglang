import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { launch, sleep } from '../../scripts/lib/browser.mjs';

const base = process.env.BASE || 'http://localhost:4887/learning-sglang';
const out = process.env.OUT || '.bot/out/ml191-audit';
const chapterUrl = `${base}/ml-sys/ch/33-block-diffusion/`;
const finalPhase = 11;
const combos = [
  { name: 'en-desktop', lang: 'en', tab: {} },
  { name: 'zh-desktop', lang: 'zh', tab: {} },
  { name: 'en-360', lang: 'en', tab: { width: 360, height: 844, mobile: true } },
  { name: 'en-390', lang: 'en', tab: { width: 390, height: 844, mobile: true } },
  { name: 'en-430', lang: 'en', tab: { width: 430, height: 844, mobile: true } },
  { name: 'zh-360', lang: 'zh', tab: { width: 360, height: 844, mobile: true } },
  { name: 'zh-390', lang: 'zh', tab: { width: 390, height: 844, mobile: true } },
  { name: 'zh-430', lang: 'zh', tab: { width: 430, height: 844, mobile: true } },
];
mkdirSync(out, { recursive: true });
const browser = await launch({ port: 0 });
const failures = [], states = [], deepStates = [], entries = new Set();
let visibleStateChanges = 0, visibleStateChecks = 0;
const check = (condition, message) => { if (!condition) failures.push(message); };

const probe = `(() => { try {
  const fig = document.querySelector('figure.viz'), svg = fig.querySelector('svg');
  const visible = (el) => {
    if (!el || !el.getBoundingClientRect().width) return false;
    let opacity = 1;
    for (let node = el; node; node = node.parentElement) {
      const style = getComputedStyle(node);
      if (style.display === 'none' || style.visibility === 'hidden') return false;
      opacity *= Number(style.opacity);
    }
    return opacity > 0.05;
  };
  const texts = [...svg.querySelectorAll('text')].filter((el) => visible(el) && !el.classList.contains('loops'));
  const svgRect = svg.getBoundingClientRect(), scale = svgRect.width / svg.viewBox.baseVal.width;
  const boxes = texts.map((el) => el.getBoundingClientRect());
  let minFont = Infinity;
  const overlapPairs = [], outsidePairs = [];
  texts.forEach((el, i) => {
    minFont = Math.min(minFont, parseFloat(getComputedStyle(el).fontSize) * scale);
    const a = boxes[i];
    if (a.left < svgRect.left - 1 || a.right > svgRect.right + 1 || a.top < svgRect.top - 1 || a.bottom > svgRect.bottom + 1) {
      outsidePairs.push(el.textContent + ': ' + (a.left - svgRect.left) + ',' + (a.right - svgRect.right));
    }
    for (let j = i + 1; j < boxes.length; j++) {
      const b = boxes[j];
      if (a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1) {
        overlapPairs.push(texts[i].textContent + ' <-> ' + texts[j].textContent);
      }
    }
  });
  const caption = document.querySelector('.caption');
  return {
    step: Number(fig.dataset.animationStep) + 1, phase: Number(fig.dataset.animationPhase),
    counter: document.querySelector('.counter')?.textContent?.replaceAll(' ', ''),
    language: document.documentElement.dataset.lang, aria: svg.getAttribute('aria-label'),
    caption: caption?.textContent?.trim() ?? '', captionTop: caption?.getBoundingClientRect().top ?? -1,
    captionClipped: caption ? caption.scrollHeight > caption.clientHeight + 1 : true,
    controlsBottom: document.querySelector('.controls')?.getBoundingClientRect().bottom ?? -1,
    documentHeight: document.documentElement.scrollHeight, svgHeight: svgRect.height,
    pageOverflow: document.documentElement.scrollWidth - innerWidth,
    minFont, outsidePairs, overlapPairs,
    rows: [...svg.querySelectorAll('[data-attention-row]')].filter(visible).map((el) => ({ row: el.dataset.attentionRow, pass: el.dataset.forwardPass })),
    cells: [...svg.querySelectorAll('[data-attention-cell]')].filter(visible).length,
    cacheActive: [...svg.querySelectorAll('[data-cache-read-active]')].filter(visible).map((el) => Number(el.dataset.cacheReadActive)),
    cacheMarkers: [...svg.querySelectorAll('[data-cache-read-marker]')].filter(visible).map((el) => Number(el.dataset.cacheReadMarker)),
    texts: texts.map((el) => el.textContent).join('|'),
  };
} catch (error) { return { probeError: error.stack }; } })()`;

async function waitFor(page, expression, timeout = 25000) {
  const start = Date.now();
  while (Date.now() - start < timeout) {
    if (await page.evaluate(expression)) return;
    await sleep(50);
  }
  throw new Error(`Timed out: ${expression}`);
}
async function openBase(page, lang) {
  await page.goto(base);
  await page.evaluate(`localStorage.setItem('lang', '${lang}'); localStorage.setItem('deep', '0')`);
}
function checkState(state, wanted, combo, name) {
  const local = wanted % 6, pass = wanted < 6 ? 1 : 2;
  check(state.step === 3, `${name}: wrong step ${state.step}`);
  check(state.counter === '03/07', `${name}: wrong counter ${state.counter}`);
  check(state.phase === wanted, `${name}: wrong phase ${state.phase}, wanted ${wanted}`);
  check(state.language === combo.lang && state.aria === state.caption, `${name}: language or ARIA mismatch`);
  check(!state.captionClipped && state.pageOverflow <= 1, `${name}: caption or page overflow`);
  check(state.minFont >= 10, `${name}: font ${state.minFont}`);
  check(state.outsidePairs.length === 0 && state.overlapPairs.length === 0, `${name}: outside=${state.outsidePairs.join(',')} overlaps=${state.overlapPairs.join(',')}`);
  check(!state.texts.includes('NaN') && !state.texts.includes('undefined'), `${name}: unresolved value`);
  check(state.rows.length === Math.min(local, 4), `${name}: visible rows ${state.rows.length}, wanted ${Math.min(local, 4)}`);
  check(state.cells === state.rows.length * 6, `${name}: visible cells ${state.cells}, wanted ${state.rows.length * 6}`);
  check(state.rows.every((row) => Number(row.pass) === pass), `${name}: stale forward identity ${JSON.stringify(state.rows)}`);
  check(state.texts.includes(combo.lang === 'zh' ? `第 ${pass} 次前向` : `FORWARD ${pass}`), `${name}: missing forward ${pass}`);
  check(state.texts.includes('Q/K/V') && state.texts.includes(combo.lang === 'zh' ? '缓存' : 'Cached'), `${name}: missing current/cache route`);
  check(!state.texts.includes(combo.lang === 'zh' ? '未提供' : 'not supplied'), `${name}: legend has no matching object`);
  const labels = state.texts.split('|').filter((text) => ['p0', 'p1', 'b0', 'b1', 'b2', 'b3'].includes(text));
  check(JSON.stringify(labels) === JSON.stringify(['p0', 'p1', 'b0', 'b1', 'b2', 'b3']), `${name}: cached/current labels collide or drift: ${labels}`);
  check(state.cacheActive.length === (local === 0 ? 2 : 0) && state.cacheActive.every((value) => value === pass), `${name}: cache-read pulse ${state.cacheActive}, wanted pass ${pass} at local ${local}`);
  check(state.cacheMarkers.length === (local === 0 ? 1 : 0) && state.cacheMarkers.every((value) => value === pass), `${name}: cache-read marker ${state.cacheMarkers}, wanted pass ${pass} at local ${local}`);
  check(!state.texts.includes('noise/context') && !state.texts.includes('repeat-static') && !state.texts.includes('paged pool'), `${name}: undefined stage jargon returned`);
  if (combo.tab.mobile) {
    check(state.controlsBottom > 0 && state.controlsBottom <= 844, `${name}: controls bottom ${state.controlsBottom}`);
    check(state.captionTop > 0 && state.captionTop < 844, `${name}: caption top ${state.captionTop}`);
  }
  if (local === 5) {
    check(state.texts.includes('4 × (2 + 4) = 24'), `${name}: missing per-forward rectangle`);
    check(state.texts.includes(combo.lang === 'zh' ? '版本范围见深入讲解' : combo.tab.mobile ? 'Schedule scope: deep dive.' : 'schedule scope in the deep dive'), `${name}: missing deep-only schedule scope`);
  }
  if (wanted === finalPhase) {
    check(state.texts.includes(combo.lang === 'zh' ? '重读缓存' : combo.tab.mobile ? 'Cached KV reread' : 'Cached prompt KV is reread'), `${name}: missing cached-prefix reread`);
    check(state.texts.includes(combo.lang === 'zh' ? 'prompt ID' : 'prompt IDs'), `${name}: missing no-reinjection explanation`);
    if (!combo.tab.mobile) check(state.texts.includes(combo.lang === 'zh' ? 'KV cache' : 'KV cache'), `${name}: missing cached-prefix producer`);
  }
}
async function checkDeep(page, combo, name) {
  await page.evaluate(`(() => { const b = document.querySelector('button.deep'); if (b?.getAttribute('aria-expanded') !== 'true') b.click(); })()`);
  await sleep(250);
  const deep = await page.evaluate(`(() => {
    const body = document.querySelector('.deep-body'), panel = document.querySelector('#deep-panel');
    const bodyRect = body.getBoundingClientRect(), svg = document.querySelector('figure.viz svg');
    const scale = svg.getBoundingClientRect().width / svg.viewBox.baseVal.width;
    const fonts = [...svg.querySelectorAll('text')].filter((el) => {
      if (!el.getBoundingClientRect().width) return false;
      let opacity = 1;
      for (let node = el; node; node = node.parentElement) { const style = getComputedStyle(node); if (style.display === 'none' || style.visibility === 'hidden') return false; opacity *= Number(style.opacity); }
      return opacity > 0.05;
    }).map((el) => parseFloat(getComputedStyle(el).fontSize) * scale);
    return {
      expanded: document.querySelector('button.deep')?.getAttribute('aria-expanded'), open: !!panel?.open,
      heading: body.querySelector('h2')?.textContent.trim() || '', text: body.textContent.replace(/\\s+/g, ' ').trim(),
      bodyOverflow: body.scrollWidth - body.clientWidth, pageOverflow: document.documentElement.scrollWidth - innerWidth,
      katexErrors: body.querySelectorAll('.katex-error').length, rawMath: body.textContent.includes('$$'),
      focusInside: panel?.contains(document.activeElement) || false, modal: panel?.matches(':modal') || false,
      minStageFont: Math.min(...fonts), captionClipped: document.querySelector('.caption').scrollHeight > document.querySelector('.caption').clientHeight + 1,
      wide: [...body.querySelectorAll('table,.katex-display')].filter((el) => !el.closest('.katex-mathml')).map((el) => ({ tag: el.tagName, right: el.getBoundingClientRect().right - bodyRect.right, scroll: el.scrollWidth - el.clientWidth })).filter((item) => item.right > 1 || item.scroll > 1),
    };
  })()`);
  for (let i = 0; i < 8; i++) await page.press('Tab');
  deep.focusContainedAfterTabs = await page.evaluate(`document.querySelector('#deep-panel')?.contains(document.activeElement) || false`);
  await page.press('Escape');
  await sleep(150);
  deep.escapeReturnedFocus = await page.evaluate(`document.activeElement === document.querySelector('button.deep')`);
  check(deep.expanded === 'true' && deep.open && deep.heading.includes(combo.lang === 'zh' ? '第 3 步' : 'Step 3'), `${name}: wrong drawer state ${deep.heading}`);
  check(deep.bodyOverflow <= 1 && deep.pageOverflow <= 1 && deep.katexErrors === 0 && !deep.rawMath && deep.wide.length === 0, `${name}: drawer rendering failed`);
  check(deep.focusInside && deep.focusContainedAfterTabs && deep.escapeReturnedFocus && deep.modal, `${name}: drawer focus or modal state failed`);
  check(!deep.captionClipped && deep.minStageFont >= 10, `${name}: open-drawer stage failed font ${deep.minStageFont}`);
  const required = ['prepare_for_extend', 'ForwardBatch', 'LowConfidence', 'DllmConfig', 'noise_schedule', 'context_schedule', 'repeat-static', 'temporal', 'paged', 'input_ids', 'algorithm', 'block_size', 'mask_id'];
  for (const text of required) check(deep.text.includes(text), `${name}: missing deep mechanism/source ${text}`);
  check(deep.text.includes(combo.lang === 'zh' ? '固定版本的边界' : 'absent from this pinned path'), `${name}: missing absent-feature scope`);
  check(deep.text.includes(combo.lang === 'zh' ? '每次前向' : 'per forward'), `${name}: missing per-forward denominator`);
  check(deep.text.includes(combo.lang === 'zh' ? '两列会亮起并出现读取标记' : 'two columns brighten and a read marker appears'), `${name}: missing cache-read cue`);
  check(deep.text.includes(combo.lang === 'zh' ? 'KV cache 的分页' : 'cache’s pages'), `${name}: missing paged-cache gloss`);
  check(deep.text.includes('b0,b1,b2,b3'), `${name}: missing distinct block-local labels`);
  deepStates.push({ name, ...deep, text: undefined });
}

try {
  for (const combo of combos) {
    const finalText = new Map();
    for (const entry of ['direct', 'previous']) {
      const page = await browser.tab(combo.tab), name = `s3-${combo.name}-${entry}`;
      entries.add(name);
      await openBase(page, combo.lang);
      if (entry === 'direct') await page.goto(`${chapterUrl}?step=3`);
      else {
        await page.goto(`${chapterUrl}?step=2`);
        await waitFor(page, `document.querySelector('figure.viz')?.dataset.animationStep === '1'`);
        await sleep(500);
        await page.press('ArrowRight');
      }
      await waitFor(page, `document.querySelector('figure.viz')?.dataset.animationStep === '2'`);
      const wantedPhases = entry === 'direct' ? Array.from({ length: finalPhase + 1 }, (_, i) => i) : [0, finalPhase];
      const signatures = [];
      for (const wanted of wantedPhases) {
        await waitFor(page, `document.querySelector('figure.viz')?.dataset.animationPhase === '${wanted}'`);
        await sleep(350);
        const state = await page.evaluate(probe);
        if (state.probeError) throw new Error(state.probeError);
        states.push({ name, entry, ...state });
        checkState(state, wanted, combo, name);
        signatures.push(JSON.stringify({ rows: state.rows, cells: state.cells, texts: state.texts }));
        if (wanted === finalPhase) {
          if (finalText.has(combo.name)) check(finalText.get(combo.name) === state.texts, `${name}: direct and previous final states differ`);
          finalText.set(combo.name, state.texts);
          if (entry === 'direct') await checkDeep(page, combo, `${name}-deep`);
        }
        if (entry === 'direct' && (combo.name === 'en-desktop' || combo.name === 'zh-390')) {
          writeFileSync(join(out, `${name}-p${wanted}.png`), await page.screenshot());
        }
      }
      for (let i = 1; i < signatures.length; i++) {
        visibleStateChecks++;
        const changed = signatures[i] !== signatures[i - 1];
        check(changed, `${name}: visible mechanism state ${i} did not advance`);
        if (changed) visibleStateChanges++;
      }
      await page.close();
    }
  }
  for (const combo of [combos[3], combos[6]]) {
    const page = await browser.tab(combo.tab), name = `s2-${combo.name}-direct-labels`;
    entries.add(name);
    await openBase(page, combo.lang);
    await page.goto(`${chapterUrl}?step=2`);
    await waitFor(page, `document.querySelector('figure.viz')?.dataset.animationPhase === '8'`);
    const state = await page.evaluate(probe);
    states.push({ name, entry: 'direct', ...state });
    const labels = state.texts.split('|').filter((text) => ['p0', 'p1', 'b0', 'b1', 'b2', 'b3'].includes(text));
    check(state.step === 2 && state.counter === '02/07' && state.phase === 8, `${name}: wrong Step 2 state`);
    check(state.language === combo.lang && state.aria === state.caption, `${name}: language or ARIA mismatch`);
    check(JSON.stringify(labels) === JSON.stringify(['p0', 'p1', 'b0', 'b1', 'b2', 'b3']), `${name}: phone cached/current labels collide or drift: ${labels}`);
    check(!state.texts.includes('|p2|') && !state.texts.includes('|p3|'), `${name}: old block-local p labels remain`);
    check(state.outsidePairs.length === 0 && state.overlapPairs.length === 0 && state.minFont >= 10, `${name}: phone label layout failed`);
    check(state.controlsBottom > 0 && state.controlsBottom <= 844, `${name}: controls bottom ${state.controlsBottom}`);
    await page.close();
  }
  for (const combo of [combos[0], combos[1], combos[6]]) {
    const page = await browser.tab({ ...combo.tab, reducedMotion: true });
    const name = `s3-${combo.name}-reduced`;
    entries.add(name);
    await openBase(page, combo.lang);
    await page.goto(`${chapterUrl}?step=3`);
    await waitFor(page, `document.querySelector('figure.viz')?.dataset.animationPhase === '${finalPhase}'`);
    const state = await page.evaluate(probe);
    states.push({ name, entry: 'reduced', ...state });
    checkState(state, finalPhase, combo, name);
    const ordinary = states.find((candidate) => candidate.name === `s3-${combo.name}-direct` && candidate.phase === finalPhase);
    const withoutLoops = (text = '') => text.replace(/^(loops|循环)\|/, '');
    check(ordinary && withoutLoops(ordinary.texts) === withoutLoops(state.texts), `${name}: reduced final mechanism differs`);
    await page.close();
  }
} finally {
  await browser.close();
}

const phoneStates = states.filter((state) => /-360|-390|-430/.test(state.name));
const summary = {
  failures, entries: entries.size, stageStates: states.length, reducedStates: 3, deepStates: deepStates.length,
  minFont: Math.min(...states.map((state) => state.minFont)),
  maxPhoneControlsBottom: Math.max(...phoneStates.map((state) => state.controlsBottom)),
  maxPhoneDocumentHeight: Math.max(...phoneStates.map((state) => state.documentHeight)),
  visibleStateChanges, visibleStateChecks,
  census: {
    M: 1, S: 0, F: 0, X: 0,
    meaning: 'Two forwards pulse the cached-prefix columns and rebuild the same current-block rectangle, so both cache reads and recomputation change visibly.',
    evidence: ['Each forward starts with two cache-read highlights and one marker, then reveals q0–q3 with six readable cells per row; the second pass repeats the cue and preserves the 24-cell count.'],
  },
};
writeFileSync(join(out, 'report.json'), JSON.stringify({ ...summary, states, deepStates }, null, 2));
console.log(JSON.stringify(summary, null, 2));
process.exitCode = failures.length ? 1 : 0;
