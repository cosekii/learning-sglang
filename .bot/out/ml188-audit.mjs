import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { launch, sleep } from '../../scripts/lib/browser.mjs';

const base = process.env.BASE || 'http://localhost:4885/learning-sglang';
const out = process.env.OUT || '.bot/out/ml188-audit';
const chapterUrl = `${base}/ml-sys/ch/33-block-diffusion/`;
const finalPhases = { 2: 8, 7: 5 };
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
    texts: texts.map((el) => el.textContent).join('|'),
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
async function openBase(page, lang) {
  await page.goto(base);
  await page.evaluate(`localStorage.setItem('lang', '${lang}'); localStorage.setItem('deep', '0')`);
}
function checkState(state, wanted, combo, name, step) {
  check(state.step === step, `${name}: wrong step ${state.step}`);
  check(state.counter === `0${step}/07`, `${name}: wrong counter ${state.counter}`);
  check(state.phase === wanted, `${name}: wrong phase ${state.phase}, wanted ${wanted}`);
  check(state.language === combo.lang && state.aria === state.caption, `${name}: language or ARIA mismatch`);
  check(!state.captionClipped && state.pageOverflow <= 1, `${name}: caption or page overflow`);
  check(state.minFont >= 10, `${name}: font ${state.minFont}`);
  check(state.outsidePairs.length === 0 && state.overlapPairs.length === 0, `${name}: outside=${state.outsidePairs.join(',')} overlaps=${state.overlapPairs.join(',')}`);
  check(!state.texts.includes('NaN') && !state.texts.includes('undefined'), `${name}: unresolved value`);
  if (wanted !== finalPhases[step]) return;
  if (step === 2) {
    for (const text of ['req.fill_ids = [p0, p1, mask_id × 4]', 'forward_batch.input_ids = [mask_id × 4]', 'positions = range(0, 4) = [0, 1, 2, 3]']) {
      check(state.texts.includes(text), `${name}: missing current-input record ${text}`);
    }
  } else {
    for (const text of ['start = 4 current input IDs − 4 masks = 0', 'next_token_ids = [A, EOS, B, C]', 'output_ids = [A, EOS]']) {
      check(state.texts.includes(text), `${name}: missing start=0 mechanism ${text}`);
    }
    check(!state.texts.includes('start = 6') && !state.texts.includes('= 2'), `${name}: stale six-input start remains`);
  }
}

try {
  for (const step of [2, 7]) for (const combo of combos) {
    const finalText = new Map();
    for (const entry of ['direct', 'previous']) {
      const page = await browser.tab(combo.tab), name = `s${step}-${combo.name}-${entry}`;
      entries.add(name);
      await openBase(page, combo.lang);
      if (entry === 'direct') await page.goto(`${chapterUrl}?step=${step}`);
      else {
        await page.goto(`${chapterUrl}?step=${step - 1}`);
        await waitFor(page, `document.querySelector('figure.viz')?.dataset.animationStep === '${step - 2}'`);
        await sleep(500);
        await page.press('ArrowRight');
      }
      await waitFor(page, `document.querySelector('figure.viz')?.dataset.animationStep === '${step - 1}'`);
      const wantedPhases = entry === 'direct' ? Array.from({ length: finalPhases[step] + 1 }, (_, i) => i) : [0, finalPhases[step]];
      const signatures = [];
      for (const wanted of wantedPhases) {
        await waitFor(page, `document.querySelector('figure.viz')?.dataset.animationPhase === '${wanted}'`);
        await sleep(500);
        const state = await page.evaluate(probe);
        if (state.probeError) throw new Error(state.probeError);
        states.push({ name, entry, ...state });
        checkState(state, wanted, combo, name, step);
        signatures.push(state.texts);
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
  for (const step of [2, 7]) for (const combo of [combos[0], combos[1], combos[6]]) {
    const page = await browser.tab({ ...combo.tab, reducedMotion: true });
    const name = `s${step}-${combo.name}-reduced`;
    entries.add(name);
    await openBase(page, combo.lang);
    await page.goto(`${chapterUrl}?step=${step}`);
    await waitFor(page, `document.querySelector('figure.viz')?.dataset.animationPhase === '${finalPhases[step]}'`);
    const state = await page.evaluate(probe);
    states.push({ name, entry: 'reduced', ...state });
    checkState(state, finalPhases[step], combo, name, step);
    const ordinary = states.find((candidate) => candidate.name === `s${step}-${combo.name}-direct` && candidate.phase === finalPhases[step]);
    const withoutLoops = (text = '') => text.replace(/^(loops|循环)\|/, '');
    check(ordinary && withoutLoops(ordinary.texts) === withoutLoops(state.texts), `${name}: reduced final mechanism differs`);
    await page.close();
  }
  for (const step of [2, 7]) for (const combo of combos) {
    const page = await browser.tab(combo.tab), name = `s${step}-${combo.name}-deep`;
    await openBase(page, combo.lang);
    await page.goto(`${chapterUrl}?step=${step}`);
    await waitFor(page, `document.querySelector('figure.viz')?.dataset.animationPhase === '${finalPhases[step]}'`);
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
    check(deep.expanded === 'true' && deep.open && deep.heading.includes(combo.lang === 'zh' ? `第 ${step} 步` : `Step ${step}`), `${name}: wrong drawer state ${deep.heading}`);
    check(deep.bodyOverflow <= 1 && deep.pageOverflow <= 1 && deep.katexErrors === 0 && !deep.rawMath && deep.wide.length === 0, `${name}: drawer rendering failed`);
    check(deep.focusInside && deep.focusContainedAfterTabs && deep.escapeReturnedFocus && deep.modal, `${name}: drawer focus or modal state failed`);
    check(!deep.captionClipped && (combo.tab.mobile || deep.minStageFont >= 10), `${name}: open-drawer stage failed font ${deep.minStageFont}`);
    const required = combo.lang === 'zh' ? ['req.fill_ids', 'forward_batch.input_ids', 'schedule_batch.py:1291'] : ['req.fill_ids', 'forward_batch.input_ids', 'schedule_batch.py:1291'];
    for (const text of required) check(deep.text.includes(text), `${name}: missing deep mechanism ${text}`);
    if (step === 7) check(!deep.text.includes('6-4=2') && !deep.text.includes('6 − 4 = 2'), `${name}: stale deep start remains`);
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
    meaning: 'M counts visible mechanism changes: Step 2 adds the four current mask inputs and their block-local positions; Step 7 slices from start=0, appends A and EOS, skips B/C, then streams once.',
    evidenceByStep: {
      2: ['req.fill_ids keeps six IDs while forward_batch.input_ids contains only the four masks after the cached prefix is removed.'],
      7: ['The completed current input is [A,EOS,B,C], so LowConfidence start=4-4=0 returns all four IDs.'],
    },
  },
};
writeFileSync(join(out, 'report.json'), JSON.stringify({ ...summary, states, deepStates }, null, 2));
console.log(JSON.stringify(summary, null, 2));
process.exitCode = failures.length ? 1 : 0;
