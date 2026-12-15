import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { launch, sleep } from '../../scripts/lib/browser.mjs';

const base = process.env.BASE || 'http://localhost:4880/learning-sglang';
const chapter = `${base}/ml-sys/ch/09-fp8-rollout-training/`;
const out = process.env.OUT || '.bot/out/ml183-audit';
const finalPhases = { 2: 4, 3: 3, 4: 3, 5: 3 };
const expectedFields = ['3.2', '179.2', '176', '3.142857', '0.057143'];
mkdirSync(out, { recursive: true });
const browser = await launch({ port: 0 });
const failures = [];
const states = [];
const deepStates = [];
const entries = new Set();
let visibleStateChanges = 0;
let visibleStateChecks = 0;
const check = (condition, message) => { if (!condition) failures.push(message); };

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
  const fields = [...svg.querySelectorAll('[data-weight-record]')].map((el) => ({
    record: el.getAttribute('data-weight-record'), field: el.getAttribute('data-weight-field'),
    value: el.getAttribute('data-weight-value'), bottom: el.getBoundingClientRect().bottom,
  }));
  const tensors = [...svg.querySelectorAll('[data-tensor]')].filter(visible).map((el) => ({
    record: el.getAttribute('data-tensor'), value: el.getAttribute('data-tensor-state'), history: el.getAttribute('data-tensor-history'), bottom: el.getBoundingClientRect().bottom,
  }));
  const convergingLinks = [...svg.querySelectorAll('[data-converging-link]')].filter(visible).length;
  const caption = document.querySelector('.caption');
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
    texts: texts.map((el) => el.textContent).join('|'), fields, tensors, convergingLinks,
    mechanismBelowFold: [...fields, ...tensors].map((item) => item.bottom).filter((bottom) => bottom > 844),
  };
} catch (error) { return { probeError: error.stack }; } })()`;

async function waitFor(page, expression, timeout = 18000) {
  const start = Date.now();
  while (Date.now() - start < timeout) {
    if (await page.evaluate(expression)) return;
    await sleep(50);
  }
  throw new Error(`Timed out: ${expression}`);
}

function checkShared(state, wanted, combo, name) {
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
}

function checkStep(state, wanted, combo, name) {
  checkShared(state, wanted, combo, name);
  const zh = combo.lang === 'zh';
  if (state.step === 2) {
    check(state.fields.length === 5, `${name} p${wanted}: expected five persistent fields`);
    state.fields.forEach((field, i) => {
      check(field.record === 'W[1]' && field.value === (i <= wanted ? expectedFields[i] : 'pending'), `${name} p${wanted}: wrong ${field.field} value ${field.value}`);
    });
    check(new Set(state.fields.map((field) => field.record)).size === 1, `${name} p${wanted}: record identity changed`);
    check(state.texts.includes('W[1]') && state.texts.includes('8 ÷ 448 = 1/56'), `${name} p${wanted}: record or scale missing`);
    if (wanted === 4) {
      for (const text of zh ? ['原值', '缩放值', 'FP8 码', '还原值', '绝对误差'] : ['ORIGINAL', 'SCALED', 'FP8 CODE', 'RESTORED', combo.tab.mobile ? 'ABS ERROR' : 'ABSOLUTE ERROR']) {
        check(state.texts.includes(text), `${name}: missing final field ${text}`);
      }
    }
  } else {
    const expected = state.step === 3 ? ['BF16 3.2 · stored', 'FP8 176 · rollout']
      : state.step === 4 ? ['BF16 3.2 · training store', 'FP8 176 · multiply']
        : ['BF16 3.2 · training store', 'BF16 3.2 · handoff', 'FP8 176 · next rollout'];
    const expectedIndex = state.step === 5 ? Math.min(wanted, 2) : Math.min(wanted, 1);
    check(state.tensors.length === 1, `${name} p${wanted}: expected one rendered tensor, got ${state.tensors.length}`);
    const tensor = state.tensors[0];
    check(tensor?.record === 'W[1]' && tensor.value === expected[expectedIndex], `${name} p${wanted}: tensor did not change in place ${JSON.stringify(tensor)}`);
    if (wanted === finalPhases[state.step]) {
      const history = state.step === 5 ? 'BF16 3.2 → BF16 handoff 3.2 → FP8 176' : 'BF16 3.2 → FP8 176';
      check(tensor.history === history, `${name}: final history broken ${tensor.history}`);
      check(state.texts.includes('W[1]') && state.texts.includes('scale = 1/56'), `${name}: persistent record or scale missing`);
      if (state.step === 3) {
        check(state.texts.includes(zh ? 'rollout 前' : 'before rollout'), `${name}: before-rollout timing missing`);
        check(state.convergingLinks === 2, `${name}: expected two converging links, got ${state.convergingLinks}`);
      }
      if (state.step === 4) check(state.texts.includes('48 GB') && state.texts.includes(zh ? '前向' : 'forward') && state.texts.includes(zh ? '反向' : 'backward'), `${name}: training path missing`);
      if (state.step === 5) check(state.texts.includes(zh ? 'BF16 交接' : 'BF16 handoff') && state.texts.includes(zh ? '下次 rollout' : 'next rollout'), `${name}: export chain missing`);
    }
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
  for (const step of [2, 3, 4, 5]) for (const combo of combos) {
    const finalText = new Map();
    for (const entry of ['direct', 'previous']) {
      const page = await browser.tab(combo.tab);
      const name = `s${step}-${combo.name}-${entry}`;
      entries.add(name);
      await openChapter(page, combo.lang);
      await page.goto(`${chapter}?step=${entry === 'direct' ? step : step - 1}`);
      await waitFor(page, `document.querySelector('figure.viz')?.dataset.animationStep === '${entry === 'direct' ? step - 1 : step - 2}'`);
      await sleep(400);
      if (entry === 'previous') await page.press('ArrowRight');
      await waitFor(page, `document.querySelector('figure.viz')?.dataset.animationStep === '${step - 1}'`);
      const wantedPhases = entry === 'direct' ? Array.from({ length: finalPhases[step] + 1 }, (_, i) => i) : [0, finalPhases[step]];
      const signatures = [];
      for (const wanted of wantedPhases) {
        await waitFor(page, `document.querySelector('figure.viz')?.dataset.animationPhase === '${wanted}'`);
        await sleep(120);
        const state = await page.evaluate(probe);
        if (state.probeError) throw new Error(state.probeError);
        states.push({ name, entry, ...state });
        checkStep(state, wanted, combo, name);
        signatures.push([state.texts, ...state.fields.map((item) => `${item.record}:${item.field}:${item.value}`), ...state.tensors.map((item) => `${item.record}:${item.value}`)].join('|'));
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
  for (const step of [2, 3, 4, 5]) for (const combo of [combos[0], combos[1], combos[6]]) {
    const page = await browser.tab({ ...combo.tab, reducedMotion: true });
    const name = `s${step}-${combo.name}-reduced`;
    entries.add(name);
    await openChapter(page, combo.lang);
    await page.goto(`${chapter}?step=${step}`);
    await waitFor(page, `document.querySelector('figure.viz')?.dataset.animationPhase === '${finalPhases[step]}'`);
    const state = await page.evaluate(probe);
    states.push({ name, entry: 'reduced', ...state });
    checkStep(state, finalPhases[step], combo, name);
    const ordinary = states.find((candidate) => candidate.name === `s${step}-${combo.name}-direct` && candidate.phase === finalPhases[step]);
    const withoutLoops = (text = '') => text.replace(/^(loops|循环)\|/, '');
    check(ordinary && withoutLoops(ordinary.texts) === withoutLoops(state.texts), `${name}: reduced final mechanism differs`);
    writeFileSync(join(out, `${name}-p${finalPhases[step]}.png`), await page.screenshot());
    await page.close();
  }
  for (const step of [2, 3, 4, 5]) for (const combo of combos) {
    const page = await browser.tab(combo.tab);
    const name = `s${step}-${combo.name}-deep`;
    await openChapter(page, combo.lang);
    await page.goto(`${chapter}?step=${step}`);
    await waitFor(page, `document.querySelector('figure.viz')?.dataset.animationPhase === '${finalPhases[step]}'`);
    await page.evaluate(`(() => { const b = document.querySelector('button.deep'); if (b?.getAttribute('aria-expanded') !== 'true') b.click(); })()`);
    await sleep(250);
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
    await sleep(150);
    deep.escapeReturnedFocus = await page.evaluate(`document.activeElement === document.querySelector('button.deep')`);
    check(deep.expanded === 'true' && deep.open && deep.heading.includes(combo.lang === 'zh' ? `第 ${step} 步` : `Step ${step}`), `${name}: wrong drawer state ${deep.heading}`);
    check(deep.bodyOverflow <= 1 && deep.pageOverflow <= 1 && deep.katexErrors === 0 && !deep.rawMath && deep.wide.length === 0, `${name}: drawer rendering failed ${JSON.stringify({ ...deep, text: undefined })}`);
    check(deep.focusInside && deep.focusContainedAfterTabs && deep.escapeReturnedFocus && deep.modal, `${name}: drawer focus or modal state failed`);
    check(!deep.captionClipped && (combo.tab.mobile || deep.minStageFont >= 10), `${name}: open-drawer stage failed font ${deep.minStageFont}`);
    const required = step === 2
      ? combo.lang === 'zh' ? ['同一条 W[1] 记录', '原值 3.2', '缩放值 179.2', 'FP8 码 176', '绝对误差 0.057143'] : ['persistent W[1] record', 'original 3.2', 'scaled 179.2', 'FP8 code 176', 'absolute error 0.057143']
      : step === 3
        ? combo.lang === 'zh' ? ['同一个 W[1]', 'BF16 3.2', 'FP8 码 176', '后续 RL 更新走第 5 步'] : ['same W[1]', 'BF16 3.2', 'FP8 code 176', 'Later RL updates follow Step 5']
        : step === 4
          ? combo.lang === 'zh' ? ['不开启 --fp8-param-gather', 'BF16 3.2', '乘法输入字段', '48 GB'] : ['leaves --fp8-param-gather off', 'training-storage field holding BF16 3.2', 'multiply-input field', '48 GB']
          : combo.lang === 'zh' ? ['W[1] = BF16 3.2 → BF16 交接 3.2 → FP8 176', '下次 rollout'] : ['W[1] = BF16 3.2 → BF16 handoff 3.2 → FP8 176', 'next-rollout field'];
    for (const text of required) check(deep.text.includes(text), `${name}: missing deep mechanism ${text}`);
    deepStates.push({ name, ...deep, text: undefined });
    await page.close();
  }
} finally {
  await browser.close();
}

const phoneStates = states.filter((state) => /-360|-390|-430/.test(state.name));
const summary = {
  failures, entries: entries.size, stageStates: states.length, reducedStates: 12, deepStates: deepStates.length,
  minFont: Math.min(...states.map((state) => state.minFont)),
  maxPhoneControlsBottom: Math.max(...phoneStates.map((state) => state.controlsBottom)),
  maxPhoneDocumentHeight: Math.max(...phoneStates.map((state) => state.documentHeight)),
  visibleStateChanges, visibleStateChecks,
  census: {
    M: 4, S: 0, F: 0, X: 0,
    meaning: 'M counts persistent records whose fields or representations change across mechanism phases.',
    evidenceByStep: {
      2: ['One W[1] record changes pending fields to 3.2, 179.2, 176, 3.142857, and 0.057143 in place.'],
      3: ['The W[1] initial-weight record carries BF16 3.2 → FP8 176 with scale 1/56 into rollout.'],
      4: ['The same W[1] appears as BF16 3.2 in training storage, then FP8 176 for matrix multiplication.'],
      5: ['The same W[1] crosses BF16 storage, the BF16 handoff, and FP8 176 for the next rollout.'],
    },
  },
};
writeFileSync(join(out, 'report.json'), JSON.stringify({ ...summary, states, deepStates }, null, 2));
console.log(JSON.stringify(summary, null, 2));
process.exitCode = failures.length ? 1 : 0;
