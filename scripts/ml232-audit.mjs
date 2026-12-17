import { createHash } from 'node:crypto';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { launch, sleep } from './lib/browser.mjs';

const base = (process.env.BASE || 'http://localhost:4531/learning-sglang').replace(/\/$/, '');
const out = process.env.OUT || '.bot/out/ml232-audit';
const steps = (process.env.STEPS || '6').split(',').map(Number);
const finals = { 5: 4, 6: 8 };
const failures = [];
const states = [];
const deepStates = [];
mkdirSync(out, { recursive: true });
const check = (condition, message) => { if (!condition) failures.push(message); };
const signature = (value) => createHash('sha256').update(JSON.stringify(value)).digest('hex');

const inspect = `(() => {
  const root = document.querySelector('.viz'), svg = root?.querySelector('svg');
  if (!root || !svg) return { missing: true };
  const opacity = (el) => {
    let value = 1;
    for (let node = el; node && node !== svg; node = node.parentElement) {
      const style = getComputedStyle(node);
      if (style.display === 'none' || style.visibility === 'hidden') return 0;
      value *= Number(style.opacity);
    }
    return value;
  };
  const texts = [...svg.querySelectorAll('text')].filter((el) => el.textContent.trim() && opacity(el) >= 0.9 && !el.closest('[aria-hidden="true"]'));
  const boxes = texts.map((el) => ({ el, rect: el.getBoundingClientRect() }));
  const overlaps = [];
  for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) {
    const a = boxes[i].rect, b = boxes[j].rect;
    if (Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1) overlaps.push([boxes[i].el.textContent.trim(), boxes[j].el.textContent.trim()]);
  }
  const svgRect = svg.getBoundingClientRect();
  const sizes = texts.map((el) => {
    const ctm = el.getScreenCTM();
    return { text: el.textContent.trim().replace(/\\s+/g, ' '), size: ctm ? parseFloat(getComputedStyle(el).fontSize) * Math.hypot(ctm.b, ctm.d) : 0 };
  });
  const cards = [...svg.querySelectorAll('[data-cache-config],[data-cache-key],[data-memory-cache],[data-disk-cache],[data-cache-rules],[data-response-config],[data-response-table],[data-response-row],[data-metric-account]')];
  const uncontained = cards.flatMap((card) => {
    const bound = card.querySelector('rect')?.getBoundingClientRect();
    if (!bound) return [];
    return [...card.querySelectorAll('text')].filter((el) => opacity(el) >= 0.9).map((el) => {
      const rect = el.getBoundingClientRect();
      return { text: el.textContent.trim(), by: Math.max(bound.left - rect.left, rect.right - bound.right, bound.top - rect.top, rect.bottom - bound.bottom), left: bound.left - rect.left, right: rect.right - bound.right, top: bound.top - rect.top, bottom: rect.bottom - bound.bottom, bound: { left: bound.left, right: bound.right, top: bound.top, bottom: bound.bottom }, rect: { left: rect.left, right: rect.right, top: rect.top, bottom: rect.bottom } };
    }).filter((item) => item.by > 1);
  });
  const footerCollisions = [...svg.querySelectorAll('text.note,text.footnote')].filter((el) => opacity(el) >= 0.9).flatMap((el) => {
    const a = el.getBoundingClientRect();
    return [...svg.querySelectorAll('rect')].filter((rect) => opacity(rect) >= 0.9).map((rect) => {
      const b = rect.getBoundingClientRect();
      const width = Math.min(a.right, b.right) - Math.max(a.left, b.left);
      const height = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
      return width > 1 && height > 1 ? { text: el.textContent.trim(), width, height } : null;
    }).filter(Boolean);
  });
  const caption = document.querySelector('.caption')?.getBoundingClientRect();
  const controls = document.querySelector('.controls')?.getBoundingClientRect();
  const textOf = (selector) => svg.querySelector(selector)?.textContent.trim() || '';
  return {
    step: Number(root.getAttribute('data-animation-step')) + 1,
    phase: Number(root.getAttribute('data-animation-phase')),
    finalPhase: Number(root.getAttribute('data-animation-final-phase')),
    counter: document.querySelector('.counter')?.textContent.trim().replace(/\\s+/g, ' '),
    aria: svg.getAttribute('aria-label'),
    caption: document.querySelector('.caption')?.textContent.trim().replace(/\\s+/g, ' '),
    visibleTexts: texts.map((el) => el.textContent.trim().replace(/\\s+/g, ' ')),
    mechanism: cards.map((el) => el.outerHTML),
    memoryStatus: textOf('[data-memory-status]'),
    memoryDetail: textOf('[data-memory-detail]'),
    diskStatus: textOf('[data-disk-status]'),
    diskDetail: textOf('[data-disk-detail]'),
    cacheKey: svg.querySelector('[data-cache-key]')?.getAttribute('data-cache-key') || '',
    review: [...svg.querySelectorAll('[data-cache-review]')].map((el) => el.textContent.trim()),
    uncontained, footerCollisions,
    minFont: sizes.length ? Math.min(...sizes.map((item) => item.size)) : 0,
    minFontText: sizes.sort((a, b) => a.size - b.size)[0]?.text || '',
    overlaps,
    overflow: boxes.filter(({ rect }) => rect.left < svgRect.left - 1 || rect.right > svgRect.right + 1).map(({ el, rect }) => ({ text: el.textContent.trim(), by: Math.max(svgRect.left - rect.left, rect.right - svgRect.right) })),
    pageOverflow: document.documentElement.scrollWidth > document.documentElement.clientWidth + 1,
    captionClipped: (() => { const el = document.querySelector('.caption'); return el ? el.scrollHeight > el.clientHeight + 1 : true; })(),
    controlsBottom: controls?.bottom,
    captionBottom: caption?.bottom,
    innerHeight,
    innerWidth,
  };
})()`;

async function waitFor(page, expression, timeout = 30000) {
  const start = Date.now();
  while (Date.now() - start < timeout) {
    if (await page.evaluate(expression)) return;
    await sleep(60);
  }
  throw new Error(`Timed out: ${expression}`);
}

async function openStep(page, step, lang, entry) {
  const url = `${base}/ml-sys/ch/39-benchmark-inputs/?step=${entry === 'previous' ? step - 1 : step}`;
  await page.goto(url);
  await page.evaluate(`localStorage.setItem('lang', '${lang}'); localStorage.setItem('deep', '0')`);
  await page.goto(url);
  await waitFor(page, `document.querySelector('.viz')?.getAttribute('data-animation-step') === '${entry === 'previous' ? step - 2 : step - 1}'`);
  await sleep(350);
  if (entry === 'previous') {
    await page.press('ArrowRight');
    await waitFor(page, `document.querySelector('.viz')?.getAttribute('data-animation-step') === '${step - 1}'`);
  }
}

function contentProblems(step, phase, lang, state) {
  const text = state.visibleTexts.join(' | ');
  const problems = [];
  const need = (condition, label) => { if (!condition) problems.push(label); };
  if (step === 5 && phase === finals[5]) {
    need(text.includes('64 input + 24 reported') || text.includes('64 + 24 reported') || text.includes('64 + 24 实际') || text.includes('64 输入 + 24 实际'), '88 token numerator');
    need(text.includes('410 ms') && text.includes('2.000') && text.includes('44'), 'mean, window and throughput');
  }
  if (step === 6) {
    need(text.includes('GSP'), 'separate GSP example');
    need(!text.includes('PreTrainedTokenizerFast') && !text.includes('LRU') && !text.includes('pickle.load') && !text.includes('CONTENT HASH') && !text.includes('modes') && !text.includes('routing key'), 'stage keeps implementation jargon in deep only');
    if (phase === 0) {
      need(state.memoryStatus.includes('EMPTY') || state.memoryStatus.includes('空'), 'initial empty memory');
      need(state.diskStatus.includes('MISSING') || state.diskStatus.includes('不存在'), 'initial missing disk file');
      need(text.includes('will hold') || text.includes('将保存'), 'initial stores are future, not saved copies');
    }
    if (phase === 1) {
      need(state.memoryStatus.includes('MISS') || state.memoryStatus.includes('未命中'), 'memory miss then store');
      need(state.memoryDetail.includes('[1,2,3]'), 'sorted vocabulary stored');
    }
    if (phase === 2) {
      need(state.diskStatus.includes('K5') && state.diskStatus.includes('4'), 'four rows written under K5');
      need(state.diskDetail.includes('WRITE') || state.diskDetail.includes('写入'), 'disk write visible');
    }
    if (phase === 3) {
      need(state.diskDetail.includes('no generation') || state.diskDetail.includes('不再生成'), 'disk hit reuses rows without generation');
      need(state.memoryStatus.includes('NOT CALLED') || state.memoryStatus.includes('未调用'), 'disk hit skips memory helper');
    }
    if (phase === 4) {
      need(state.cacheKey === 'K6' && text.includes('output 6'), 'output 6 selects K6');
      need(state.memoryStatus === 'HIT' || state.memoryStatus === '命中', 'same tokenizer memory hit');
      need(state.diskDetail.includes('WRITE') || state.diskDetail.includes('写入'), 'K6 miss and write');
    }
    if (phase === 5) {
      need(text.includes('GSP ratio 0.5'), 'GSP ratio bypass value, distinct from Step 2 random_range_ratio');
      need(state.diskStatus.includes('BYPASS') || state.diskStatus.includes('绕过'), 'disk bypass');
      need(state.diskDetail.includes('no disk read or write') || state.diskDetail.includes('不读盘'), 'bypass reads and writes');
      need(text.includes('changes lengths, not key') || text.includes('改变长度，不改 key'), 'ratio changes payload without changing key');
    }
    if (phase === 6) {
      need(text.includes('model-B'), 'second model identity');
      need(state.diskDetail.includes('wrong IDs') || state.diskDetail.includes('不匹配'), 'same-type different-ID stale reuse risk');
      need(text.includes('new IDs') || text.includes('different IDs') || text.includes('ID 不同'), 'model-B has different IDs');
      need(state.diskStatus.includes('K5'), 'same K5 key');
    }
    if (phase === 7) {
      need(state.diskStatus.includes('DAMAGED') || state.diskStatus.includes('损坏'), 'damaged row file error');
      need(state.diskDetail.includes('no new file') || state.diskDetail.includes('不会新建'), 'no replacement file');
    }
    if (phase === 8) {
      need(state.review.length === 5, 'five final outcomes');
      need(state.review.some((line) => line.includes('K6') && (line.includes('MEMORY HIT') || line.includes('内存命中'))), 'final K6 and memory outcome');
      need(state.review.some((line) => line.includes('BYPASS') || line.includes('绕过')), 'final bypass outcome');
      need(state.review.some((line) => line.includes('OLD ROWS') || line.includes('旧数据行')), 'final stale outcome');
      need(state.review.some((line) => line.includes('no rebuild') || line.includes('不重建')), 'final invalid-file outcome');
      need(text.includes('COLD: memory MISS + disk WRITE') || text.includes('首次：内存未命中 + 磁盘写入'), 'terminal cold miss and write preserved');
      need(text.includes('ratio + turns outside key') || text.includes('ratio 和轮数不进 key'), 'ratio and turns stay outside the key');
      need(state.memoryStatus.includes('K6') && state.diskStatus.includes('K5'), 'terminal memory belongs to K6 while disk belongs to K5');
      need(state.diskDetail.includes('no generation') || state.diskDetail.includes('不再生成'), 'terminal disk reuse skips generation');
      need(text.includes('warmup W') && text.includes('88'), 'visible Chapter 40 warmup and 88-token handoff');
    }
  }
  return problems;
}

async function capture(page, combo, phase) {
  await waitFor(page, `document.querySelector('.viz')?.getAttribute('data-animation-phase') === '${phase}'`);
  await sleep(350);
  const state = await page.evaluate(inspect);
  const name = `s${combo.step}-${combo.lang}-${combo.width}-${combo.entry}-p${phase}`;
  check(!state.missing, `${name}: missing viz`);
  if (state.missing) return null;
  check(state.step === combo.step && state.phase === phase && state.finalPhase === finals[combo.step] && state.counter === `0${combo.step} / 06`, `${name}: wrong identity ${state.counter}`);
  check(state.aria === state.caption, `${name}: ARIA/caption mismatch`);
  check(state.minFont >= 10, `${name}: small text ${state.minFont} on ${state.minFontText}`);
  check(!state.overlaps.length && !state.overflow.length && !state.uncontained.length && !state.footerCollisions.length && !state.pageOverflow && !state.captionClipped, `${name}: geometry ${JSON.stringify({ overlaps: state.overlaps, overflow: state.overflow, uncontained: state.uncontained, footerCollisions: state.footerCollisions, pageOverflow: state.pageOverflow, captionClipped: state.captionClipped })}`);
  if (combo.width < 600) check(state.controlsBottom <= combo.height + 0.01 && state.captionBottom <= combo.height + 0.01, `${name}: vertical budget ${JSON.stringify({ controlsBottom: state.controlsBottom, captionBottom: state.captionBottom, height: combo.height })}`);
  for (const problem of contentProblems(combo.step, phase, combo.lang, state)) check(false, `${name}: ${problem}`);
  const record = { name, ...combo, phase, signature: signature(state.mechanism), ...state, mechanism: undefined };
  const png = await page.screenshot();
  writeFileSync(join(out, `${name}.png`), png);
  states.push(record);
  return record;
}

async function captureDeep(browser, step, lang, width) {
  const page = await browser.tab({ width, height: width === 1440 ? 900 : 844, mobile: width !== 1440, reducedMotion: true });
  const name = `deep-s${step}-${lang}-${width}`;
  try {
    await openStep(page, step, lang, 'direct');
    await waitFor(page, `document.querySelector('.viz')?.getAttribute('data-animation-phase') === '${finals[step]}'`);
    await page.evaluate(`document.querySelector('button.deep').click()`);
    await waitFor(page, `document.querySelector('#deep-panel')?.open === true`);
    await sleep(300);
    const result = await page.evaluate(`(() => {
      const body = document.querySelector('.deep-body'), panel = document.querySelector('#deep-panel'), bodyRect = body.getBoundingClientRect();
      const stageTexts = [...document.querySelectorAll('.viz svg text')].filter((el) => {
        const style = getComputedStyle(el);
        return el.textContent.trim() && style.display !== 'none' && style.visibility !== 'hidden' && Number(style.opacity) >= 0.9;
      });
      const stageSizes = stageTexts.map((el) => {
        const ctm = el.getScreenCTM();
        return ctm ? parseFloat(getComputedStyle(el).fontSize) * Math.hypot(ctm.b, ctm.d) : 0;
      });
      const caption = document.querySelector('.caption');
      return {
        stageMinFont: stageSizes.length ? Math.min(...stageSizes) : 0,
        stageCaptionClipped: caption ? caption.scrollHeight > caption.clientHeight + 1 : true,
        expanded: document.querySelector('button.deep')?.getAttribute('aria-expanded'),
        heading: body.querySelector('h2')?.textContent.trim() || '',
        text: body.textContent.replace(/\\s+/g, ' ').trim(),
        katexErrors: body.querySelectorAll('.katex-error').length,
        bodyOverflow: body.scrollWidth - body.clientWidth,
        pageOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        uncontained: [...body.querySelectorAll('.katex-display, table')].filter((el) => { const r = el.getBoundingClientRect(); return r.width > 0 && (r.left < bodyRect.left - 1 || r.right > bodyRect.right + 1); }).length,
        overflowers: [...body.querySelectorAll('*')].filter((el) => { const r = el.getBoundingClientRect(); return r.width > 0 && (r.right > bodyRect.right + 1 || el.scrollWidth > el.clientWidth + 1); }).slice(0, 12).map((el) => ({ tag: el.tagName, class: el.className, text: el.textContent.trim().replace(/\\s+/g, ' ').slice(0, 140), right: el.getBoundingClientRect().right, bodyRight: bodyRect.right, scrollWidth: el.scrollWidth, clientWidth: el.clientWidth })),
        focusInside: panel.contains(document.activeElement),
      };
    })()`);
    check(result.expanded === 'true' && result.focusInside, `${name}: expansion/focus`);
    check(result.stageMinFont >= 10 && !result.stageCaptionClipped, `${name}: open-drawer stage font/caption ${JSON.stringify({ stageMinFont: result.stageMinFont, stageCaptionClipped: result.stageCaptionClipped })}`);
    check(result.heading.includes(lang === 'en' ? `Step ${step}` : `第 ${step} 步`), `${name}: wrong heading ${result.heading}`);
    check(result.katexErrors === 0 && result.bodyOverflow <= 1 && result.pageOverflow <= 1 && result.uncontained === 0, `${name}: deep rendering/overflow ${JSON.stringify({ bodyOverflow: result.bodyOverflow, pageOverflow: result.pageOverflow, uncontained: result.uncontained, overflowers: result.overflowers })}`);
    if (step === 5) check(result.text.includes('Step 6') || result.text.includes('第 6 步'), `${name}: next step seam`);
    if (step === 6) {
      for (const value of ['130-165', '201-226', '361-365', '69-80', 'model_id', 'pickle.load', 'maxsize=1']) check(result.text.includes(value), `${name}: missing ${value}`);
      check(result.text.includes('Chapter 40') || result.text.includes('第 40 章'), `${name}: next chapter seam`);
    }
    const png = await page.screenshot();
    writeFileSync(join(out, `${name}.png`), png);
    await page.press('Escape');
    await waitFor(page, `document.activeElement === document.querySelector('button.deep')`, 2500);
    deepStates.push({ name, step, lang, width, ...result, text: undefined });
  } finally {
    await page.close();
  }
}

let browser;
try {
  browser = await launch({ width: 1440, height: 900 });
  for (const step of steps) {
    for (const lang of ['en', 'zh']) for (const width of [1440, 390]) {
      const height = width === 1440 ? 900 : 844;
      const direct = { step, lang, width, height, entry: 'direct' };
      const page = await browser.tab({ width, height, mobile: width !== 1440 });
      await openStep(page, step, lang, 'direct');
      let previous = null;
      for (let phase = 0; phase <= finals[step]; phase++) {
        const record = await capture(page, direct, phase);
        if (record && previous) check(record.signature !== previous.signature, `${record.name}: domain record did not change`);
        if (record) previous = record;
      }
      await page.close();
      const previousEntry = { step, lang, width, height, entry: 'previous' };
      const prior = await browser.tab({ width, height, mobile: width !== 1440 });
      await openStep(prior, step, lang, 'previous');
      const early = await capture(prior, previousEntry, 0);
      const late = await capture(prior, previousEntry, finals[step]);
      if (early && late) check(early.signature !== late.signature, `${late.name}: previous-entry domain record did not change`);
      await prior.close();
      const reduced = await browser.tab({ width, height, mobile: width !== 1440, reducedMotion: true });
      await openStep(reduced, step, lang, 'direct');
      await capture(reduced, { step, lang, width, height, entry: 'reduced' }, finals[step]);
      await reduced.close();
    }
    for (const lang of ['en', 'zh']) for (const width of [360, 430]) {
      const height = 844;
      const reduced = await browser.tab({ width, height, mobile: true, reducedMotion: true });
      await openStep(reduced, step, lang, 'direct');
      await capture(reduced, { step, lang, width, height, entry: 'reduced' }, finals[step]);
      await reduced.close();
    }
    for (const lang of ['en', 'zh']) for (const width of [1440, 360, 390, 430]) await captureDeep(browser, step, lang, width);
  }
} finally {
  await browser?.close();
}

const summary = {
  failures,
  steps,
  stageStates: states.length,
  entries: new Set(states.map((state) => `s${state.step}-${state.lang}-${state.width}-${state.entry}`)).size,
  deepStates: deepStates.length,
  minFont: states.reduce((min, state) => Math.min(min, state.minFont), Infinity),
  maxPhoneControlsBottom: Math.max(...states.filter((state) => state.width < 600).map((state) => state.controlsBottom)),
};
writeFileSync(join(out, 'report.json'), JSON.stringify({ summary, states, deepStates }, null, 2) + '\n');
console.log(JSON.stringify(summary, null, 2));
process.exitCode = failures.length ? 1 : 0;
