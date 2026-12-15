import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { launch, sleep } from '../../scripts/lib/browser.mjs';
const D = { blockSize: 4, candidateTokens: ['A', 'EOS', 'B', 'C'] };
const U = [1, 3, 0, 2];
const F = [
  { candidateTokens: ['A', 'EOS', 'B', 'C'], confidence: [0.72, 0.91, 0.63, 0.84] },
  { candidateTokens: ['A', 'EOS', 'D', 'C'], confidence: [0.76, -Infinity, 0.69, 0.84] },
  { candidateTokens: ['A', 'EOS', 'B', 'C'], confidence: [0.72, -Infinity, 0.66, -Infinity] },
  { candidateTokens: ['A', 'EOS', 'B', 'C'], confidence: [-Infinity, -Infinity, 0.63, -Infinity] },
];

const base = process.env.BASE || 'http://localhost:4886/learning-sglang';
const out = process.env.OUT || '.bot/out/ml189-audit';
const chapterUrl = `${base}/ml-sys/ch/33-block-diffusion/`;
const configs = [
  { step: 1, finalPhase: 10, stride: 2 },
  { step: 5, finalPhase: 12, stride: 3 },
];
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
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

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
  const ids = (name) => [...svg.querySelectorAll('[data-' + name + '-position]')].map((el) => Number(el.getAttribute('data-' + name + '-position'))).sort((a, b) => a - b);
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
    selected: ids('selected'), revealed: ids('revealed'),
    cards: [...svg.querySelectorAll('[data-selection-card]')].filter(visible).map((el) => ({ index: Number(el.dataset.selectionCard), state: el.dataset.selectionState, text: el.parentElement.textContent })),
    surviving: [...svg.querySelectorAll('[data-surviving-candidate]')].filter(visible).map((el) => ({ index: Number(el.dataset.survivingCandidate), candidate: el.textContent, confidence: el.parentElement.querySelector('[data-surviving-confidence]')?.textContent })),
    texts: texts.map((el) => el.textContent).join('|'),
  };
} catch (error) { return { probeError: error.stack }; } })()`;

async function waitFor(page, expression, timeout = 30000) {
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
function expectedState(step, phase, stride) {
  return {
    selected: U.filter((_, rank) => phase === rank * stride + 1).sort((a, b) => a - b),
    revealed: U.filter((_, rank) => phase >= rank * stride + 2).sort((a, b) => a - b),
  };
}
function checkState(state, wanted, combo, name, config) {
  const { step, stride, finalPhase } = config;
  check(state.step === step, `${name}: wrong step ${state.step}`);
  check(state.counter === `0${step}/07`, `${name}: wrong counter ${state.counter}`);
  check(state.phase === wanted, `${name}: wrong phase ${state.phase}, wanted ${wanted}`);
  check(state.language === combo.lang && state.aria === state.caption, `${name}: language or ARIA mismatch`);
  check(!state.captionClipped && state.pageOverflow <= 1, `${name}: caption or page overflow`);
  check(state.minFont >= 10, `${name}: font ${state.minFont}`);
  check(state.outsidePairs.length === 0 && state.overlapPairs.length === 0, `${name}: outside=${state.outsidePairs.join(',')} overlaps=${state.overlapPairs.join(',')}`);
  check(!state.texts.includes('NaN') && !state.texts.includes('undefined'), `${name}: unresolved value`);
  check(!state.texts.toLowerCase().includes('random'), `${name}: selection was mislabeled random`);

  const expected = expectedState(step, wanted, stride);
  check(same(state.selected, expected.selected), `${name}: selected ${state.selected} wanted ${expected.selected}`);
  check(same(state.revealed, expected.revealed), `${name}: revealed ${state.revealed} wanted ${expected.revealed}`);
  check(state.selected.every((index) => !state.revealed.includes(index)), `${name}: one position is selected and revealed`);
  for (const card of state.cards) {
    const wantedState = expected.selected.includes(card.index) ? 'selected' : expected.revealed.includes(card.index) ? 'revealed' : 'masked';
    check(card.state === wantedState, `${name}: p${card.index} state ${card.state} wanted ${wantedState}`);
    if (wantedState === 'selected') check(card.text.includes('mask_id') && card.text.includes(combo.lang === 'zh' ? '已选' : 'selected'), `${name}: selected p${card.index} was written early`);
    if (wantedState === 'revealed') check(card.text.includes(D.candidateTokens[card.index]) && !card.text.includes('mask_id'), `${name}: revealed p${card.index} lost its candidate`);
  }
  if (step === 5) {
    const forward = F[Math.min(Math.floor(wanted / 3), F.length - 1)];
    for (const row of state.surviving) {
      check(!expected.revealed.includes(row.index), `${name}: revealed p${row.index} remains a candidate`);
      check(row.candidate === `candidate ${forward.candidateTokens[row.index]}`, `${name}: wrong surviving candidate p${row.index}: ${row.candidate}`);
      check(row.confidence === forward.confidence[row.index].toFixed(2), `${name}: wrong surviving confidence p${row.index}: ${row.confidence}`);
    }
  }
  if (wanted !== finalPhase) return;
  check(state.revealed.length === D.blockSize && state.selected.length === 0, `${name}: final selection is incomplete`);
  if (step === 1) {
    const required = combo.lang === 'zh' ? ['4 + 1 = 5 次前向', '最终前向 · 完整块'] : ['4 + 1 = 5 forwards', 'final forward · completed block'];
    for (const text of required) check(state.texts.includes(text), `${name}: missing ${text}`);
  } else {
    const required = combo.lang === 'zh' ? ['选择顺序 · p1 → p3 → p0 → p2', '按位置排列的块是 A、EOS、B、C。', '退出后续 topk'] : ['selection order · p1 → p3 → p0 → p2', 'The block by position is A, EOS, B, C.', 'out of later topk'];
    for (const text of required) check(state.texts.includes(text), `${name}: missing ${text}`);
  }
}
async function checkDeep(page, combo, name, config) {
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
  check(deep.expanded === 'true' && deep.open && deep.heading.includes(combo.lang === 'zh' ? `第 ${config.step} 步` : `Step ${config.step}`), `${name}: wrong drawer state ${deep.heading}`);
  check(deep.bodyOverflow <= 1 && deep.pageOverflow <= 1 && deep.katexErrors === 0 && !deep.rawMath && deep.wide.length === 0, `${name}: drawer rendering failed`);
  check(deep.focusInside && deep.focusContainedAfterTabs && deep.escapeReturnedFocus && deep.modal, `${name}: drawer focus or modal state failed`);
  check(!deep.captionClipped && deep.minStageFont >= 10, `${name}: open-drawer stage failed font ${deep.minStageFont}`);
  for (const text of ['selected', 'revealed', 'mask_id']) check(deep.text.includes(text), `${name}: missing deep state ${text}`);
  if (config.step === 5) check(deep.text.includes('forward_batch.input_ids'), `${name}: missing persistent input record`);
  deepStates.push({ name, ...deep, text: undefined });
}

try {
  for (const config of (process.env.SMOKE ? [configs[1]] : configs)) for (const combo of (process.env.SMOKE ? [combos[0]] : combos)) {
    const finalText = new Map();
    for (const entry of ['direct', 'previous']) {
      const page = await browser.tab(combo.tab), name = `s${config.step}-${combo.name}-${entry}`;
      entries.add(name);
      await openBase(page, combo.lang);
      if (entry === 'direct') await page.goto(`${chapterUrl}?step=${config.step}`);
      else {
        const startStep = config.step === 1 ? 2 : config.step - 1;
        await page.goto(`${chapterUrl}?step=${startStep}`);
        await waitFor(page, `document.querySelector('figure.viz')?.dataset.animationStep === '${startStep - 1}'`);
        await sleep(500);
        await page.press(config.step === 1 ? 'ArrowLeft' : 'ArrowRight');
      }
      await waitFor(page, `document.querySelector('figure.viz')?.dataset.animationStep === '${config.step - 1}'`);
      const wantedPhases = entry === 'direct' ? Array.from({ length: config.finalPhase + 1 }, (_, i) => i) : [0, config.finalPhase];
      const signatures = [];
      for (const wanted of wantedPhases) {
        await waitFor(page, `document.querySelector('figure.viz')?.dataset.animationPhase === '${wanted}'`);
        await sleep(500);
        const state = await page.evaluate(probe);
        if (state.probeError) throw new Error(state.probeError);
        states.push({ name, entry, ...state });
        checkState(state, wanted, combo, name, config);
        signatures.push(JSON.stringify({ selected: state.selected, revealed: state.revealed, cards: state.cards, surviving: state.surviving, texts: state.texts }));
        if (wanted === config.finalPhase) {
          if (finalText.has(combo.name)) check(finalText.get(combo.name) === state.texts, `${name}: direct and previous final states differ`);
          finalText.set(combo.name, state.texts);
          if (entry === 'direct') await checkDeep(page, combo, `${name}-deep`, config);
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
  if (!process.env.SMOKE) for (const config of configs) for (const combo of [combos[0], combos[1], combos[6]]) {
    const page = await browser.tab({ ...combo.tab, reducedMotion: true });
    const name = `s${config.step}-${combo.name}-reduced`;
    entries.add(name);
    await openBase(page, combo.lang);
    await page.goto(`${chapterUrl}?step=${config.step}`);
    await waitFor(page, `document.querySelector('figure.viz')?.dataset.animationPhase === '${config.finalPhase}'`);
    const state = await page.evaluate(probe);
    states.push({ name, entry: 'reduced', ...state });
    checkState(state, config.finalPhase, combo, name, config);
    const ordinary = states.find((candidate) => candidate.name === `s${config.step}-${combo.name}-direct` && candidate.phase === config.finalPhase);
    const withoutLoops = (text = '') => text.replace(/^(loops|循环)\|/, '');
    check(ordinary && withoutLoops(ordinary.texts) === withoutLoops(state.texts), `${name}: reduced final mechanism differs`);
    await page.close();
  }
} finally {
  await browser.close();
}

const phoneStates = states.filter((state) => /-360|-390|-430/.test(state.name));
const summary = {
  failures, entries: entries.size, stageStates: states.length, reducedStates: 6, deepStates: deepStates.length,
  minFont: Math.min(...states.map((state) => state.minFont)),
  maxPhoneControlsBottom: Math.max(...phoneStates.map((state) => state.controlsBottom)),
  maxPhoneDocumentHeight: Math.max(...phoneStates.map((state) => state.documentHeight)),
  visibleStateChanges, visibleStateChecks,
  census: {
    M: 2, S: 0, F: 0, X: 0,
    meaning: 'Both steps keep one persistent position record: selected retains mask_id, then revealed writes the candidate and leaves later choices. Step 5 also recomputes only surviving candidates.',
    evidenceByStep: {
      1: ['p1, p3, p0 and p2 each pass through selected → revealed before the final forward.'],
      5: ['The same order persists across four forwards; revealed positions leave topk and surviving values change on the next forward.'],
    },
  },
};
writeFileSync(join(out, 'report.json'), JSON.stringify({ ...summary, states, deepStates }, null, 2));
console.log(JSON.stringify(summary, null, 2));
process.exitCode = failures.length ? 1 : 0;
