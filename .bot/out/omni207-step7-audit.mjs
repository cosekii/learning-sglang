import { mkdirSync, writeFileSync } from 'node:fs';
import { launch, sleep } from '../../scripts/lib/browser.mjs';

const BASE = process.env.BASE || 'http://localhost:4789/learning-sglang/omni/ch/07-shared-gpu-budgets/';
const OUT = process.env.OUT ? `${process.env.OUT.replace(/\/$/, '')}/` : new URL('./omni207-step7-audit/', import.meta.url).pathname;
const NEGATIVE = process.env.NEGATIVE === '1';
mkdirSync(OUT, { recursive: true });

const browser = await launch({ port: 0 });
const entries = [];
const failures = [];
const fail = (scope, message) => failures.push(`${scope}: ${message}`);
const sharedFormula = '(2.697 + 2.663) ÷ 2 = 2.680 s';
const isolatedFormula = '(1.463 + 1.415) ÷ 2 = 1.439 s';

async function waitFor(page, expression, timeout = 20000) {
  const start = Date.now();
  while (Date.now() - start < timeout) {
    if (await page.evaluate(expression)) return;
    await sleep(80);
  }
  throw new Error(`Timed out: ${expression}`);
}

const STATE = `(() => {
  const fig = document.querySelector('figure.viz');
  const svg = fig.querySelector('svg');
  const shown = (el) => {
    for (let node = el; node && node !== svg; node = node.parentElement) {
      const style = getComputedStyle(node);
      if (style.display === 'none' || style.visibility === 'hidden' || +style.opacity < 0.05) return false;
    }
    return true;
  };
  const sr = svg.getBoundingClientRect();
  const texts = [...svg.querySelectorAll('text')].filter(shown).map((el, index) => {
    const r = el.getBoundingClientRect();
    const ctm = el.getScreenCTM();
    return { index, text: el.textContent.trim(), left: r.left, right: r.right, top: r.top, bottom: r.bottom,
      size: parseFloat(getComputedStyle(el).fontSize) * (ctm ? Math.hypot(ctm.b, ctm.d) : 1) };
  });
  const visibleText = texts.map((r) => r.text).join('\\n');
  const visible = (selector) => [...svg.querySelectorAll(selector)].filter(shown).map((el) => el.textContent.trim());
  const caption = document.querySelector('.caption');
  const captionSpan = caption?.querySelector('span');
  const controls = document.querySelector('.controls')?.getBoundingClientRect();
  return {
    step: +fig.dataset.animationStep,
    phase: +fig.dataset.animationPhase,
    finalPhase: +fig.dataset.animationFinalPhase,
    counter: document.querySelector('.counter')?.textContent.replace(/\\s+/g, ' ').trim(),
    aria: svg.getAttribute('aria-label'),
    caption: captionSpan?.textContent.replace(/\\s+/g, ' ').trim(),
    captionClipped: captionSpan && caption ? captionSpan.getBoundingClientRect().height > caption.clientHeight + 1 : true,
    controlsBottom: controls?.bottom,
    documentOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    documentHeight: document.documentElement.scrollHeight,
    svgHeight: sr.height,
    svg: { left: sr.left, right: sr.right, top: sr.top, bottom: sr.bottom },
    viewWidth: svg.viewBox.baseVal.width,
    visibleText,
    shared: visible('[data-p90-value="shared"]'),
    isolated: visible('[data-p90-value="alone"]'),
    difference: visible('[data-p90="difference"]'),
    topology: visible('[data-topology="panel"]'),
    next: [...svg.querySelectorAll('text.footnote')].filter(shown).map((el) => el.textContent.trim()),
    now: visible('[data-map="now"]'),
    sharedWidth: +svg.querySelector('[data-p90="shared"]').getAttribute('width'),
    isolatedWidth: +svg.querySelector('[data-p90="alone"]').getAttribute('width'),
    texts,
  };
})()`;

async function readState(page) {
  const state = await page.evaluate(`(() => { try { return ${STATE}; } catch (error) { return { __error: error.stack }; } })()`);
  if (state.__error) throw new Error(state.__error);
  return state;
}

async function readPhase(page, phase) {
  for (let attempt = 0; attempt < 5; attempt++) {
    await waitFor(page, `(() => { const f = document.querySelector('figure.viz'); return f && f.dataset.animationStep === '6' && f.dataset.animationPhase === '${phase}'; })()`);
    await sleep(200);
    const state = await readState(page);
    if (state.phase === phase) return state;
  }
  throw new Error(`Could not capture phase ${phase}`);
}

function checkState(scope, state, phase, width) {
  const local = [];
  const check = (condition, message) => { if (!condition) local.push(message); };
  check(state.step === 6 && state.phase === phase && state.finalPhase === 4, `identity ${state.step}/${state.phase}/${state.finalPhase}`);
  check(state.counter === '07 / 07', `counter ${state.counter}`);
  check(state.aria?.includes(state.caption), 'accessible name does not match caption');
  check(!state.captionClipped, 'caption clipped');
  check(state.documentOverflow <= 1, `document overflow ${state.documentOverflow}`);
  check(state.topology.length === (phase >= 1 ? 2 : 0), `topology panels ${state.topology.length}`);
  if (width < 600) {
    check(state.visibleText.includes('declare · ownership · execution · residency'), 'compact recap missing');
    if (phase >= 1) for (const value of ['thinker half 0 + talker', 'thinker TP2', 'code2wav']) {
      check(state.visibleText.includes(value), `phone topology missing ${value}`);
    }
  }
  check(state.shared.length === (phase >= 2 ? 1 : 0), `shared formula count ${state.shared.length}`);
  check(state.isolated.length === (phase >= 3 ? 1 : 0), `isolated formula count ${state.isolated.length}`);
  check(state.difference.length === (phase >= 4 ? 1 : 0), `difference count ${state.difference.length}`);
  if (phase >= 2) check(state.shared[0] === sharedFormula, `shared formula ${state.shared[0]}`);
  if (phase >= 3) check(state.isolated[0] === isolatedFormula, `isolated formula ${state.isolated[0]}`);
  if (phase >= 4) {
    for (const value of ['2.697', '2.663', '1.463', '1.415', '2.680', '1.439', '1.241']) {
      check(state.visibleText.includes(value), `missing ${value}`);
    }
    check(state.difference[0]?.includes('1.241') && state.difference[0]?.includes('1.2'), `difference ${state.difference[0]}`);
    check(state.now.some((line) => /do not locate|not located|不能指出|不能定位/.test(line)), `attribution boundary ${state.now}`);
    check(state.next.some((line) => /Step 8|Steps 1, 8|第 8 步|1、8 步/.test(line)), `Chapter 8 Step 8 handoff ${state.next}`);
  }
  check(!/VERIFY THE MOVE|forms a .* wait|placement changes queueing|less wait|摆卡改变排队/.test(state.visibleText), 'stale causal wording');
  const track = state.viewWidth === 300 ? 260 : 600;
  const expectedShared = phase >= 2 ? track * 2.68 / 3 : 0;
  const expectedIsolated = phase >= 3 ? track * 1.439 / 3 : 0;
  check(Math.abs(state.sharedWidth - expectedShared) < 0.02, `shared width ${state.sharedWidth} != ${expectedShared}`);
  check(Math.abs(state.isolatedWidth - expectedIsolated) < 0.02, `isolated width ${state.isolatedWidth} != ${expectedIsolated}`);
  const boxes = state.texts;
  for (const text of boxes) {
    check(text.size >= 10, `font ${text.size}: ${text.text}`);
    check(text.left >= state.svg.left - 1 && text.right <= state.svg.right + 1 && text.top >= state.svg.top - 1 && text.bottom <= state.svg.bottom + 1,
      `text outside SVG: ${text.text}`);
  }
  for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) {
    const a = boxes[i], b = boxes[j];
    const x = Math.min(a.right, b.right) - Math.max(a.left, b.left);
    const y = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
    if (x > 2 && y > 2) local.push(`text overlap: ${a.text} <> ${b.text}`);
  }
  if (width < 600) check(state.controlsBottom <= 844, `controls bottom ${state.controlsBottom}`);
  for (const message of local) fail(scope, message);
  return { phase, counter: state.counter, shared: state.shared, isolated: state.isolated,
    difference: state.difference, sharedWidth: state.sharedWidth, isolatedWidth: state.isolatedWidth,
    minFont: Math.min(...boxes.map((r) => r.size)), controlsBottom: state.controlsBottom,
    documentHeight: state.documentHeight, svgHeight: state.svgHeight, failures: local };
}

try {
  for (const lang of ['en', 'zh']) for (const width of [1440, 360, 390, 430]) for (const entry of ['direct', 'previous']) {
    const page = await browser.tab({ width, height: width === 1440 ? 900 : 844, mobile: width < 600 });
    try {
      await page.goto(BASE);
      await page.evaluate(`localStorage.setItem('lang','${lang}'); localStorage.setItem('deep','0')`);
      await page.goto(`${BASE}?step=${entry === 'previous' ? 6 : 7}`);
      if (entry === 'previous') {
        await waitFor(page, `document.querySelector('figure.viz')?.dataset.animationStep === '5'`);
        await page.press('ArrowRight');
      }
      for (let phase = 0; phase <= 4; phase++) {
        const state = await readPhase(page, phase);
        if (NEGATIVE && phase === 2 && lang === 'en' && width === 1440 && entry === 'direct') {
          await page.evaluate(`document.querySelector('[data-p90-value="shared"]').textContent = '(2.697) ÷ 2 = 2.680 s'`);
        }
        const scope = `s7-${lang}-${width}-${entry}-p${phase}`;
        const result = checkState(scope, state, phase, width);
        entries.push({ scope, ...result });
        if (entry === 'direct' && ((lang === 'en' && width === 1440) || (lang === 'zh' && [360, 390, 430].includes(width) && phase === 4) || (lang === 'zh' && width === 390))) {
          writeFileSync(`${OUT}${scope}.png`, await page.screenshot());
        }
      }
    } catch (error) {
      fail(`s7-${lang}-${width}-${entry}`, error.stack || error.message);
    } finally {
      await page.close();
    }
  }

  for (const [lang, width, entry] of [['en', 1440, 'direct'], ['zh', 390, 'direct'], ['zh', 390, 'previous']]) {
    const page = await browser.tab({ width, height: width === 1440 ? 900 : 844, mobile: width < 600, reducedMotion: true });
    try {
      await page.goto(BASE);
      await page.evaluate(`localStorage.setItem('lang','${lang}'); localStorage.setItem('deep','0')`);
      await page.goto(`${BASE}?step=${entry === 'previous' ? 6 : 7}`);
      if (entry === 'previous') {
        await waitFor(page, `document.querySelector('figure.viz')?.dataset.animationStep === '5'`);
        await page.press('ArrowRight');
      }
      await waitFor(page, `document.querySelector('figure.viz')?.dataset.animationPhase === '4'`);
      await sleep(350);
      const state = await readState(page);
      const scope = `s7-${lang}-${width}-${entry}-reduced-p4`;
      entries.push({ scope, ...checkState(scope, state, 4, width), reducedMotion: true });
      writeFileSync(`${OUT}${scope}.png`, await page.screenshot());
    } catch (error) {
      fail(`s7-${lang}-${width}-${entry}-reduced`, error.stack || error.message);
    } finally {
      await page.close();
    }
  }

  for (const lang of ['en', 'zh']) for (const width of [1440, 360, 390, 430]) {
    const page = await browser.tab({ width, height: width === 1440 ? 900 : 844, mobile: width < 600, reducedMotion: true });
    try {
      await page.goto(BASE);
      await page.evaluate(`localStorage.setItem('lang','${lang}'); localStorage.setItem('deep','0')`);
      await page.goto(`${BASE}?step=7`);
      await waitFor(page, `document.querySelector('figure.viz')?.dataset.animationStep === '6' && document.querySelector('button.deep')`);
      await page.press('d');
      await waitFor(page, `document.querySelector('button.deep')?.getAttribute('aria-expanded') === 'true'`);
      const state = await page.evaluate(`(() => {
        const body = document.querySelector('.deep-body');
        const panel = document.querySelector('#deep-panel');
        const bodyRect = body.getBoundingClientRect();
        const stageSvg = document.querySelector('figure.viz svg');
        const stageTexts = [...stageSvg.querySelectorAll('text')].filter((el) => {
          for (let node = el; node && node !== stageSvg; node = node.parentElement) {
            const style = getComputedStyle(node);
            if (style.display === 'none' || style.visibility === 'hidden' || +style.opacity < 0.05) return false;
          }
          return true;
        });
        const caption = document.querySelector('.caption');
        const captionSpan = caption?.querySelector('span');
        return {
          expanded: document.querySelector('button.deep')?.getAttribute('aria-expanded'),
          open: panel?.open,
          focusInside: panel?.contains(document.activeElement),
          bodyOverflow: body.scrollWidth - body.clientWidth,
          documentOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
          text: body.innerText,
          stageMinFont: Math.min(...stageTexts.map((el) => {
            const ctm = el.getScreenCTM();
            return parseFloat(getComputedStyle(el).fontSize) * (ctm ? Math.hypot(ctm.b, ctm.d) : 1);
          })),
          captionClipped: captionSpan && caption ? captionSpan.getBoundingClientRect().height > caption.clientHeight + 1 : true,
          contentOut: [...body.querySelectorAll('.katex-display, .katex-display .katex, table')].flatMap((el) => {
            const r = el.getBoundingClientRect();
            return r.width && (r.left < bodyRect.left - 1 || r.right > bodyRect.right + 1) ? [el.className] : [];
          }),
        };
      })()`);
      const scope = `deep-${lang}-${width}`;
      if (state.expanded !== 'true' || !state.open || !state.focusInside) fail(scope, `drawer state ${JSON.stringify(state)}`);
      if (state.bodyOverflow > 1 || state.documentOverflow > 1) fail(scope, `drawer overflow ${state.bodyOverflow}/${state.documentOverflow}`);
      if (state.stageMinFont < 10 || state.captionClipped || state.contentOut.length) fail(scope, `deep-open geometry ${JSON.stringify({ font: state.stageMinFont, captionClipped: state.captionClipped, contentOut: state.contentOut })}`);
      for (const value of ['2.697', '2.663', '1.463', '1.415', '1.241']) if (!state.text.includes(value)) fail(scope, `deep missing ${value}`);
      if (!/Step 8|第 8 章第 8 步/.test(state.text)) fail(scope, 'deep missing Chapter 8 Step 8 handoff');
      if (!/On phones|手机把四层回顾/.test(state.text)) fail(scope, 'deep missing phone recap substitution');
      entries.push({ scope, expanded: state.expanded, open: state.open, focusInside: state.focusInside,
        bodyOverflow: state.bodyOverflow, documentOverflow: state.documentOverflow, stageMinFont: state.stageMinFont,
        captionClipped: state.captionClipped, contentOut: state.contentOut, failures: [] });
      if (lang === 'zh' && width === 390) writeFileSync(`${OUT}${scope}.png`, await page.screenshot());
      await page.press('Escape');
      await waitFor(page, `document.querySelector('button.deep')?.getAttribute('aria-expanded') === 'false'`);
      const returned = await page.evaluate(`document.activeElement === document.querySelector('button.deep')`);
      if (!returned) fail(scope, 'focus did not return to launcher');
    } catch (error) {
      fail(`deep-${lang}-${width}`, error.stack || error.message);
    } finally {
      await page.close();
    }
  }

  const seam = await browser.tab({ width: 1440, height: 900, reducedMotion: true });
  try {
    await seam.goto(BASE);
    await seam.evaluate(`localStorage.setItem('lang','en'); localStorage.setItem('deep','0')`);
    await seam.goto(`${BASE}?step=7`);
    await waitFor(seam, `document.querySelector('figure.viz')?.dataset.animationStep === '6' && document.querySelector('.chapter.next')`);
    await seam.evaluate(`document.querySelector('.chapter.next').click()`);
    await waitFor(seam, `location.pathname.includes('08-measure-streaming') && document.querySelector('figure.viz')?.dataset.animationStep === '0'`);
    const first = await seam.evaluate(`document.querySelector('.caption')?.textContent`);
    if (!first?.includes('2.7') || !first?.includes('1.4')) fail('seam-ch8-step1', `caption ${first}`);
    const firstStage = await seam.evaluate(`document.querySelector('figure.viz')?.textContent`);
    if (!firstStage?.includes('Two placements have different mean p90 waits') || !firstStage?.includes('Which internal wait needs a new A/B?')
      || /One GPU move changed|did the move remove/.test(firstStage)) fail('seam-ch8-step1', `stage wording ${firstStage}`);
    await seam.goto(`${new URL('../08-measure-streaming/', BASE).href}?step=8`);
    await waitFor(seam, `document.querySelector('figure.viz')?.dataset.animationFinalPhase === document.querySelector('figure.viz')?.dataset.animationPhase`);
    const boundary = await seam.evaluate(`document.querySelector('figure.viz')?.textContent`);
    if (!boundary?.includes('Public p90 means cannot locate it.') || !boundary?.includes('A new placement A/B with per-run waits could.')
      || !boundary?.includes('Step 1 asked which internal wait needs a new A/B.')) {
      fail('seam-ch8-step8', 'attribution boundary missing');
    }
    entries.push({ scope: 'seam-ch8-step1-step8', first, firstStage, failures: [] });
  } catch (error) {
    fail('seam-ch8', error.stack || error.message);
  } finally {
    await seam.close();
  }
} finally {
  await browser.close();
}

const report = { base: BASE, finding: 'Omni-207', mechanismAnimation: { M: 1, S: 0, F: 0, X: 0 }, entries, failures };
writeFileSync(`${OUT}report.json`, JSON.stringify(report, null, 2));
console.log(JSON.stringify({ out: OUT, entries: entries.length, failures }, null, 2));
if (failures.length) process.exitCode = 1;
