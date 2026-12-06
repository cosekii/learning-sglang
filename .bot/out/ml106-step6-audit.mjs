import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { launch, sleep } from '../../scripts/lib/browser.mjs';

const base = (process.env.BASE || 'http://localhost:4744/learning-sglang').replace(/\/$/, '');
const chapter = `${base}/ml-sys/ch/29-expert-parallel-dispatch/`;
const out = process.env.OUT || '.bot/out/ml106-step6-audit';
const FINAL_PHASE = 6;
mkdirSync(out, { recursive: true });
const browser = await launch({ port: 0 });
const failures = [];
const states = [];
const entries = [];
let heldRevealTransitions = 0;
let heldRevealChecks = 0;
let minFont = Infinity;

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
  const svgRect = svg.getBoundingClientRect();
  const scale = svgRect.width / svg.viewBox.baseVal.width;
  const boxes = texts.map((el) => el.getBoundingClientRect());
  let overlap = 0, outside = 0, minFont = Infinity;
  texts.forEach((el, i) => {
    minFont = Math.min(minFont, parseFloat(getComputedStyle(el).fontSize) * scale);
    const a = boxes[i];
    if (a.left < svgRect.left - 1 || a.right > svgRect.right + 1) outside++;
    for (let j = i + 1; j < boxes.length; j++) {
      const b = boxes[j];
      if (a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1) overlap++;
    }
  });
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
    loops: Boolean(svg.querySelector('text.loops')),
    outputCount: svg.querySelectorAll('[data-final-output]').length,
    finalCountVisible: visible(svg.querySelector('[data-final-count]')),
    loadCheckVisible: visible(svg.querySelector('[data-load-check]')),
    timeCheck: svg.querySelector('[data-time-check]')?.textContent || '',
    loadCounts: svg.querySelector('[data-load-counts]')?.textContent || '',
    loadWait: svg.querySelector('[data-load-wait]')?.textContent || '',
    minFont, overlap, outside,
    pageOverflow: document.documentElement.scrollWidth - innerWidth,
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

function stageErrors(state, wanted, combo, name) {
  const local = [];
  const check = (condition, message) => { if (!condition) local.push(message); };
  check(state.step === 6 && state.counter === '06/06', `${name} p${wanted}: wrong identity ${state.step} ${state.counter}`);
  check(state.phase === wanted && state.finalPhase === FINAL_PHASE, `${name}: wrong phase ${state.phase}/${state.finalPhase}`);
  check(state.language === combo.lang && state.aria === state.caption, `${name} p${wanted}: language or ARIA mismatch`);
  check(!state.captionClipped && state.pageOverflow <= 1, `${name} p${wanted}: caption or page overflow`);
  check(state.minFont >= 10, `${name} p${wanted}: font ${state.minFont}`);
  check(state.overlap === 0 && state.outside === 0, `${name} p${wanted}: overlap=${state.overlap} outside=${state.outside}`);
  check(!state.loops, `${name} p${wanted}: held reveal must not carry a loops badge`);
  check(state.outputCount === Math.min(wanted, 4), `${name} p${wanted}: output count ${state.outputCount}`);
  check(state.finalCountVisible === (wanted >= 5), `${name} p${wanted}: final-count visibility`);
  check(state.loadCheckVisible === (wanted >= 6), `${name} p${wanted}: load-panel visibility`);
  if (wanted >= 6) {
    check(state.timeCheck.includes('dispatch + combine'), `${name}: missing dispatch/combine timing check`);
    check(state.loadCounts.includes('E0:2 · E1:1 · E2:4 · E3:1 = 8'), `${name}: wrong per-expert counts ${state.loadCounts}`);
    const waitSummary = combo.name.endsWith('390') ? state.texts : state.loadWait;
    check(waitSummary.includes('GPU 0') && waitSummary.includes('GPU 1') && waitSummary.includes('3') && waitSummary.includes('2') && waitSummary.includes('5') && state.loadWait.includes('2'), `${name}: wrong wait arithmetic ${state.loadWait}`);
    check(state.texts.includes(combo.lang === 'zh' ? '下一批 · 要测什么' : 'NEXT BATCH · WHAT TO MEASURE'), `${name}: missing next-batch panel`);
  }
  return local;
}

try {
  for (const combo of [
    { name: 'en-desktop', lang: 'en', tab: {} },
    { name: 'zh-desktop', lang: 'zh', tab: {} },
    { name: 'en-390', lang: 'en', tab: { width: 390, height: 844, mobile: true } },
    { name: 'zh-390', lang: 'zh', tab: { width: 390, height: 844, mobile: true } },
  ]) {
    for (const entry of ['direct', 'previous']) {
      const page = await browser.tab(combo.tab);
      const name = `s6-${combo.name}-${entry}`;
      entries.push(name);
      await page.goto(base);
      await page.evaluate(`localStorage.setItem('lang', '${combo.lang}'); localStorage.setItem('deep', '0')`);
      await page.goto(`${chapter}?step=${entry === 'direct' ? 6 : 5}`);
      await waitFor(page, `document.querySelector('figure.viz')?.dataset.animationStep === '${entry === 'direct' ? 5 : 4}' && document.querySelector('.counter')`);
      if (entry === 'previous') {
        await page.press('ArrowRight');
        await waitFor(page, `document.querySelector('figure.viz')?.dataset.animationStep === '5'`);
      }
      const wantedPhases = entry === 'direct' ? [0, 1, 2, 3, 4, 5, 6] : [0, 6];
      const signatures = [];
      for (const wanted of wantedPhases) {
        await waitFor(page, `document.querySelector('figure.viz')?.dataset.animationPhase === '${wanted}'`);
        const state = await page.evaluate(probe);
        states.push({ name, entry, ...state });
        minFont = Math.min(minFont, state.minFont);
        failures.push(...stageErrors(state, wanted, combo, name));
        signatures.push([state.texts, state.outputCount, state.finalCountVisible, state.loadCheckVisible].join('|'));
        if (wanted === 0 || wanted === FINAL_PHASE) writeFileSync(join(out, `${name}-p${wanted}.png`), await page.screenshot());
      }
      for (let i = 1; i < signatures.length; i++) {
        heldRevealChecks++;
        const changed = signatures[i] !== signatures[i - 1];
        if (!changed) failures.push(`${name}: no held-reveal data change before state ${i}`);
        if (changed) heldRevealTransitions++;
      }
      await page.close();
    }
  }

  for (const lang of ['en', 'zh']) {
    for (const width of [1440, 360, 390, 430]) {
      const page = await browser.tab({ width, height: width === 1440 ? 900 : 844, mobile: width < 600 });
      const name = `deep-s6-${lang}-${width}`;
      await page.goto(base);
      await page.evaluate(`localStorage.setItem('lang', '${lang}'); localStorage.setItem('deep', '0')`);
      await page.goto(`${chapter}?step=6`);
      await waitFor(page, `document.querySelector('figure.viz')?.dataset.animationPhase === '${FINAL_PHASE}'`);
      await page.evaluate(`document.querySelector('button.deep').click()`);
      await waitFor(page, `document.querySelector('#deep-panel')?.open === true`);
      const state = await page.evaluate(`(() => {
        const body = document.querySelector('.deep-body'), panel = document.querySelector('#deep-panel');
        const svg = document.querySelector('figure.viz svg');
        const scale = svg.getBoundingClientRect().width / svg.viewBox.baseVal.width;
        const visible = (el) => {
          let opacity = 1;
          for (let node = el; node && node !== svg; node = node.parentElement) opacity *= Number(getComputedStyle(node).opacity);
          return opacity > 0.05 && getComputedStyle(el).visibility !== 'hidden' && el.getBoundingClientRect().width > 0;
        };
        const fonts = [...svg.querySelectorAll('text')].filter(visible).map((el) => parseFloat(getComputedStyle(el).fontSize) * scale);
        const bodyRect = body.getBoundingClientRect();
        const uncontained = [...body.querySelectorAll('.katex-display, table')].filter((el) => {
          const r = el.getBoundingClientRect();
          return r.left < bodyRect.left - 1 || r.right > bodyRect.right + 1;
        }).length;
        return {
          expanded: document.querySelector('button.deep')?.getAttribute('aria-expanded'),
          focusInside: panel.contains(document.activeElement),
          bodyOverflow: body.scrollWidth - body.clientWidth,
          pageOverflow: document.documentElement.scrollWidth - innerWidth,
          katexErrors: body.querySelectorAll('.katex-error').length,
          rawMath: body.textContent.includes('$$'),
          uncontained,
          minStageFont: Math.min(...fonts),
          text: body.textContent,
        };
      })()`);
      states.push({ name, ...state });
      minFont = Math.min(minFont, state.minStageFont);
      const check = (condition, message) => { if (!condition) failures.push(`${name}: ${message}`); };
      check(state.expanded === 'true' && state.focusInside, 'expansion or focus');
      check(state.bodyOverflow <= 1 && state.pageOverflow <= 1 && state.uncontained === 0, `overflow ${state.bodyOverflow}/${state.pageOverflow}/${state.uncontained}`);
      check(state.katexErrors === 0 && !state.rawMath, 'math rendering');
      check(width < 600 || state.minStageFont >= 10, `stage font ${state.minStageFont}`);
      check(state.text.includes(lang === 'zh' ? '第 6 步' : 'Step 6'), 'wrong deep section');
      check(state.text.includes('bcf0cd82b9d1a058e5211d56431f14efd99eaf12'), 'missing pinned source');
      check(state.text.includes(lang === 'zh' ? '下一批反例' : 'next-batch counterexample'), 'missing counterexample');
      check(state.text.includes('dispatch') && state.text.includes('combine'), 'missing communication checks');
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

  const audit = await browser.tab();
  await audit.goto(`${chapter}?step=6`);
  await waitFor(audit, `document.querySelector('figure.viz')?.dataset.animationPhase === '${FINAL_PHASE}'`);
  const tampered = await audit.evaluate(`(() => {
    const counts = document.querySelector('[data-load-counts]');
    counts.textContent = counts.textContent.replace('E2:4', 'E2:2');
    return ${probe};
  })()`);
  const negativeControlDetected = stageErrors(tampered, FINAL_PHASE, { lang: 'en', name: 'negative-control' }, 'negative-control')
    .some((failure) => failure.includes('wrong per-expert counts'));
  if (!negativeControlDetected) failures.push('negative control did not detect altered expert counts');
  states.push({ name: 'negative-control', negativeControlDetected });
  await audit.close();
} finally {
  await browser.close();
}

const stageStates = states.filter((state) => state.step).length;
const deepStates = states.filter((state) => state.name?.startsWith('deep-')).length;
const negativeControlDetected = states.some((state) => state.negativeControlDetected);
const summary = {
  failures,
  entries: entries.length,
  stageStates,
  deepStates,
  heldRevealTransitions,
  heldRevealChecks,
  mechanismTransitions: 0,
  animationKind: 'held reveal: waiting text becomes each output equation, then the final count and measurement panel appear',
  minFont,
  negativeControlDetected,
};
writeFileSync(join(out, 'report.json'), JSON.stringify({ ...summary, states }, null, 2) + '\n');
console.log(JSON.stringify(summary, null, 2));
process.exitCode = failures.length ? 1 : 0;
