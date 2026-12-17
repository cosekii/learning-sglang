import { createHash } from 'node:crypto';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { launch, sleep } from './lib/browser.mjs';

const base = (process.env.BASE || 'http://localhost:4321/learning-sglang').replace(/\/$/, '');
const out = process.env.OUT || '.bot/out/ml228-audit';
const steps = (process.env.STEPS || '1,2,4').split(',').map(Number);
const finals = { 1: 5, 2: 3, 4: 13 };
const candidates = ['A', 'B', 'C', 'D', 'E', 'F'];
const natural = ['short', 'keep', 'over', 'short', 'keep', 'unchecked'];
const override = ['short', 'keep', 'over', 'keep', 'unchecked', 'unchecked'];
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
  const uncontained = [...svg.querySelectorAll('[data-filter-card],[data-sample-branch],[data-result-row],[data-raw-record],[data-dataset]')].flatMap((card) => {
    const bound = card.querySelector('rect')?.getBoundingClientRect();
    if (!bound) return [];
    return [...card.querySelectorAll('text')].filter((el) => opacity(el) >= 0.9).map((el) => {
      const rect = el.getBoundingClientRect();
      return { text: el.textContent.trim(), by: Math.max(bound.left - rect.left, rect.right - bound.right, bound.top - rect.top, rect.bottom - bound.bottom) };
    }).filter((item) => item.by > 1);
  });
  const shapeOverlaps = [...svg.querySelectorAll('[data-dataset]')].flatMap((group) => {
    const swatch = group.querySelectorAll('rect')[1]?.getBoundingClientRect();
    const title = group.querySelector('text.boxtitle');
    if (!swatch || !title || opacity(title) < 0.9) return [];
    const rect = title.getBoundingClientRect();
    const width = Math.min(swatch.right, rect.right) - Math.max(swatch.left, rect.left);
    const height = Math.min(swatch.bottom, rect.bottom) - Math.max(swatch.top, rect.top);
    return width > 1 && height > 1 ? [{ text: title.textContent.trim(), width, height }] : [];
  });
  const results = [...svg.querySelectorAll('[data-branch][data-sample-id][data-result]')].filter((el) => opacity(el) >= 0.9).map((el) => ({
    branch: el.getAttribute('data-branch'), id: el.getAttribute('data-sample-id'), rawId: el.getAttribute('data-raw-id'), result: el.getAttribute('data-result'),
  }));
  const selection = [...svg.querySelectorAll('[data-selected]')].filter((el) => opacity(el) >= 0.9).map((el) => ({
    branch: el.getAttribute('data-branch') || el.closest('[data-sample-branch]')?.getAttribute('data-sample-branch'), selected: el.getAttribute('data-selected'),
  }));
  const caption = document.querySelector('.caption')?.getBoundingClientRect();
  const controls = document.querySelector('.controls')?.getBoundingClientRect();
  return {
    step: Number(root.getAttribute('data-animation-step')) + 1,
    phase: Number(root.getAttribute('data-animation-phase')),
    finalPhase: Number(root.getAttribute('data-animation-final-phase')),
    counter: document.querySelector('.counter')?.textContent.trim().replace(/\\s+/g, ' '),
    aria: svg.getAttribute('aria-label'),
    caption: document.querySelector('.caption')?.textContent.trim().replace(/\\s+/g, ' '),
    visibleTexts: texts.map((el) => el.textContent.trim().replace(/\\s+/g, ' ')),
    mechanism: [...svg.querySelectorAll('text,rect,line,path')].filter((el) => opacity(el) >= 0.9 && !el.closest('defs,marker,[aria-hidden="true"]')).map((el) => el.outerHTML),
    results, selection, uncontained, shapeOverlaps,
    minFont: sizes.length ? Math.min(...sizes.map((item) => item.size)) : 0,
    minFontText: sizes.sort((a, b) => a.size - b.size)[0]?.text || '',
    overlaps,
    overflow: boxes.filter(({ rect }) => rect.left < svgRect.left - 1 || rect.right > svgRect.right + 1).map(({ el, rect }) => ({ text: el.textContent.trim(), by: Math.max(svgRect.left - rect.left, rect.right - svgRect.right) })),
    pageOverflow: document.documentElement.scrollWidth > document.documentElement.clientWidth + 1,
    captionClipped: (() => { const el = document.querySelector('.caption'); return el ? el.scrollHeight > el.clientHeight + 1 : true; })(),
    controlsBottom: controls?.bottom,
    captionBottom: caption?.bottom,
    documentHeight: document.documentElement.scrollHeight,
    innerHeight,
    innerWidth,
  };
})()`;

async function waitFor(page, expression, timeout = 25000) {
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

function expectedResults(phase) {
  const expected = [];
  candidates.forEach((id, index) => {
    for (const [branch, start, results] of [['natural', 1, natural], ['override', 7, override]]) {
      if (phase >= start + index) expected.push({ branch, id, result: results[index] });
    }
  });
  return expected;
}

function contentProblems(step, phase, lang, state) {
  const text = state.visibleTexts.join(' | ');
  const problems = [];
  const need = (condition, label) => { if (!condition) problems.push(label); };
  if (step === 1) {
    need(text.includes('QWJhYvA_0'), 'public raw row identity');
    if (phase >= 1) {
      need(text.includes('12') && text.includes('6'), '12 entries and six exchanges');
      need(text.includes('Summarize…') && text.includes('Here are…'), 'raw prompt and reference excerpts');
      need(text.includes('prompt') && (text.includes('reference') || text.includes('output_len')), 'first-pair field mapping');
    }
    if (phase >= 2) {
      need(text.includes('prompt_len') || text.includes('2 lengths') || text.includes('两个长度'), 'canonical length fields');
      need(text.includes('10') && (text.includes('id out') || text.includes('id dropped') || text.includes('id 不带出')), 'dropped entries and raw ID boundary');
      need(text.includes('tools') && text.includes('language'), 'tools and language boundaries');
    }
  }
  if (phase === finals[step]) {
    if (step === 1) {
      need(text.includes(lang === 'en' ? 'ShareGPT first pair → prompt + two lengths' : 'ShareGPT 首轮 → prompt + 两个长度'), 'raw-to-canonical subtitle');
      need(text.includes('74') && text.includes('96'), 'both pre-send totals');
      need(!text.includes('range_ratio') && !text.includes('ratio ='), 'ratio introduced before Step 2');
    }
    if (step === 2) {
      for (const pair of ['A(8,4)', 'B(11,6)', 'C(14,7)', 'D(16,8)']) need(text.includes(pair), `constructed X pair ${pair}`);
      need(text.includes('X = 49 input + 25 requested = 74') || text.includes('X = 49 + 25 = 74'), 'X total from the four pairs');
    }
    if (step === 4) {
      need(text.includes('raw-A') && text.includes('raw-F'), 'raw row identities in both branches');
      need(text.includes('raw-A→A') || text.includes('raw-A → A'), 'raw-to-canonical identity mapping');
      need(text.includes('prompt ≥ 2'), 'prompt minimum');
      need(text.includes(lang === 'en' ? 'examined output ≥ 2' : '检查到的 output ≥ 2'), 'examined output minimum');
      need(text.includes('≤ 10'), 'context sum');
      need(text.includes(lang === 'en' ? 'stop at 2' : '保留两行即停'), 'stop rule');
      need(text.includes('override = 4') || text.includes('OVERRIDE OUTPUT = 4') || text.includes('输出统一覆盖为 4') || text.includes('O4:'), 'examined override value');
      need(text.includes('no DatasetRow or replay') || text.includes('不生成 DatasetRow 或 replay') || text.includes('没有 replay'), 'unchecked replay consequence');
      if (state.innerWidth < 600) {
        need(text.includes(lang === 'en' ? 'N = natural' : 'N = 原输出'), 'natural phone label');
        need(text.includes(lang === 'en' ? 'O4 = output 4' : 'O4 = 输出 4'), 'override phone label');
        if (lang === 'zh') need(!text.includes('natural:') && !text.includes('override:'), 'English branch names in Chinese phone summary');
      }
      for (const [branch, selected] of [['natural', 'B,E'], ['override', 'B,D']]) {
        need(state.selection.some((row) => row.branch === branch && row.selected === selected), `${branch} selection ${selected}`);
      }
      need(text.includes('15') && text.includes('18'), 'both pre-send totals');
    }
  }
  if (step === 4) {
    const ordered = (rows) => JSON.stringify([...rows].sort((a, b) => a.id.localeCompare(b.id) || a.branch.localeCompare(b.branch)));
    const expected = ordered(expectedResults(phase));
    const actual = ordered(state.results.map(({ branch, id, result }) => ({ branch, id, result })));
    need(actual === expected, `scan results ${actual}, expected ${expected}`);
    for (const row of state.results) need(row.rawId === `raw-${row.id}`, `${row.branch} ${row.id} lost raw identity ${row.rawId}`);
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
  check(state.step === combo.step && state.phase === phase && state.finalPhase === finals[combo.step] && state.counter === `0${combo.step} / 06`, `${name}: wrong identity`);
  check(state.aria === state.caption, `${name}: ARIA/caption mismatch`);
  check(state.minFont >= 10, `${name}: small text ${state.minFont} on ${state.minFontText}`);
  check(!state.overlaps.length && !state.overflow.length && !state.uncontained.length && !state.shapeOverlaps.length && !state.pageOverflow && !state.captionClipped, `${name}: geometry ${JSON.stringify({ overlaps: state.overlaps, overflow: state.overflow, uncontained: state.uncontained, shapeOverlaps: state.shapeOverlaps, pageOverflow: state.pageOverflow, captionClipped: state.captionClipped })}`);
  if (combo.width < 600) check(state.controlsBottom <= combo.height + 0.01 && state.captionBottom <= combo.height + 0.01, `${name}: vertical budget ${JSON.stringify({ controlsBottom: state.controlsBottom, captionBottom: state.captionBottom, height: combo.height })}`);
  for (const problem of contentProblems(combo.step, phase, combo.lang, state)) check(false, `${name}: ${problem}`);
  const record = { name, ...combo, phase, signature: signature(state.mechanism), ...state, mechanism: undefined };
  if (phase === 0 || phase === finals[combo.step] || (combo.step === 1 && (phase === 1 || phase === 2))) {
    const png = await page.screenshot();
    writeFileSync(join(out, `${name}.png`), png);
  }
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
      return {
        expanded: document.querySelector('button.deep')?.getAttribute('aria-expanded'),
        heading: body.querySelector('h2')?.textContent.trim() || '',
        text: body.textContent.replace(/\\s+/g, ' ').trim(),
        katexErrors: body.querySelectorAll('.katex-error').length,
        bodyOverflow: body.scrollWidth - body.clientWidth,
        pageOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        uncontained: [...body.querySelectorAll('.katex-display, table')].filter((el) => { const r = el.getBoundingClientRect(); return r.width > 0 && (r.left < bodyRect.left - 1 || r.right > bodyRect.right + 1); }).length,
        focusInside: panel.contains(document.activeElement),
      };
    })()`);
    check(result.expanded === 'true' && result.focusInside, `${name}: expansion/focus`);
    check(result.heading.includes(lang === 'en' ? `Step ${step}` : `第 ${step} 步`), `${name}: wrong heading ${result.heading}`);
    check(result.katexErrors === 0 && result.bodyOverflow <= 1 && result.pageOverflow <= 1 && result.uncontained === 0, `${name}: deep rendering/overflow`);
    if (step === 1) {
      check(result.text.includes('QWJhYvA_0') && result.text.includes('12') && result.text.includes('10'), `${name}: missing raw row and turn arithmetic`);
      check(result.text.includes('tools') && result.text.includes('language'), `${name}: missing metadata boundaries`);
      check(result.text.includes('no tokenizer ran') || result.text.includes('没有运行 tokenizer'), `${name}: missing unmeasured-length boundary`);
    }
    if (step === 4) {
      check(result.text.includes('raw-A') && result.text.includes('raw-F'), `${name}: missing raw identity mapping`);
      check(result.text.includes('no request replay') || result.text.includes('没有 request replay'), `${name}: missing unchecked replay consequence`);
      check(result.text.includes('A through E') || result.text.includes('A 到 E'), `${name}: natural scan includes an unchecked row`);
      check(result.text.includes('O4'), `${name}: missing phone label definition`);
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
      console.log(`stage s${step}-${lang}-${width}-direct`);
      const page = await browser.tab({ width, height, mobile: width !== 1440 });
      await openStep(page, step, lang, 'direct');
      let previous = null;
      for (let phase = 0; phase <= finals[step]; phase++) {
        const record = await capture(page, direct, phase);
        if (record && previous) check(record.signature !== previous.signature, `${record.name}: mechanism did not change`);
        if (record) previous = record;
      }
      await page.close();
      if (step > 1) {
        const previousEntry = { step, lang, width, height, entry: 'previous' };
        const prior = await browser.tab({ width, height, mobile: width !== 1440 });
        await openStep(prior, step, lang, 'previous');
        await capture(prior, previousEntry, finals[step]);
        await prior.close();
      }
      const reduced = await browser.tab({ width, height, mobile: width !== 1440, reducedMotion: true });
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
