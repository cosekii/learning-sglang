import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { launch, sleep } from '../../scripts/lib/browser.mjs';

const base = (process.env.BASE || 'http://localhost:4744/learning-sglang').replace(/\/$/, '');
const chapter = `${base}/ml-sys/ch/30-pipeline-microbatches/`;
const out = process.env.OUT || '.bot/out/ml107-font-audit';
const minRequired = Number(process.env.MIN_FONT || 10);
const desktopOnly = process.env.DESKTOP_ONLY === '1';
const finalPhases = { 7: 3, 8: 4 };
mkdirSync(out, { recursive: true });
const browser = await launch({ port: 0 });
const failures = [];
const states = [];
const entries = [];
const minByStep = { 7: Infinity, 8: Infinity };
const smallest = { 7: '', 8: '' };
let heldRevealTransitions = 0;
let heldRevealChecks = 0;

const probe = `(() => {
  const fig = document.querySelector('figure.viz');
  const svg = fig.querySelector('svg');
  const visible = (el) => {
    if (!el || !el.getBoundingClientRect().width) return false;
    let opacity = 1;
    for (let node = el; node && node !== svg; node = node.parentElement) {
      const style = getComputedStyle(node);
      if (style.display === 'none' || style.visibility === 'hidden') return false;
      opacity *= Number(style.opacity);
    }
    return opacity > 0.05;
  };
  const texts = [...svg.querySelectorAll('text')].filter(visible);
  const ctm = svg.getScreenCTM();
  const scale = ctm.a;
  const svgRect = svg.getBoundingClientRect();
  const left = innerWidth <= 600 ? svgRect.left : ctm.e + svg.viewBox.baseVal.x * scale;
  const right = innerWidth <= 600 ? svgRect.right : ctm.e + (svg.viewBox.baseVal.x + svg.viewBox.baseVal.width) * scale;
  const boxes = texts.map((el) => el.getBoundingClientRect());
  let overlap = 0, outside = 0;
  const fonts = texts.map((el, i) => {
    const font = parseFloat(getComputedStyle(el).fontSize) * scale;
    const a = boxes[i];
    if (a.left < left - 1 || a.right > right + 1) outside++;
    for (let j = i + 1; j < boxes.length; j++) {
      const b = boxes[j];
      if (a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1) overlap++;
    }
    return { text: el.textContent, font };
  }).sort((a, b) => a.font - b.font);
  const caption = document.querySelector('.caption');
  return {
    step: Number(fig.dataset.animationStep) + 1,
    phase: Number(fig.dataset.animationPhase),
    finalPhase: Number(fig.dataset.animationFinalPhase),
    counter: document.querySelector('.counter')?.textContent?.replaceAll(' ', ''),
    aria: svg.getAttribute('aria-label'),
    caption: caption?.textContent?.trim().replace(/\\s+/g, ' '),
    captionClipped: caption ? caption.scrollHeight > caption.clientHeight + 1 : true,
    language: document.documentElement.dataset.lang,
    minFont: fonts[0]?.font ?? Infinity,
    minTexts: fonts.slice(0, 3),
    overlap, outside,
    pageOverflow: document.documentElement.scrollWidth - innerWidth,
    smallerGroups: [...svg.querySelectorAll('[data-smaller-group]')].filter(visible).length,
    handoffCountVisible: visible(svg.querySelector('[data-handoff-count]')),
    future: svg.querySelector('[data-decode-future]')?.nextElementSibling?.textContent || '',
    prefillCells: [...svg.querySelectorAll('[data-prefill-cell]')].filter(visible).length,
    closeVisible: visible(svg.querySelector('[data-chapter-close]')),
    texts: texts.map((el) => el.textContent).join('|'),
  };
})()`;

async function waitFor(page, expression, timeout = 18000) {
  const start = Date.now();
  while (Date.now() - start < timeout) {
    if (await page.evaluate(expression)) return;
    await sleep(80);
  }
  throw new Error(`Timed out: ${expression}`);
}

function recordMin(state) {
  if (state.minFont < minByStep[state.step]) {
    minByStep[state.step] = state.minFont;
    smallest[state.step] = `${state.name} p${state.phase}: ${state.minTexts?.[0]?.text || ''}`;
  }
}

function stageErrors(state, wanted, combo, name) {
  const local = [];
  const check = (condition, message) => { if (!condition) local.push(message); };
  const step = combo.step;
  check(state.step === step && state.counter === `${String(step).padStart(2, '0')}/08`, `${name} p${wanted}: wrong identity ${state.step} ${state.counter}`);
  check(state.phase === wanted && state.finalPhase === finalPhases[step], `${name}: wrong phase ${state.phase}/${state.finalPhase}`);
  check(state.language === combo.lang && state.aria === state.caption, `${name} p${wanted}: language or ARIA mismatch`);
  check(!state.captionClipped && state.pageOverflow <= 1, `${name} p${wanted}: caption or page overflow`);
  check(state.minFont >= minRequired, `${name} p${wanted}: font ${state.minFont} < ${minRequired}; ${JSON.stringify(state.minTexts)}`);
  check(state.overlap === 0 && state.outside === 0, `${name} p${wanted}: overlap=${state.overlap} outside=${state.outside}`);
  if (step === 7) {
    check(state.smallerGroups === (wanted >= 1 ? 8 : 0), `${name} p${wanted}: smaller-group count ${state.smallerGroups}`);
    check(state.handoffCountVisible === (wanted >= 2), `${name} p${wanted}: hand-off summary visibility`);
  } else {
    check(state.future === (wanted >= 2 ? '?' : 't2'), `${name} p${wanted}: future-token state ${state.future}`);
    check(state.prefillCells === (wanted >= 3 ? 10 : 0), `${name} p${wanted}: prefill-cell count ${state.prefillCells}`);
    check(state.closeVisible === (wanted >= 4), `${name} p${wanted}: closing visibility`);
  }
  return local;
}

try {
  const combos = [
    { name: 'en-desktop', lang: 'en', tab: {} },
    { name: 'zh-desktop', lang: 'zh', tab: {} },
    ...(desktopOnly ? [] : [
      { name: 'en-390', lang: 'en', tab: { width: 390, height: 844, mobile: true } },
      { name: 'zh-390', lang: 'zh', tab: { width: 390, height: 844, mobile: true } },
    ]),
  ];
  for (const step of [7, 8]) {
    for (const template of combos) {
      const combo = { ...template, step };
      for (const entry of ['direct', 'previous']) {
        const page = await browser.tab(combo.tab);
        const name = `s${step}-${combo.name}-${entry}`;
        entries.push(name);
        await page.goto(base);
        await page.evaluate(`localStorage.setItem('lang', '${combo.lang}'); localStorage.setItem('deep', '0')`);
        await page.goto(`${chapter}?step=${entry === 'direct' ? step : step - 1}`);
        await waitFor(page, `document.querySelector('figure.viz')?.dataset.animationStep === '${entry === 'direct' ? step - 1 : step - 2}' && document.querySelector('.counter')`);
        if (entry === 'previous') {
          await page.press('ArrowRight');
          await waitFor(page, `document.querySelector('figure.viz')?.dataset.animationStep === '${step - 1}'`);
        }
        const wantedPhases = entry === 'direct' ? Array.from({ length: finalPhases[step] + 1 }, (_, i) => i) : [0, finalPhases[step]];
        const signatures = [];
        for (const wanted of wantedPhases) {
          await waitFor(page, `document.querySelector('figure.viz')?.dataset.animationPhase === '${wanted}'`);
          const state = await page.evaluate(probe);
          states.push({ name, entry, ...state });
          recordMin({ name, ...state });
          failures.push(...stageErrors(state, wanted, combo, name));
          signatures.push(state.texts);
          if (wanted === 0 || wanted === finalPhases[step]) writeFileSync(join(out, `${name}-p${wanted}.png`), await page.screenshot());
        }
        for (let i = 1; i < signatures.length; i++) {
          heldRevealChecks++;
          if (signatures[i] === signatures[i - 1]) failures.push(`${name}: no held-reveal change before state ${i}`);
          else heldRevealTransitions++;
        }
        await page.close();
      }
    }
  }

  for (const step of [7, 8]) {
    for (const lang of ['en', 'zh']) {
      for (const width of desktopOnly ? [1440] : [1440, 360, 390, 430]) {
        const page = await browser.tab({ width, height: width === 1440 ? 900 : 844, mobile: width < 600 });
        const name = `deep-s${step}-${lang}-${width}`;
        await page.goto(base);
        await page.evaluate(`localStorage.setItem('lang', '${lang}'); localStorage.setItem('deep', '0')`);
        await page.goto(`${chapter}?step=${step}`);
        await waitFor(page, `document.querySelector('figure.viz')?.dataset.animationPhase === '${finalPhases[step]}'`);
        await page.evaluate(`document.querySelector('button.deep').click()`);
        await waitFor(page, `document.querySelector('#deep-panel')?.open === true`);
        const state = await page.evaluate(`(() => {
          const body = document.querySelector('.deep-body'), panel = document.querySelector('#deep-panel');
          const svg = document.querySelector('figure.viz svg');
          const scale = svg.getScreenCTM().a;
          const visible = (el) => {
            let opacity = 1;
            for (let node = el; node && node !== svg; node = node.parentElement) opacity *= Number(getComputedStyle(node).opacity);
            return opacity > 0.05 && getComputedStyle(el).visibility !== 'hidden' && el.getBoundingClientRect().width > 0;
          };
          const fonts = [...svg.querySelectorAll('text')].filter(visible).map((el) => ({ text: el.textContent, font: parseFloat(getComputedStyle(el).fontSize) * scale })).sort((a, b) => a.font - b.font);
          const bodyRect = body.getBoundingClientRect();
          const uncontained = [...body.querySelectorAll('.katex-display, table')].filter((el) => {
            const r = el.getBoundingClientRect();
            return r.left < bodyRect.left - 1 || r.right > bodyRect.right + 1;
          }).length;
          return {
            step: ${step}, phase: ${finalPhases[step]},
            expanded: document.querySelector('button.deep')?.getAttribute('aria-expanded'),
            focusInside: panel.contains(document.activeElement),
            bodyOverflow: body.scrollWidth - body.clientWidth,
            pageOverflow: document.documentElement.scrollWidth - innerWidth,
            katexErrors: body.querySelectorAll('.katex-error').length,
            rawMath: body.textContent.includes('$$'),
            uncontained,
            minFont: fonts[0]?.font ?? Infinity,
            minTexts: fonts.slice(0, 3),
            text: body.textContent,
          };
        })()`);
        states.push({ name, ...state });
        recordMin({ name, ...state });
        const check = (condition, message) => { if (!condition) failures.push(`${name}: ${message}`); };
        check(state.expanded === 'true' && state.focusInside, 'expansion or focus');
        check(state.bodyOverflow <= 1 && state.pageOverflow <= 1 && state.uncontained === 0, `overflow ${state.bodyOverflow}/${state.pageOverflow}/${state.uncontained}`);
        check(state.katexErrors === 0 && !state.rawMath, 'math rendering');
        check(width < 600 || state.minFont >= minRequired, `stage font ${state.minFont} < ${minRequired}; ${JSON.stringify(state.minTexts)}`);
        check(state.text.includes(lang === 'zh' ? `第 ${step} 步` : `Step ${step}`), 'wrong deep section');
        for (let i = 0; i < 6; i++) {
          await page.press('Tab');
          check(await page.evaluate(`document.querySelector('#deep-panel').contains(document.activeElement)`), 'Tab escaped');
        }
        writeFileSync(join(out, `${name}.png`), await page.screenshot());
        await page.press('Escape');
        await waitFor(page, `document.querySelector('#deep-panel')?.open === false`);
        await waitFor(page, `document.activeElement === document.querySelector('button.deep')`, 2500);
        check(await page.evaluate(`document.activeElement === document.querySelector('button.deep')`), 'focus did not return');
        await page.close();
      }
    }
  }

  let negativeControlDetected = false;
  if (minRequired >= 10) {
    const audit = await browser.tab();
    await audit.goto(`${chapter}?step=7`);
    await waitFor(audit, `document.querySelector('figure.viz')?.dataset.animationPhase === '3'`);
    const tampered = await audit.evaluate(`(() => {
      const text = [...document.querySelectorAll('figure.viz svg text')].find((el) => el.classList.contains('tiny'));
      text.style.fontSize = '8px';
      return ${probe};
    })()`);
    negativeControlDetected = stageErrors(tampered, 3, { step: 7, lang: 'en', name: 'negative-control' }, 'negative-control')
      .some((failure) => failure.includes('font'));
    if (!negativeControlDetected) failures.push('negative control did not detect a small desktop font');
    states.push({ name: 'negative-control', negativeControlDetected });
    await audit.close();
  }
} finally {
  await browser.close();
}

const summary = {
  failures,
  entries: entries.length,
  stageStates: states.filter((state) => state.counter).length,
  deepStates: states.filter((state) => state.name?.startsWith('deep-')).length,
  heldRevealTransitions,
  heldRevealChecks,
  minRequired,
  minByStep,
  smallest,
  negativeControlDetected: states.some((state) => state.negativeControlDetected),
};
writeFileSync(join(out, 'report.json'), JSON.stringify({ ...summary, states }, null, 2) + '\n');
console.log(JSON.stringify(summary, null, 2));
process.exitCode = failures.length ? 1 : 0;
