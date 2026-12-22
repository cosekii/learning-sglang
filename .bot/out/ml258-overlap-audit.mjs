import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { launch, sleep } from '../../scripts/lib/browser.mjs';

const base = process.env.BASE || 'http://localhost:5001/learning-sglang';
const out = process.env.OUT || '.bot/out/ml258-overlap-audit';
const wantedSteps = (process.env.STEPS || '7').split(',').map(Number);
const negative = process.env.NEGATIVE === '1';
const configs = {
  7: {
    finalPhase: 6,
    clocks: { 2: 1, 3: 5, 4: 8, 5: 9, 6: 10 },
    states: {
      2: ['running', 'running', 'waiting', 'waiting'],
      3: ['running', 'done', 'waiting', 'waiting'],
      4: ['done', 'done', 'running', 'waiting'],
      5: ['done', 'done', 'done', 'running'],
      6: ['done', 'done', 'done', 'done'],
    },
    scale: 30,
    phoneScale: 14,
    total: 10,
  },
  8: {
    finalPhase: 7,
    clocks: { 2: 1, 3: 8, 4: 10, 5: 12, 6: 13, 7: 14 },
    states: {
      2: ['running', 'running', 'waiting', 'waiting'],
      3: ['done', 'running', 'waiting', 'waiting'],
      4: ['done', 'running', 'waiting', 'waiting'],
      5: ['done', 'done', 'running', 'waiting'],
      6: ['done', 'done', 'done', 'running'],
      7: ['done', 'done', 'done', 'done'],
    },
    scale: 22,
    phoneScale: 10,
    total: 14,
  },
};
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
let mechanismChanges = 0, mechanismChecks = 0, seamChecks = 0;
const check = (condition, message) => { if (!condition) failures.push(message); };
const probe = `(() => { try {
  const fig = document.querySelector('figure.viz'), svg = fig.querySelector('svg');
  const visible = (el) => {
    if (!el) return false;
    let opacity = 1;
    for (let node = el; node; node = node.parentElement) {
      const style = getComputedStyle(node);
      if (style.display === 'none' || style.visibility === 'hidden') return false;
      opacity *= Number(style.opacity);
    }
    return opacity > 0.05;
  };
  const texts = [...svg.querySelectorAll('text')].filter((el) => visible(el) && el.getBoundingClientRect().width && !el.classList.contains('loops'));
  const svgRect = svg.getBoundingClientRect(), scale = svgRect.width / svg.viewBox.baseVal.width;
  const boxes = texts.map((el) => el.getBoundingClientRect());
  let minFont = Infinity;
  const overlapPairs = [], outsidePairs = [];
  texts.forEach((el, i) => {
    minFont = Math.min(minFont, parseFloat(getComputedStyle(el).fontSize) * scale);
    const a = boxes[i];
    if (a.left < svgRect.left - 1 || a.right > svgRect.right + 1 || a.top < svgRect.top - 1 || a.bottom > svgRect.bottom + 1) outsidePairs.push(el.textContent);
    for (let j = i + 1; j < boxes.length; j++) {
      const b = boxes[j];
      if (a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1) overlapPairs.push(texts[i].textContent + ' <-> ' + texts[j].textContent);
    }
  });
  const operations = Object.fromEntries(['G','M','A','S'].map((id) => {
    const el = svg.querySelector('[data-overlap="' + id + '"],[data-long-overlap="' + id + '"]');
    return [id, el && visible(el) ? { state: el.dataset.state, width: Number(el.getAttribute('width')) } : null];
  }));
  const playhead = svg.querySelector('[data-playhead]');
  const exposed = svg.querySelector('[data-exposed-mask]');
  const caption = document.querySelector('.caption');
  return {
    step: Number(fig.dataset.animationStep) + 1, phase: Number(fig.dataset.animationPhase),
    counter: document.querySelector('.counter')?.textContent?.replaceAll(' ', ''),
    language: document.documentElement.dataset.lang, aria: svg.getAttribute('aria-label'),
    caption: caption?.textContent?.trim() || '', captionTop: caption?.getBoundingClientRect().top ?? -1,
    captionClipped: caption ? caption.scrollHeight > caption.clientHeight + 1 : true,
    controlsBottom: document.querySelector('.controls')?.getBoundingClientRect().bottom ?? -1,
    documentHeight: document.documentElement.scrollHeight, pageOverflow: document.documentElement.scrollWidth - innerWidth,
    minFont, outsidePairs, overlapPairs, operations,
    clock: playhead ? Number(playhead.dataset.clockMs) : null,
    playheadX: playhead ? Number(playhead.getAttribute('x1')) : null,
    exposedWidth: exposed && visible(exposed) ? Number(exposed.getAttribute('width')) : null,
    results: [...svg.querySelectorAll('[data-results]')].filter(visible).map((el) => el.dataset.results),
    exposedTexts: texts.filter((el) => /^(exposed|露出)\\s*=/.test(el.textContent) || /^\\+/.test(el.textContent)).map((el) => el.textContent),
    status: Object.fromEntries(['G','M','A','S'].map((id) => [id, svg.querySelector('[data-overlap-status="' + id + '"],[data-long-overlap-status="' + id + '"]')?.textContent || ''])),
    texts: texts.map((el) => el.textContent).join('|'),
  };
} catch (error) { return { probeError: error.stack }; } })()`;
async function waitFor(page, expression, timeout = 30000) {
  const start = Date.now();
  while (Date.now() - start < timeout) {
    if (await page.evaluate(expression)) return;
    await sleep(50);
  }
  throw new Error('Timed out: ' + expression);
}
async function openBase(page, lang) {
  await page.goto(base);
  await page.evaluate(`localStorage.setItem('lang', '${lang}'); localStorage.setItem('deep', '0')`);
}
function checkState(state, wanted, combo, name) {
  const config = configs[state.step];
  check(!!config && wantedSteps.includes(state.step), name + ': wrong step ' + state.step);
  check(state.counter === String(state.step).padStart(2, '0') + '/08', name + ': wrong counter ' + state.counter);
  check(state.phase === wanted, name + ': wrong phase ' + state.phase + ', wanted ' + wanted);
  check(state.language === combo.lang && state.aria === state.caption, name + ': language or ARIA mismatch');
  check(!state.captionClipped && state.pageOverflow <= 1, name + ': caption or page overflow');
  check(state.minFont >= 10, name + ': font ' + state.minFont);
  check(state.outsidePairs.length === 0 && state.overlapPairs.length === 0, name + ': outside=' + state.outsidePairs.join(',') + ' overlaps=' + state.overlapPairs.join(','));
  check(!state.texts.includes('NaN') && !state.texts.includes('undefined'), name + ': unresolved value');
  if (combo.tab.mobile) check(state.controlsBottom <= 844 && state.controlsBottom > state.captionTop, name + ': controls below first screen ' + state.controlsBottom);
  const expectResults = negative && state.step === 8 && wanted === 4 ? true : wanted === config.finalPhase;
  check(state.results.includes('step-' + state.step) === expectResults, name + ': results visibility ' + state.results.join(',') + ', wanted ' + expectResults);
  if (wanted < 2) return;
  const expectedStates = config.states[wanted];
  check(state.clock === config.clocks[wanted], name + ': clock ' + state.clock + ', wanted ' + config.clocks[wanted]);
  ['G','M','A','S'].forEach((id, i) => {
    const expected = negative && state.step === 8 && wanted === 4 && id === 'A' ? 'done' : expectedStates[i];
    check(state.operations[id]?.state === expected, name + ': ' + id + ' state ' + state.operations[id]?.state + ', wanted ' + expected);
  });
  const scale = combo.tab.mobile ? config.phoneScale : config.scale;
  const expectedX = (combo.tab.mobile ? 65 : 170) + config.clocks[wanted] * scale;
  check(Math.abs(state.playheadX - expectedX) < 0.01, name + ': playhead x ' + state.playheadX + ', wanted ' + expectedX);
  if (state.step === 8) {
    const exposedMs = Math.max(0, Math.min(config.clocks[wanted], 12) - 8);
    const expectedExposed = exposedMs * scale;
    check(Math.abs(state.exposedWidth - expectedExposed) < 0.01, name + ': exposed width ' + state.exposedWidth + ', wanted ' + expectedExposed);
    check(state.exposedTexts.every((text) => text.endsWith('= ' + exposedMs + ' ms') || text === '+' + exposedMs + ' ms'), name + ': conflicting exposed text ' + state.exposedTexts.join(' | ') + ', wanted only ' + exposedMs + ' ms');
    check(wanted >= 3 || state.exposedTexts.length === 0, name + ': exposed text appeared before 8 ms');
    check(wanted < 3 || state.exposedTexts.length > 0, name + ': live exposed value missing');
  }
  if (wanted === config.finalPhase) {
    check(Math.abs(state.operations.G.width - 8 * scale) < 0.01, name + ': final G width');
    check(Math.abs(state.operations.S.width - scale) < 0.01, name + ': final S width');
    const applyCause = state.step === 7 ? (combo.lang === 'zh' ? '两者 8 ms 就绪' : 'both ready 8') : (combo.lang === 'zh' ? 'mask 未就绪' : 'mask not ready');
    check(state.status.A.includes(applyCause), name + ': final apply cause missing');
  }
}
try {
  for (const step of wantedSteps) for (const combo of combos) {
    const config = configs[step], url = base + '/ml-sys/ch/26-constraint-decoding/';
    const finalText = new Map();
    for (const entry of ['direct', 'previous']) {
      const page = await browser.tab(combo.tab), name = 's' + step + '-' + combo.name + '-' + entry;
      entries.add(name);
      await openBase(page, combo.lang);
      if (entry === 'direct') await page.goto(url + '?step=' + step);
      else {
        await page.goto(url + '?step=' + (step - 1));
        await waitFor(page, `document.querySelector('figure.viz')?.dataset.animationStep === '${step - 2}'`);
        await page.press('ArrowRight');
      }
      await waitFor(page, `document.querySelector('figure.viz')?.dataset.animationStep === '${step - 1}'`);
      const phases = entry === 'direct' ? Array.from({ length: config.finalPhase + 1 }, (_, i) => i) : [2, 4, config.finalPhase];
      const signatures = [];
      for (const wanted of phases) {
        await waitFor(page, `document.querySelector('figure.viz')?.dataset.animationPhase === '${wanted}'`);
        await sleep(450);
        const state = await page.evaluate(probe);
        if (state.probeError) throw new Error(state.probeError);
        states.push({ name, entry, ...state });
        checkState(state, wanted, combo, name);
        signatures.push(JSON.stringify({ operations: state.operations, clock: state.clock, playheadX: state.playheadX, exposedWidth: state.exposedWidth, status: state.status }));
        if (wanted === config.finalPhase) {
          if (finalText.has(combo.name)) check(finalText.get(combo.name) === state.texts, name + ': direct and previous final states differ');
          finalText.set(combo.name, state.texts);
        }
        if (entry === 'direct' && (combo.name === 'en-desktop' || combo.name === 'zh-390')) writeFileSync(join(out, name + '-p' + wanted + '.png'), await page.screenshot());
      }
      for (let i = 1; i < signatures.length; i++) {
        if (entry === 'direct' && i < 2) continue;
        mechanismChecks++;
        const changed = signatures[i] !== signatures[i - 1];
        check(changed, name + ': mechanism state did not advance at ' + i);
        if (changed) mechanismChanges++;
      }
      await page.close();
    }
  }
  if (wantedSteps.includes(7) && wantedSteps.includes(8)) for (const combo of combos) {
    const seven = states.find((state) => state.name === 's7-' + combo.name + '-direct' && state.phase === 4);
    const eight = states.find((state) => state.name === 's8-' + combo.name + '-direct' && state.phase === 3);
    check(seven?.clock === 8 && eight?.clock === 8, combo.name + ': seam clocks differ');
    check(seven?.operations.A.state === 'running' && eight?.operations.A.state === 'waiting', combo.name + ': 8 ms apply dependency was conflated');
    check(eight?.status.A.includes(combo.lang === 'zh' ? 'mask 未就绪' : 'mask not ready'), combo.name + ': 8 ms mask wait is missing');
    seamChecks++;
  }
  for (const step of wantedSteps) for (const combo of [combos[0], combos[1], combos[6]]) {
    const config = configs[step], page = await browser.tab({ ...combo.tab, reducedMotion: true });
    const name = 's' + step + '-' + combo.name + '-reduced';
    entries.add(name);
    await openBase(page, combo.lang);
    await page.goto(base + '/ml-sys/ch/26-constraint-decoding/?step=' + step);
    await waitFor(page, `document.querySelector('figure.viz')?.dataset.animationPhase === '${config.finalPhase}'`);
    const state = await page.evaluate(probe);
    states.push({ name, entry: 'reduced', ...state });
    checkState(state, config.finalPhase, combo, name);
    const ordinary = states.find((candidate) => candidate.name === 's' + step + '-' + combo.name + '-direct' && candidate.phase === config.finalPhase);
    const withoutLoops = (text = '') => text.replace(/^(loops|循环)\|/, '');
    check(ordinary && withoutLoops(ordinary.texts) === withoutLoops(state.texts), name + ': reduced final mechanism differs');
    await page.close();
  }
  for (const step of wantedSteps) for (const combo of combos) {
    const config = configs[step], page = await browser.tab(combo.tab), name = 's' + step + '-' + combo.name + '-deep';
    await openBase(page, combo.lang);
    await page.goto(base + '/ml-sys/ch/26-constraint-decoding/?step=' + step);
    await waitFor(page, `document.querySelector('figure.viz')?.dataset.animationPhase === '${config.finalPhase}'`);
    await page.evaluate(`(() => { const b = document.querySelector('button.deep'); if (b?.getAttribute('aria-expanded') !== 'true') b.click(); })()`);
    await sleep(250);
    const deep = await page.evaluate(`(() => {
      const body = document.querySelector('.deep-body'), panel = document.querySelector('#deep-panel');
      const bodyRect = body.getBoundingClientRect(), svg = document.querySelector('figure.viz svg');
      const scale = svg.getBoundingClientRect().width / svg.viewBox.baseVal.width;
      const fonts = [...svg.querySelectorAll('text')].filter((el) => el.getBoundingClientRect().width).map((el) => parseFloat(getComputedStyle(el).fontSize) * scale);
      return {
        expanded: document.querySelector('button.deep')?.getAttribute('aria-expanded'), open: !!panel?.open,
        heading: body.querySelector('h2')?.textContent.trim() || '', text: body.textContent.replace(/\s+/g, ' ').trim(),
        bodyOverflow: body.scrollWidth - body.clientWidth, pageOverflow: document.documentElement.scrollWidth - innerWidth,
        katexErrors: body.querySelectorAll('.katex-error').length, rawMath: body.textContent.includes('$$'),
        focusInside: panel?.contains(document.activeElement) || false, modal: panel?.matches(':modal') || false,
        minStageFont: Math.min(...fonts), captionClipped: document.querySelector('.caption').scrollHeight > document.querySelector('.caption').clientHeight + 1,
        wide: [...body.querySelectorAll('table,.katex-display')].filter((el) => !el.closest('.katex-mathml')).map((el) => ({ right: el.getBoundingClientRect().right - bodyRect.right, scroll: el.scrollWidth - el.clientWidth })).filter((item) => item.right > 1 || item.scroll > 1),
      };
    })()`);
    for (let i = 0; i < 8; i++) await page.press('Tab');
    deep.focusContainedAfterTabs = await page.evaluate(`document.querySelector('#deep-panel')?.contains(document.activeElement) || false`);
    await page.press('Escape');
    await sleep(150);
    deep.escapeReturnedFocus = await page.evaluate(`document.activeElement === document.querySelector('button.deep')`);
    check(deep.expanded === 'true' && deep.open && deep.heading.includes(combo.lang === 'zh' ? '第 ' + step + ' 步' : 'Step ' + step), name + ': wrong drawer');
    check(deep.bodyOverflow <= 1 && deep.pageOverflow <= 1 && deep.katexErrors === 0 && !deep.rawMath && deep.wide.length === 0, name + ': drawer rendering failed');
    check(deep.focusInside && deep.focusContainedAfterTabs && deep.escapeReturnedFocus && deep.modal, name + ': drawer focus failed');
    check(!deep.captionClipped && (combo.tab.mobile || deep.minStageFont >= 10), name + ': open-drawer stage failed');
    const required = step === 7
      ? combo.lang === 'zh' ? ['播放头', '8–9', '9–10'] : ['playhead', '8 to 9', '9 to 10']
      : combo.lang === 'zh' ? ['播放头', '8–12', '12–13', '13–14'] : ['playhead', '8–12', '12–13', '13–14'];
    for (const text of required) check(deep.text.includes(text), name + ': missing deep mechanism ' + text);
    deepStates.push({ name, ...deep, text: undefined });
    await page.close();
  }
} finally {
  await browser.close();
}
const phoneStates = states.filter((state) => /-360|-390|-430/.test(state.name));
const summary = {
  failures, entries: entries.size, stageStates: states.length,
  reducedStates: states.filter((state) => state.entry === 'reduced').length,
  deepStates: deepStates.length, mechanismChanges, mechanismChecks, seamChecks,
  minFont: Math.min(...states.map((state) => state.minFont)),
  maxPhoneControlsBottom: Math.max(...phoneStates.map((state) => state.controlsBottom)),
  maxPhoneDocumentHeight: Math.max(...phoneStates.map((state) => state.documentHeight)),
};
writeFileSync(join(out, 'report.json'), JSON.stringify({ summary, states, deepStates }, null, 2));
console.log(JSON.stringify(summary, null, 2));
if (failures.length) process.exit(1);
