import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { launch, sleep } from '../../scripts/lib/browser.mjs';

const base = process.env.BASE || 'http://localhost:5003/learning-sglang';
const chapter = `${base}/ml-sys/ch/30-pipeline-microbatches/`;
const out = process.env.OUT || '.bot/out/ml260-split-audit';
const finalPhases = { 6: 3, 7: 11, 8: 4 };
const selectedSteps = process.env.STEP ? [Number(process.env.STEP)] : [7, 8];
mkdirSync(out, { recursive: true });
const browser = await launch({ port: 0 });
const failures = [];
const states = [];
const deepStates = [];
const seamStates = [];
const entries = new Set();
let visibleStateChanges = 0;
let visibleStateChecks = 0;
const check = (condition, message) => { if (!condition) failures.push(message); };
const near = (actual, expected) => Math.abs(actual - expected) < 0.001;

const probe = `(() => { try {
  const fig = document.querySelector('figure.viz');
  const svg = fig.querySelector('svg');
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
  const svgRect = svg.getBoundingClientRect();
  const scale = Math.min(svgRect.width / svg.viewBox.baseVal.width, svgRect.height / svg.viewBox.baseVal.height);
  const offsetY = (svgRect.height - svg.viewBox.baseVal.height * scale) / 2;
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
  const groups = (selector) => [...svg.querySelectorAll(selector)].filter(visible).map((el) => {
    const rect = el.getBoundingClientRect();
    return {
      id: el.getAttribute('data-original-group') || el.getAttribute('data-smaller-group'),
      splitFor: el.getAttribute('data-split-for'), pieceState: el.getAttribute('data-piece-state'),
      rows: Number(el.getAttribute('data-rows')), activation: Number(el.getAttribute('data-activation-mb')),
      fill: getComputedStyle(el).fill, bottom: rect.bottom, viewY: (rect.top - svgRect.top - offsetY) / scale,
    };
  });
  const handoffs = (selector, kind) => [...svg.querySelectorAll(selector)].filter(visible).map((el) => ({
    id: el.getAttribute('data-original-handoff') || el.getAttribute('data-smaller-handoff'), kind,
  }));
  const scheduleCells = (selector) => [...svg.querySelectorAll(selector)].filter(visible).map((el) => ({
    state: el.getAttribute('data-state'), width: el.width.baseVal.value, height: el.height.baseVal.value,
  }));
  const bars = (selector, kind) => [...svg.querySelectorAll(selector)].filter(visible).map((el) => ({
    kind, name: el.getAttribute('data-' + kind + '-bar'), time: Number(el.getAttribute('data-time')),
    scale: Number(el.getAttribute('data-scale')), width: el.width.baseVal.value,
    fill: getComputedStyle(el).fill, bottom: el.getBoundingClientRect().bottom,
  }));
  const cells = (selector) => [...svg.querySelectorAll(selector)].filter(visible).map((el) => ({
    id: el.getAttribute('data-prefill-cell') || (el.hasAttribute('data-decode-current') ? 'current' : 'future'),
    state: el.getAttribute('data-state'), fill: getComputedStyle(el).fill, stroke: getComputedStyle(el).stroke,
    value: el.hasAttribute('data-decode-future') ? el.nextElementSibling?.textContent || '' : '',
    bottom: el.getBoundingClientRect().bottom,
  }));
  const caption = document.querySelector('.caption');
  const original = groups('[data-original-group]'), smaller = groups('[data-smaller-group]');
  const originalHandoffs = handoffs('[data-original-handoff]', 'original'), smallerHandoffs = handoffs('[data-smaller-handoff]', 'smaller');
  const equalCells = scheduleCells('[data-equal-cell]'), unequalCells = scheduleCells('[data-unequal-cell]');
  const makespan = bars('[data-makespan-bar]', 'makespan'), bubble = bars('[data-bubble-bar]', 'bubble');
  const prefill = cells('[data-prefill-cell]');
  const decode = [...cells('[data-decode-current]'), ...cells('[data-decode-future]')];
  const groupVisible = (selector) => { const el = svg.querySelector(selector); return !!el && visible(el); };
  const visibleText = (selector) => { const el = svg.querySelector(selector); return el && visible(el) ? el.textContent : ''; };
  const keyBottoms = [...original, ...smaller, ...makespan, ...bubble, ...prefill, ...decode].map((item) => item.bottom);
  for (const selector of ['[data-work-conservation]', '[data-benefit]', '[data-cost]']) {
    const group = svg.querySelector(selector);
    if (group && visible(group)) keyBottoms.push(...[...group.querySelectorAll('text,rect')].filter(visible).map((el) => el.getBoundingClientRect().bottom));
  }
  return {
    step: Number(fig.dataset.animationStep) + 1,
    phase: Number(fig.dataset.animationPhase),
    counter: document.querySelector('.counter')?.textContent?.replaceAll(' ', ''),
    language: document.documentElement.dataset.lang,
    aria: svg.getAttribute('aria-label'),
    caption: caption?.textContent?.trim() ?? '',
    captionTop: caption?.getBoundingClientRect().top ?? -1,
    captionClipped: caption ? caption.scrollHeight > caption.clientHeight + 1 : true,
    controlsBottom: document.querySelector('.controls')?.getBoundingClientRect().bottom ?? -1,
    documentHeight: document.documentElement.scrollHeight,
    svgHeight: svgRect.height,
    pageOverflow: document.documentElement.scrollWidth - innerWidth,
    minFont, outsidePairs, overlapPairs,
    texts: texts.map((el) => el.textContent).join('|'),
    original, smaller, originalHandoffs, smallerHandoffs, equalCells, unequalCells, makespan, bubble, prefill, decode,
    originalHeader: visibleText('[data-original-header]'), splitNote: visibleText('[data-split-note]'), splitSummary: visibleText('[data-split-summary]'), handoffAccount: visibleText('[data-handoff-account]'), step6Handoff: visibleText('[data-step6-handoff]'),
    workVisible: groupVisible('[data-work-conservation]'), benefitVisible: groupVisible('[data-benefit]'), costVisible: groupVisible('[data-cost]'),
    mechanismBelowFold: keyBottoms.filter((bottom) => bottom > 844),
  };
} catch (error) { return { probeError: error.stack }; } })()`;

async function waitFor(page, expression, timeout = 18000) {
  const start = Date.now();
  while (Date.now() - start < timeout) {
    if (await page.evaluate(expression)) return;
    await sleep(80);
  }
  throw new Error(`Timed out: ${expression}`);
}

function checkShared(state, wanted, combo, name) {
  const finalPhase = finalPhases[state.step];
  check(state.counter === `${String(state.step).padStart(2, '0')}/08`, `${name} p${wanted}: wrong counter ${state.counter}`);
  check(state.phase === wanted, `${name}: wrong phase ${state.phase}, wanted ${wanted}`);
  check(state.language === combo.lang && state.aria === state.caption, `${name} p${wanted}: language or ARIA mismatch`);
  check(!state.captionClipped && state.pageOverflow <= 1, `${name} p${wanted}: caption or page overflow`);
  check(state.minFont >= 10, `${name} p${wanted}: font ${state.minFont}`);
  check(state.outsidePairs.length === 0 && state.overlapPairs.length === 0, `${name} p${wanted}: outside=${state.outsidePairs.join(',')} overlaps=${state.overlapPairs.join(',')}`);
  check(!state.texts.includes('NaN') && !state.texts.includes('undefined'), `${name} p${wanted}: unresolved value`);
  if (combo.tab.mobile) {
    check(state.controlsBottom > 0 && state.controlsBottom <= 844, `${name} p${wanted}: controls bottom ${state.controlsBottom}`);
    check(state.captionTop > 0 && state.captionTop < 844, `${name} p${wanted}: caption top ${state.captionTop}`);
    check(state.mechanismBelowFold.length === 0, `${name} p${wanted}: mechanism below fold ${state.mechanismBelowFold.join(',')}`);
  } else {
    check(state.controlsBottom > 0 && state.controlsBottom <= 900, `${name} p${wanted}: desktop controls bottom ${state.controlsBottom}`);
  }
  return finalPhase;
}

function checkStep7(state, wanted, combo, name) {
  const zh = combo.lang === 'zh';
  const mobile = combo.tab.mobile;
  const compare = 9, benefit = 10, cost = 11;
  const groups = ['A', 'B', 'C', 'D'];
  const active = wanted >= 1 && wanted < compare ? Math.floor((wanted - 1) / 2) : -1;
  const delivered = Math.min(Math.floor(wanted / 2), 4);
  const split = Math.min(Math.ceil(wanted / 2), 4);
  checkShared(state, wanted, combo, name);
  for (const required of zh
    ? ['矩阵行 = 请求矩阵工作中的一行', '1 MB', '每次固定', 'microbatch', mobile ? '交接：microbatch S0→S1' : '交接 = S0→S1']
    : [mobile ? 'matrix row = one row of request work' : 'matrix row = one row of a request’s matrix work', '1 MB', 'fixed', 'microbatch', mobile ? 'hand-off: microbatch S0→S1' : 'hand-off = S0→S1']) {
    check(state.texts.includes(required), `${name} p${wanted}: missing definition ${required}`);
  }
  check(!state.texts.includes('row = one request’s matrix work') && !state.texts.includes('一行 = 一个请求的矩阵工作'), `${name} p${wanted}: old request-as-row wording returned`);
  check(state.original.length === 4 && state.original.every((item) => item.rows === 8 && item.activation === 8), `${name} p${wanted}: original rows/activation changed ${JSON.stringify(state.original)}`);
  check(state.original.every((item) => item.fill !== 'rgb(0, 0, 0)'), `${name} p${wanted}: unresolved original colour`);
  check(state.smaller.length === split * 2, `${name} p${wanted}: expected ${split * 2} visible pieces, got ${state.smaller.length}`);
  check(state.smaller.every((item) => item.rows === 4 && item.activation === 4 && item.fill !== 'rgb(0, 0, 0)'), `${name} p${wanted}: smaller rows/activation/colour changed`);
  if (mobile) {
    check(state.originalHeader.includes(zh ? '原 4 次交接' : 'original 4 hand-offs'), `${name} p${wanted}: original hand-off count is not qualified: ${state.originalHeader}`);
    check(!state.originalHeader.includes(zh ? '· 交接 4 次' : '· 4 hand-offs'), `${name} p${wanted}: unlabeled live-looking hand-off count returned: ${state.originalHeader}`);
  }

  for (let i = 0; i < groups.length; i++) {
    const group = groups[i];
    const pieces = state.smaller.filter((item) => item.splitFor === group);
    const shouldBeSplit = wanted >= 1 + i * 2;
    const shouldBeDelivered = wanted >= 2 + i * 2;
    check(pieces.length === (shouldBeSplit ? 2 : 0), `${name} p${wanted}: wrong ${group} piece count ${pieces.length}`);
    for (const piece of pieces) {
      check(piece.pieceState === (shouldBeDelivered ? 'delivered' : 'split-at-original'), `${name} p${wanted}: wrong ${piece.id} state ${piece.pieceState}`);
      const expectedY = shouldBeDelivered ? (mobile ? 170 : 345) : (mobile ? 106 : 175);
      check(Math.abs(piece.viewY - expectedY) < 0.02, `${name} p${wanted}: ${piece.id} did not ${shouldBeDelivered ? 'move S0→S1' : 'split at the original position'}: y=${piece.viewY}, expected=${expectedY}`);
    }
  }
  const expectedOriginalHandoffs = wanted >= compare ? 4 : 4 - delivered;
  const expectedSmallerHandoffs = wanted >= compare ? 8 : delivered * 2;
  check(state.originalHandoffs.length === expectedOriginalHandoffs && state.smallerHandoffs.length === expectedSmallerHandoffs, `${name} p${wanted}: hand-off objects ${state.originalHandoffs.length}+${state.smallerHandoffs.length}, expected ${expectedOriginalHandoffs}+${expectedSmallerHandoffs}`);

  if (active >= 0) {
    const group = groups[active];
    check(state.splitNote.startsWith(`${group}:`), `${name} p${wanted}: split note does not identify ${group}: ${state.splitNote}`);
    check(state.splitNote.includes(zh ? '4+4=8 行' : '4+4=8 rows') || state.splitNote.includes(zh ? '4 + 4 = 8 行' : '4 + 4 = 8 rows'), `${name} p${wanted}: four-row split arithmetic missing`);
    check(state.splitNote.includes('8 MB'), `${name} p${wanted}: per-group activation conservation missing`);
    if (mobile) check(state.splitNote.includes(zh ? `交接 ${4 + delivered} 次` : `hand-offs ${4 + delivered}`), `${name} p${wanted}: live hand-off count missing`);
    check(!state.splitSummary, `${name} p${wanted}: final split summary appeared during ${group}`);
  } else {
    check(!state.splitNote, `${name} p${wanted}: stale split note ${state.splitNote}`);
  }
  if (!mobile) {
    if (wanted === 0) check(state.handoffAccount.includes(zh ? '4 次边界交接' : '4 boundary deliveries'), `${name} p0: original hand-off account missing`);
    if (wanted >= 1 && wanted < compare) {
      const expected = zh
        ? `${4 - delivered} 份原 microbatch + ${delivered * 2} 份小份 = ${4 + delivered} 次交接`
        : `${4 - delivered} original + ${delivered * 2} smaller = ${4 + delivered} hand-offs`;
      check(state.handoffAccount.includes(expected), `${name} p${wanted}: wrong live account ${state.handoffAccount}; expected ${expected}`);
    }
    if (wanted >= compare) check(state.handoffAccount.includes(zh ? '原 4 次 → 小份 8 次交接' : '4 original → 8 smaller deliveries'), `${name} p${wanted}: before/after hand-off account missing`);
  }
  if (wanted >= compare) {
    const summary = zh
      ? mobile ? '每组 4+4=8 行' : '每组 4 + 4 = 8 行'
      : mobile ? '4+4=8 rows/original' : '4 + 4 = 8 per original';
    check(state.splitSummary.includes(summary), `${name} p${wanted}: final per-original split arithmetic missing`);
    check(state.workVisible, `${name} p${wanted}: work conservation missing`);
    const originalRows = state.original.reduce((sum, item) => sum + item.rows, 0);
    const smallerRows = state.smaller.reduce((sum, item) => sum + item.rows, 0);
    const originalBytes = state.original.reduce((sum, item) => sum + item.activation, 0);
    const smallerBytes = state.smaller.reduce((sum, item) => sum + item.activation, 0);
    check(originalRows === 32 && smallerRows === 32 && originalBytes === 32 && smallerBytes === 32, `${name} p${wanted}: work/bytes not conserved ${originalRows}/${smallerRows}/${originalBytes}/${smallerBytes}`);
    check(state.texts.includes('4×8') && state.texts.includes('8×4') && state.texts.includes('32'), `${name} p${wanted}: conservation arithmetic missing`);
  } else {
    check(!state.workVisible && !state.splitSummary, `${name} p${wanted}: completed comparison appeared early`);
  }
  if (wanted >= benefit) {
    check(state.benefitVisible, `${name} p${wanted}: benefit missing`);
    check(state.texts.includes(zh ? (mobile ? '工作 8t' : '两边有效计算都是 8t') : mobile ? '8t work' : 'useful compute = 8t in both'), `${name} p${wanted}: useful compute missing`);
    if (mobile) {
      check(state.texts.includes(zh ? '气泡 2t→1t · 整批 5t→4.5t · 工作 8t' : '2t→1t bubble · 5t→4.5t batch · 8t work'), `${name} p${wanted}: phone benefit arithmetic missing`);
      check(state.makespan.length === 0 && state.bubble.length === 0, `${name} p${wanted}: phone bars should collapse to arithmetic`);
    } else {
      for (const [kind, expected] of [['makespan', { original: 5, smaller: 4.5 }], ['bubble', { original: 2, smaller: 1 }]]) {
        const items = state[kind];
        check(items.length === 2, `${name} p${wanted}: ${kind} bars missing`);
        for (const item of items) {
          check(near(item.time, expected[item.name]) && item.scale === 50 && near(item.width, item.time * 50), `${name} p${wanted}: wrong ${kind} scale ${JSON.stringify(item)}`);
          check(item.fill !== 'rgb(0, 0, 0)', `${name} p${wanted}: unresolved ${kind} colour`);
        }
      }
    }
  } else {
    check(!state.benefitVisible, `${name} p${wanted}: benefit appeared before every split and delivery`);
  }
  if (wanted === cost) {
    check(state.costVisible, `${name}: cost missing`);
    check(state.texts.includes(zh ? (mobile ? '矩阵行/份 8→4' : '每份矩阵行数 8 → 4') : mobile ? 'rows/job 8→4' : 'matrix rows/job 8 → 4'), `${name}: matrix work cost missing`);
    check(state.texts.includes(zh ? (mobile ? '固定成本 4c→8c' : '固定交接 4 → 8') : mobile ? 'fixed cost 4c→8c' : 'fixed hand-offs 4 → 8'), `${name}: fixed hand-off cost missing`);
    if (!mobile) check(state.texts.includes('5t') && state.texts.includes('4c') && state.texts.includes('4.5t') && state.texts.includes('8c'), `${name}: total cost model missing`);
    check(state.texts.includes(zh ? '哪些已有工作能组成 microbatch？' : 'Which existing work can become a microbatch?'), `${name}: next-step question missing`);
  } else {
    check(!state.costVisible, `${name} p${wanted}: cost appeared early`);
  }
}

function checkStep8(state, wanted, combo, name) {
  const zh = combo.lang === 'zh';
  const mobile = combo.tab.mobile;
  checkShared(state, wanted, combo, name);
  check(state.caption.includes(zh ? '填入和收尾会留下空格' : 'fill and drain leave idle cells'), `${name} p${wanted}: fill/drain caption anchor missing`);
  for (const required of zh
    ? ['下一个 token 依赖当前 token', 'PREFILL · 一个已有 prompt', '每个已有分块 = 一个 microbatch']
    : [mobile ? 'next token needs the current token' : 'the next token depends on the current one', 'PREFILL · one existing prompt', 'each existing chunk = one microbatch']) {
    check(state.texts.includes(required), `${name} p${wanted}: missing definition ${required}`);
  }
  if (wanted === 0) check(!state.texts.includes(zh ? 't1 可以前进' : 't1 can advance'), `${name} p0: decode advanced early`);
  if (wanted >= 1) check(state.texts.includes(zh ? 't1 可以前进' : 't1 can advance'), `${name} p${wanted}: t1 advancement missing`);
  if (wanted >= 2) check(state.texts.includes(zh ? (mobile ? 't2 尚未生成' : 't2 = 尚未生成') : 't2 = not generated'), `${name} p${wanted}: future-token boundary missing`);
  if (wanted >= 3) {
    check(state.prefill.length === 10 && state.prefill.filter((cell) => cell.state === 'compute').length === 8, `${name}: prefill schedule changed`);
    for (const chunk of ['p1', 'p2', 'p3', 'p4']) check(state.texts.includes(chunk), `${name}: missing ${chunk}`);
  }
  if (wanted === 4) {
    const tradeoff = mobile
      ? zh ? '分块更小：气泡时间更少，交接更多' : 'smaller chunks: less bubble time, more hand-offs'
      : zh ? '剩余气泡 = 填入和收尾的空闲格 · 更小分块增加交接' : 'remaining bubbles = fill and drain idle cells · smaller chunks add hand-offs';
    check(state.texts.includes(tradeoff), `${name}: Step 7 trade-off or bubble anchor missing from close`);
    if (!mobile) check(state.texts.includes(zh ? 'PP 按层拆分 · microbatch 重叠已有工作' : 'PP splits layers · microbatches overlap existing work'), `${name}: chapter mechanism close missing`);
  }
}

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
const activeCombos = process.env.COMBO ? combos.filter((combo) => combo.name === process.env.COMBO) : combos;

async function openChapter(page, lang) {
  await page.goto(base);
  await page.evaluate(`localStorage.setItem('lang', '${lang}'); localStorage.setItem('deep', '0')`);
}

try {
  for (const step of selectedSteps) for (const combo of activeCombos) {
    const finalText = new Map();
    for (const entry of ['direct', 'previous']) {
      const page = await browser.tab(combo.tab);
      const name = `s${step}-${combo.name}-${entry}`;
      entries.add(name);
      await openChapter(page, combo.lang);
      await page.goto(`${chapter}?step=${entry === 'direct' ? step : step - 1}`);
      await waitFor(page, `document.querySelector('figure.viz')?.dataset.animationStep === '${entry === 'direct' ? step - 1 : step - 2}'`);
      if (entry === 'previous') await page.press('ArrowRight');
      await waitFor(page, `document.querySelector('figure.viz')?.dataset.animationStep === '${step - 1}'`);
      const wantedPhases = Array.from({ length: finalPhases[step] + 1 }, (_, i) => i);
      const signatures = [];
      for (const wanted of wantedPhases) {
        await waitFor(page, `document.querySelector('figure.viz')?.dataset.animationPhase === '${wanted}'`);
        await sleep(step === 7 ? 550 : 150);
        const state = await page.evaluate(probe);
        if (state.probeError) throw new Error(state.probeError);
        states.push({ name, entry, ...state });
        if (step === 7) checkStep7(state, wanted, combo, name);
        else checkStep8(state, wanted, combo, name);
        signatures.push([state.texts,
          ...state.smaller.map((item) => `${item.id}:${item.rows}:${item.activation}:${item.pieceState}:${item.viewY}`),
          ...state.originalHandoffs.map((item) => `original:${item.id}`),
          ...state.smallerHandoffs.map((item) => `smaller:${item.id}`),
          ...state.makespan.map((item) => `${item.name}:${item.time}:${item.width}`),
          ...state.bubble.map((item) => `${item.name}:${item.time}:${item.width}`),
          ...state.prefill.map((item) => `${item.id}:${item.state}:${item.fill}`),
          ...state.decode.map((item) => `${item.id}:${item.fill}:${item.stroke}:${item.value}`),
        ].join('|'));
        if (wanted === finalPhases[step]) {
          if (finalText.has(combo.name)) check(finalText.get(combo.name) === state.texts, `${name}: direct and previous final states differ`);
          finalText.set(combo.name, state.texts);
        }
        if (entry === 'direct' && (combo.name === 'en-desktop' || combo.name === 'zh-390')) {
          writeFileSync(join(out, `${name}-p${wanted}.png`), await page.screenshot());
        }
      }
      for (let i = 1; i < signatures.length; i++) {
        visibleStateChecks++;
        const changed = signatures[i] !== signatures[i - 1];
        check(changed, `${name}: visible state change ${i} did not advance`);
        if (changed) visibleStateChanges++;
      }
      await page.close();
    }
  }
  for (const step of selectedSteps) for (const combo of [combos[0], combos[4], combos[6]].filter((candidate) => activeCombos.includes(candidate))) {
    const page = await browser.tab({ ...combo.tab, reducedMotion: true });
    const name = `s${step}-${combo.name}-reduced`;
    entries.add(name);
    await openChapter(page, combo.lang);
    await page.goto(`${chapter}?step=${step}`);
    await waitFor(page, `document.querySelector('figure.viz')?.dataset.animationPhase === '${finalPhases[step]}'`);
    await sleep(900);
    const state = await page.evaluate(probe);
    states.push({ name, entry: 'reduced', ...state });
    if (step === 7) checkStep7(state, finalPhases[step], combo, name);
    else checkStep8(state, finalPhases[step], combo, name);
    const ordinary = states.find((candidate) => candidate.name === `s${step}-${combo.name}-direct` && candidate.phase === finalPhases[step]);
    const withoutLoops = (text = '') => text.replace(/^(loops|循环)\|/, '');
    check(ordinary && withoutLoops(ordinary.texts) === withoutLoops(state.texts), `${name}: reduced final mechanism differs`);
    writeFileSync(join(out, `${name}-p${finalPhases[step]}.png`), await page.screenshot());
    await page.close();
  }
  for (const combo of activeCombos) {
    const page = await browser.tab(combo.tab);
    const name = `seam-${combo.name}`;
    entries.add(name);
    await openChapter(page, combo.lang);
    await page.goto(`${chapter}?step=6`);
    await waitFor(page, `document.querySelector('figure.viz')?.dataset.animationPhase === '3'`);
    await sleep(150);
    const before = await page.evaluate(probe);
    checkShared(before, 3, combo, `${name}-step6`);
    check(before.texts.includes(combo.lang === 'zh' ? '同样 A、B 两组' : combo.tab.mobile ? 'Same groups A, B' : 'Same groups A and B'), `${name}-step6: unequal-stage A/B example missing`);
    check(before.step6Handoff.includes(combo.lang === 'zh' ? '第 5 步' : 'Step 5'), `${name}-step6: reset to Step 5 is not named`);
    check(before.step6Handoff.includes('A–D') && before.step6Handoff.includes(combo.lang === 'zh' ? '每段一片' : 'equal'), `${name}-step6: A–D or equal-stage reset missing: ${before.step6Handoff}`);
    check(before.equalCells.length === 6 && before.unequalCells.length === 10, `${name}-step6: equal/unequal grid records missing`);
    const cellWidths = new Set([...before.equalCells, ...before.unequalCells].map((cell) => cell.width));
    check(cellWidths.size === 1 && cellWidths.has(combo.tab.mobile ? 18 : 44), `${name}-step6: grids do not share one cell width: ${[...cellWidths]}`);
    if (combo.name === 'en-desktop' || combo.name === 'zh-390') writeFileSync(join(out, `${name}-step6.png`), await page.screenshot());
    await page.press('ArrowRight');
    await waitFor(page, `document.querySelector('figure.viz')?.dataset.animationStep === '6' && document.querySelector('figure.viz')?.dataset.animationPhase === '0'`);
    const after = await page.evaluate(probe);
    checkStep7(after, 0, combo, `${name}-step7`);
    check(after.original.map((item) => item.id).join('') === 'ABCD' && after.smaller.length === 0, `${name}-step7: Step 5's four original groups were not restored`);
    states.push({ name: `${name}-step6`, entry: 'seam', ...before }, { name: `${name}-step7`, entry: 'seam', ...after });
    seamStates.push({ name, step6Handoff: before.step6Handoff, originalGroups: after.original.map((item) => item.id), smallerCount: after.smaller.length });
    if (combo.name === 'en-desktop' || combo.name === 'zh-390') {
      writeFileSync(join(out, `${name}-step7.png`), await page.screenshot());
    }
    await page.close();
  }
  for (const step of selectedSteps) for (const combo of activeCombos) {
    const page = await browser.tab(combo.tab);
    const name = `s${step}-${combo.name}-deep`;
    await openChapter(page, combo.lang);
    await page.goto(`${chapter}?step=${step}`);
    await waitFor(page, `document.querySelector('figure.viz')?.dataset.animationPhase === '${finalPhases[step]}'`);
    await page.evaluate(`(() => { const b = document.querySelector('button.deep'); if (b?.getAttribute('aria-expanded') !== 'true') b.click(); })()`);
    await sleep(300);
    const deep = await page.evaluate(`(() => {
      const body = document.querySelector('.deep-body'), panel = document.querySelector('#deep-panel');
      const bodyRect = body.getBoundingClientRect();
      const fig = document.querySelector('figure.viz'), svg = fig.querySelector('svg');
      const bounds = svg.getBoundingClientRect();
      const scale = Math.min(bounds.width / svg.viewBox.baseVal.width, bounds.height / svg.viewBox.baseVal.height);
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
    if (combo.name === 'en-desktop' || combo.name === 'zh-390') writeFileSync(join(out, `${name}.png`), await page.screenshot());
    for (let i = 0; i < 8; i++) await page.press('Tab');
    deep.focusContainedAfterTabs = await page.evaluate(`document.querySelector('#deep-panel')?.contains(document.activeElement) || false`);
    await page.press('Escape');
    await sleep(200);
    deep.escapeReturnedFocus = await page.evaluate(`document.activeElement === document.querySelector('button.deep')`);
    check(deep.expanded === 'true' && deep.open && deep.heading.includes(combo.lang === 'zh' ? `第 ${step} 步` : `Step ${step}`), `${name}: wrong drawer state ${deep.heading}`);
    check(deep.bodyOverflow <= 1 && deep.pageOverflow <= 1 && deep.katexErrors === 0 && !deep.rawMath && deep.wide.length === 0, `${name}: drawer rendering failed ${JSON.stringify({ ...deep, text: undefined })}`);
    check(deep.focusInside && deep.focusContainedAfterTabs && deep.escapeReturnedFocus && deep.modal, `${name}: drawer focus or modal state failed`);
    check(!deep.captionClipped && (combo.tab.mobile || deep.minStageFont >= 10), `${name}: open-drawer stage failed font ${deep.minStageFont}`);
    const required = step === 7
      ? combo.lang === 'zh' ? ['不是一个请求', 'A 原来的位置', '4→5→6→7→8', '前后两种方案', '四组都拆分并交接后', '32 MB', '4.5t', '图外推导', 'c<t/8', '没有测出 c'] : ['not a whole request', 'A in that same position', '4→5→6→7→8', 'before-and-after alternatives', 'only after all four splits and deliveries', '32 MB', '4.5t', 'Derived', 'c<t/8', 'No value of c is measured']
      : combo.lang === 'zh' ? ['填入和收尾留下的空闲格', '更小分块增加交接', '没有新增分块大小', '实测延迟'] : ['idle cells left by fill and drain', 'smaller chunks add hand-offs', 'No new chunk size', 'measured latency'];
    for (const text of required) check(deep.text.includes(text), `${name}: missing deep mechanism ${text}`);
    deepStates.push({ name, ...deep, text: undefined });
    await page.close();
  }
} finally {
  await browser.close();
}

const phoneStates = states.filter((state) => /-360|-390|-430/.test(state.name));
const summary = {
  failures, entries: entries.size, stageStates: states.length, reducedStates: states.filter((state) => state.entry === 'reduced').length, deepStates: deepStates.length, seamStates: seamStates.length,
  minFont: Math.min(...states.map((state) => state.minFont)),
  maxPhoneControlsBottom: Math.max(...phoneStates.map((state) => state.controlsBottom)),
  maxPhoneDocumentHeight: Math.max(...phoneStates.map((state) => state.documentHeight)),
  visibleStateChanges, visibleStateChecks,
  census: {
    M: 2, S: 0, F: 0, X: 0,
    meaning: 'M counts steps with object-level mechanism changes, not text-signature transitions.',
    evidenceByStep: {
      7: [
        'A1/A2 appear at A’s original y=175 (106 on phones), then the same records move to y=345 (170) as S0→S1 deliveries; B/C/D repeat in order.',
        'Hand-off objects and live arithmetic advance 4→5→6→7→8 before the completed 32-row/32-MB comparison. Benefit waits for phase 10 and cost for phase 11.',
        'Desktop makespan/bubble objects expose time and width (5t/250, 4.5t/225, 2t/100, 1t/50), then cost records expose 4c→8c.',
      ],
      8: [
        'The current-token rect changes fill/stroke and the future-token value changes from t2 to ?.',
        'Prefill cell records expose eight compute states and two fill/drain idle states.',
      ],
    },
  },
};
writeFileSync(join(out, 'report.json'), JSON.stringify({ ...summary, states, deepStates }, null, 2));
console.log(JSON.stringify(summary, null, 2));
process.exitCode = failures.length ? 1 : 0;
