import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { launch, sleep } from '../../scripts/lib/browser.mjs';

const base = process.env.BASE || 'http://localhost:4881/learning-sglang';
const chapter = `${base}/ml-sys/ch/10-int4-qat-rollout/`;
const out = process.env.OUT || '.bot/out/ml184-audit';
const mode = process.env.MODE || 'all';
const shots = process.env.SHOTS === '1';
const onlySteps = (process.env.STEPS || '2,5,6,7,8').split(',').map(Number);
const finalPhases = { 2: 4, 5: 4, 6: 10, 7: 11, 8: 4 };
const weightValues = ['0.35', '3.5', '4', '0.40', '0.05'];
const codes = [1, 4, 7, -7, -1, 0, 4, 6];
const unsigned = [9, 12, 15, 1, 7, 8, 12, 14];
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
  const records = [...svg.querySelectorAll('[data-weight-record]')].map((el) => ({
    record: el.getAttribute('data-weight-record'), field: el.getAttribute('data-weight-field'),
    value: el.getAttribute('data-weight-value'), bottom: el.getBoundingClientRect().bottom,
  }));
  const packRecords = [...svg.querySelectorAll('[data-pack-record]')].map((el) => ({
    id: el.getAttribute('data-pack-record'), signed: Number(el.getAttribute('data-signed-code')),
    unsigned: el.getAttribute('data-unsigned-field'), bottom: el.getBoundingClientRect().bottom,
  }));
  const packSlots = [...svg.querySelectorAll('[data-pack-slot]')].map((el) => ({
    slot: Number(el.getAttribute('data-pack-slot')), state: el.getAttribute('data-pack-state'),
    source: el.getAttribute('data-source-code'), bottom: el.getBoundingClientRect().bottom,
  }));
  const inputScales = [...svg.querySelectorAll('[data-input-scale]')].map((el) => el.getAttribute('data-input-scale'));
  const outputScales = [...svg.querySelectorAll('[data-output-position]')].map((el) => ({
    position: Number(el.getAttribute('data-output-position')), record: el.getAttribute('data-scale-record'),
    state: el.getAttribute('data-scale-state'), bottom: el.getBoundingClientRect().bottom,
  }));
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
    texts: texts.map((el) => el.textContent).join('|'),
    records, packRecords, packSlots, inputScales, outputScales,
    mechanismBelowFold: [...records, ...packRecords, ...packSlots, ...outputScales].map((item) => item.bottom).filter((bottom) => bottom > 844),
  };
} catch (error) { return { probeError: error.stack }; } })()`;

async function waitFor(page, expression, timeout = 20000) {
  const start = Date.now();
  while (Date.now() - start < timeout) {
    if (await page.evaluate(expression)) return;
    await sleep(50);
  }
  throw new Error(`Timed out: ${expression}`);
}

function checkShared(state, wanted, combo, name) {
  check(state.counter === `${String(state.step).padStart(2, '0')}/09`, `${name} p${wanted}: wrong counter ${state.counter}`);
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
  if (state.step === 2) {
    check(state.records.length === 5, `${name}: expected five W[1] fields`);
    state.records.forEach((record, i) => {
      check(record.record === 'W[1]' && record.value === (i <= wanted ? weightValues[i] : 'pending'), `${name} p${wanted}: wrong field ${record.field}=${record.value}`);
    });
    if (wanted === 4) check(state.texts.includes('0.35 ÷ 0.10 = 3.5') && state.texts.includes('|0.35 − 0.40| = 0.05'), `${name}: final round trip or error missing`);
  } else if (state.step === 5) {
    check(state.records.length === 3 && state.records.every((record) => record.record === 'W[1]'), `${name}: W[1] identity broken`);
    const expected = [['original', '0.35'], ['signed code', '4 ∈ [−8, 7]'], ['scale', '0.10']];
    state.records.forEach((record) => {
      const pair = expected.find(([field]) => field === record.field);
      const index = record.field === 'original' ? 0 : record.field === 'signed code' ? 2 : 3;
      check(pair && record.value === (wanted >= index ? pair[1] : 'pending'), `${name} p${wanted}: wrong ${record.field}=${record.value}`);
    });
  } else if (state.step === 6) {
    check(state.packRecords.length === 8 && state.packSlots.length === 8, `${name}: expected eight code records and slots`);
    state.packRecords.forEach((record, i) => {
      check(record.id === `q${i}` && record.signed === codes[i], `${name}: code identity changed at ${i}`);
      check(record.unsigned === (wanted >= 1 ? String(unsigned[i]) : 'pending'), `${name} p${wanted}: wrong unsigned field at q${i}: ${record.unsigned}`);
    });
    state.packSlots.forEach((slot, i) => {
      const expected = wanted >= 2 + i ? 'filled' : 'pending';
      check(slot.slot === i && slot.source === `q${i}` && slot.state === expected, `${name} p${wanted}: wrong slot ${i}: ${slot.state}`);
    });
    check(state.records.some((record) => record.record === 'W[1]'), `${name}: W[1] missing from packing`);
    if (wanted === 10) {
      const byteText = combo.tab.mobile
        ? combo.lang === 'zh' ? '4 槽 + scale = 18 字节' : '4 words + scale = 18 B'
        : combo.lang === 'zh' ? '4 个存储槽 × 4 字节 + 2 字节 scale = 18 字节' : '4 words × 4 B + 2 B scale = 18 B';
      check(state.texts.includes('0xEC871FC9') && state.texts.includes(byteText), `${name}: final word or group bytes missing`);
      check(state.packSlots.every((slot) => slot.state === 'filled'), `${name}: not all slots filled`);
    }
  } else if (state.step === 7) {
    check(state.inputScales.length === 64 && new Set(state.inputScales).size === 64, `${name}: input source set broken`);
    check(state.outputScales.length === 64, `${name}: expected 64 output positions`);
    state.outputScales.forEach((output) => {
      const i = Math.floor(output.position / 8), j = output.position % 8;
      check(output.record === `s${i + 8 * j}`, `${name}: wrong source at output ${output.position}: ${output.record}`);
      const expected = wanted >= 3 + i ? 'placed' : 'pending';
      check(output.state === expected, `${name} p${wanted}: wrong output ${output.position} state ${output.state}`);
    });
    if (wanted === 11) {
      check(new Set(state.outputScales.map((output) => output.record)).size === 64, `${name}: final output is not a permutation`);
      check(state.outputScales.every((output) => output.state === 'placed'), `${name}: output pending at final phase`);
      check(state.texts.includes('CONTINUE') || state.texts.includes('继续生成'), `${name}: continue missing at final phase`);
    } else {
      check(!state.texts.includes('CONTINUE') && !state.texts.includes('继续生成'), `${name} p${wanted}: generation resumed too early`);
    }
  } else if (state.step === 8) {
    check(state.records.length === 3 && state.records.every((record) => record.record === 'W[1]'), `${name}: W[1] compute identity broken`);
    const expected = [['packed field', 'u1 = 12'], ['signed code', '12 − 8 = 4'], ['restored', '4 × 0.10 = 0.40']];
    state.records.forEach((record, i) => {
      check(record.field === expected[i][0] && record.value === (wanted >= i ? expected[i][1] : 'pending'), `${name} p${wanted}: wrong ${record.field}=${record.value}`);
    });
    if (wanted === 4) check(state.texts.includes('|0.35 − 0.40| = 0.05'), `${name}: error missing at final phase`);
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
  if (mode !== 'deep') {
  for (const step of onlySteps) for (const combo of combos) {
    const finalText = new Map();
    for (const entry of ['direct', 'previous']) {
      const page = await browser.tab(combo.tab);
      const name = `s${step}-${combo.name}-${entry}`;
      console.log(name);
      entries.add(name);
      await openChapter(page, combo.lang);
      await page.goto(`${chapter}?step=${entry === 'direct' ? step : step - 1}`);
      await waitFor(page, `document.querySelector('figure.viz')?.dataset.animationStep === '${entry === 'direct' ? step - 1 : step - 2}'`);
      await sleep(400);
      if (entry === 'previous') await page.press('ArrowRight');
      await waitFor(page, `document.querySelector('figure.viz')?.dataset.animationStep === '${step - 1}'`);
      const wantedPhases = entry === 'direct' ? Array.from({ length: finalPhases[step] + 1 }, (_, i) => i) : [0, 1];
      const signatures = [];
      for (const wanted of wantedPhases) {
        await waitFor(page, `document.querySelector('figure.viz')?.dataset.animationPhase === '${wanted}'`);
        await sleep(120);
        const state = await page.evaluate(probe);
        if (state.probeError) throw new Error(state.probeError);
        states.push({ name, entry, ...state });
        checkStep(state, wanted, combo, name);
        signatures.push([
          state.texts,
          ...state.records.map((item) => `${item.record}:${item.field}:${item.value}`),
          ...state.packRecords.map((item) => `${item.id}:${item.unsigned}`),
          ...state.packSlots.map((item) => `${item.slot}:${item.state}`),
          ...state.outputScales.map((item) => `${item.position}:${item.state}`),
        ].join('|'));
        if (wanted === finalPhases[step]) {
          if (finalText.has(combo.name)) check(finalText.get(combo.name) === state.texts, `${name}: direct and previous final states differ`);
          finalText.set(combo.name, state.texts);
        }
        if (shots && entry === 'direct' && (combo.name === 'en-desktop' || combo.name === 'zh-390')) {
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
  for (const step of onlySteps) for (const combo of [combos[0], combos[1], combos[6]]) {
    const page = await browser.tab({ ...combo.tab, reducedMotion: true });
    const name = `s${step}-${combo.name}-reduced`;
    console.log(name);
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
    if (shots) writeFileSync(join(out, `${name}-p${finalPhases[step]}.png`), await page.screenshot());
    await page.close();
  }
  }
  if (mode !== 'stage') {
  for (const step of onlySteps) for (const combo of combos) {
    const page = await browser.tab({ ...combo.tab, reducedMotion: true });
    const name = `s${step}-${combo.name}-deep`;
    console.log(name);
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
    if (shots && (combo.name === 'en-desktop' || combo.name === 'zh-390')) writeFileSync(join(out, `${name}.png`), await page.screenshot());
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
      ? combo.lang === 'zh' ? ['同一条 W[1] 记录', '原值 0.35', '缩放值 3.5', '绝对误差 0.05'] : ['persistent W[1] record', 'original 0.35', 'scaled 3.5', 'absolute error 0.05']
      : step === 5
        ? combo.lang === 'zh' ? ['同一条 W[1] 记录', '有符号编码 4', 'BF16 scale 字段'] : ['same W[1] record', 'signed code 4', 'BF16 scale field']
        : step === 6
          ? ['0xEC871FC9', combo.lang === 'zh' ? '八条持续编码记录' : 'Eight persistent code records', combo.lang === 'zh' ? 'W[1] 是 q1' : 'W[1] is q1']
          : step === 7
            ? combo.lang === 'zh' ? ['64 个位置', '每个输出格接收一个输入格的身份', 's7, s15, s23, s31, s39, s47, s55, s63'] : ['all 64 positions', 'Each output cell receives the identity of one input cell', 's7, s15, s23, s31, s39, s47, s55, s63']
            : combo.lang === 'zh' ? ['W[1] 的打包字段', '绝对误差', '0.05'] : ['W[1]', 'absolute error', '0.05'];
    for (const text of required) check(deep.text.includes(text), `${name}: missing deep mechanism ${text}`);
    deepStates.push({ name, ...deep, text: undefined });
    await page.close();
  }
  }
} finally {
  await browser.close();
}

const phoneStates = states.filter((state) => /-360|-390|-430/.test(state.name));
const summary = {
  failures, entries: entries.size, stageStates: states.length, reducedStates: states.filter((state) => state.entry === 'reduced').length, deepStates: deepStates.length,
  minFont: states.length ? Math.min(...states.map((state) => state.minFont)) : null,
  maxPhoneControlsBottom: phoneStates.length ? Math.max(...phoneStates.map((state) => state.controlsBottom)) : null,
  maxPhoneDocumentHeight: phoneStates.length ? Math.max(...phoneStates.map((state) => state.documentHeight)) : null,
  visibleStateChanges, visibleStateChecks,
  census: {
    M: onlySteps.length, S: 0, F: 0, X: 0,
    meaning: 'M counts persistent records whose fields or positions change across mechanism phases.',
    evidenceByStep: {
      2: ['One W[1] record gains original, scaled, code, restored and error fields in place.'],
      5: ['The same W[1] gains its real-export signed code and BF16 scale.'],
      6: ['Eight code records gain unsigned fields, then fill eight slots in one 32-bit word.'],
      7: ['One 64-scale input array fills every Marlin output position row by row.'],
      8: ['W[1] keeps its packed field, signed code, restored weight and quantization error through BF16 multiplication.'],
    },
  },
};
writeFileSync(join(out, mode === 'all' ? 'report.json' : `report-${mode}-${onlySteps.join('-')}.json`), JSON.stringify({ ...summary, states, deepStates }, null, 2));
console.log(JSON.stringify(summary, null, 2));
process.exitCode = failures.length ? 1 : 0;
