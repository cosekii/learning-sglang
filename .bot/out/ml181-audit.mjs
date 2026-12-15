import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { launch, sleep } from '../../scripts/lib/browser.mjs';

const base = process.env.BASE || 'http://localhost:4878/learning-sglang';
const chapter = `${base}/ml-sys/ch/30-pipeline-microbatches/`;
const out = process.env.OUT || '.bot/out/ml181-audit';
const finalPhases = { 7: 3, 8: 4 };
mkdirSync(out, { recursive: true });
const browser = await launch({ port: 0 });
const failures = [];
const states = [];
const deepStates = [];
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
  const scale = svgRect.width / svg.viewBox.baseVal.width;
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
  const groups = (selector) => [...svg.querySelectorAll(selector)].filter(visible).map((el) => ({
    id: el.getAttribute('data-original-group') || el.getAttribute('data-smaller-group'),
    rows: Number(el.getAttribute('data-rows')), activation: Number(el.getAttribute('data-activation-mb')),
    fill: getComputedStyle(el).fill, bottom: el.getBoundingClientRect().bottom,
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
  const makespan = bars('[data-makespan-bar]', 'makespan'), bubble = bars('[data-bubble-bar]', 'bubble');
  const prefill = cells('[data-prefill-cell]');
  const decode = [...cells('[data-decode-current]'), ...cells('[data-decode-future]')];
  const groupVisible = (selector) => { const el = svg.querySelector(selector); return !!el && visible(el); };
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
    original, smaller, makespan, bubble, prefill, decode,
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
  checkShared(state, wanted, combo, name);
  for (const required of zh
    ? ['矩阵行 = 请求矩阵工作中的一行', '1 MB', '每次固定', 'microbatch', '交接 = S0→S1']
    : [mobile ? 'matrix row = one row of request work' : 'matrix row = one row of a request’s matrix work', '1 MB', 'fixed', 'microbatch', 'hand-off = S0→S1']) {
    check(state.texts.includes(required), `${name} p${wanted}: missing definition ${required}`);
  }
  check(!state.texts.includes('row = one request’s matrix work') && !state.texts.includes('一行 = 一个请求的矩阵工作'), `${name} p${wanted}: old request-as-row wording returned`);
  check(state.original.length === 4 && state.original.every((item) => item.rows === 8 && item.activation === 8), `${name} p${wanted}: original rows/activation changed ${JSON.stringify(state.original)}`);
  check(state.original.every((item) => item.fill !== 'rgb(0, 0, 0)'), `${name} p${wanted}: unresolved original colour`);
  check(!state.workVisible && !state.benefitVisible && !state.costVisible || wanted > 0, `${name} p0: comparison appeared early`);
  if (wanted === 0) check(state.smaller.length === 0, `${name} p0: smaller microbatches appeared early`);
  if (wanted >= 1) {
    check(state.smaller.length === 8 && state.smaller.every((item) => item.rows === 4 && item.activation === 4), `${name} p${wanted}: smaller rows/activation changed`);
    check(state.smaller.every((item) => item.fill !== 'rgb(0, 0, 0)'), `${name} p${wanted}: unresolved smaller colour`);
    check(state.workVisible, `${name} p${wanted}: work conservation missing`);
    const originalRows = state.original.reduce((sum, item) => sum + item.rows, 0);
    const smallerRows = state.smaller.reduce((sum, item) => sum + item.rows, 0);
    const originalBytes = state.original.reduce((sum, item) => sum + item.activation, 0);
    const smallerBytes = state.smaller.reduce((sum, item) => sum + item.activation, 0);
    check(originalRows === 32 && smallerRows === 32 && originalBytes === 32 && smallerBytes === 32, `${name} p${wanted}: work/bytes not conserved ${originalRows}/${smallerRows}/${originalBytes}/${smallerBytes}`);
    check(state.texts.includes('4×8') && state.texts.includes('8×4') && state.texts.includes('32'), `${name} p${wanted}: conservation arithmetic missing`);
  } else {
    check(!state.workVisible, `${name} p${wanted}: work conservation appeared early`);
  }
  if (wanted >= 2) {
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
    check(!state.benefitVisible, `${name} p${wanted}: benefit appeared early`);
  }
  if (wanted === 3) {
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

async function openChapter(page, lang) {
  await page.goto(base);
  await page.evaluate(`localStorage.setItem('lang', '${lang}'); localStorage.setItem('deep', '0')`);
}

try {
  for (const step of [7, 8]) for (const combo of combos) {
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
      const wantedPhases = entry === 'direct' ? Array.from({ length: finalPhases[step] + 1 }, (_, i) => i) : [0, finalPhases[step]];
      const signatures = [];
      for (const wanted of wantedPhases) {
        await waitFor(page, `document.querySelector('figure.viz')?.dataset.animationPhase === '${wanted}'`);
        await sleep(150);
        const state = await page.evaluate(probe);
        if (state.probeError) throw new Error(state.probeError);
        states.push({ name, entry, ...state });
        if (step === 7) checkStep7(state, wanted, combo, name);
        else checkStep8(state, wanted, combo, name);
        signatures.push([state.texts,
          ...state.smaller.map((item) => `${item.id}:${item.rows}:${item.activation}`),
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
  for (const step of [7, 8]) for (const combo of [combos[0], combos[4], combos[6]]) {
    const page = await browser.tab({ ...combo.tab, reducedMotion: true });
    const name = `s${step}-${combo.name}-reduced`;
    entries.add(name);
    await openChapter(page, combo.lang);
    await page.goto(`${chapter}?step=${step}`);
    await waitFor(page, `document.querySelector('figure.viz')?.dataset.animationPhase === '${finalPhases[step]}'`);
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
  for (const step of [7, 8]) for (const combo of combos) {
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
      ? combo.lang === 'zh' ? ['不是一个请求', '第一条带', '第二条带', '32 MB', '4.5t', '图外推导', 'c<t/8', '没有测出 c'] : ['not a whole request', 'first strip', 'second strip', '32 MB', '4.5t', 'Derived', 'c<t/8', 'No value of c is measured']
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
  failures, entries: entries.size, stageStates: states.length, reducedStates: 6, deepStates: deepStates.length,
  minFont: Math.min(...states.map((state) => state.minFont)),
  maxPhoneControlsBottom: Math.max(...phoneStates.map((state) => state.controlsBottom)),
  maxPhoneDocumentHeight: Math.max(...phoneStates.map((state) => state.documentHeight)),
  visibleStateChanges, visibleStateChecks,
  census: {
    M: 2, S: 0, F: 0, X: 0,
    meaning: 'M counts steps with object-level mechanism changes, not text-signature transitions.',
    evidenceByStep: {
      7: [
        'Eight smaller microbatch records appear with rows=4 and activation=4 MB; A=A1+A2 preserves total work.',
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
