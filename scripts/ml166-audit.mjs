import { mkdirSync, writeFileSync } from 'node:fs';
import { launch, sleep } from './lib/browser.mjs';

const BASE = (process.env.BASE || 'http://localhost:4342/learning-sglang').replace(/\/$/, '');
const OUT = process.env.OUT || '.bot/out/ml166-audit';
mkdirSync(OUT, { recursive: true });
const browser = await launch({ port: 0 });
const failures = [];
const warnings = [];
const stageEntries = [];
const deepEntries = [];
const seamEntries = [];
const fail = (scope, message) => failures.push(`${scope}: ${message}`);

const stateExpression = `(() => {
  const fig = document.querySelector('figure.viz');
  const svg = fig?.querySelector('svg');
  if (!fig || !svg) return null;
  const shown = (el) => {
    for (let node = el; node && node !== svg; node = node.parentElement) {
      const style = getComputedStyle(node);
      if (style.display === 'none' || style.visibility === 'hidden' || +style.opacity < 0.05) return false;
    }
    const style = getComputedStyle(svg);
    return style.display !== 'none' && style.visibility !== 'hidden' && +style.opacity >= 0.05;
  };
  const sr = svg.getBoundingClientRect();
  const texts = [...svg.querySelectorAll('text')].filter((el) => shown(el) && !el.classList.contains('loops')).map((el) => {
    const rect = el.getBoundingClientRect();
    const ctm = el.getScreenCTM();
    return { text: el.textContent.trim(), left: rect.left, right: rect.right, top: rect.top, bottom: rect.bottom,
      size: parseFloat(getComputedStyle(el).fontSize) * (ctm ? Math.hypot(ctm.b, ctm.d) : 1) };
  });
  const overlaps = [];
  for (let i = 0; i < texts.length; i++) for (let j = i + 1; j < texts.length; j++) {
    const a = texts[i], b = texts[j];
    const x = Math.min(a.right, b.right) - Math.max(a.left, b.left);
    const y = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
    if (x > 1 && y > 1) overlaps.push([a.text, b.text, x, y]);
  }
  const bars = [...svg.querySelectorAll('[data-serial-a],[data-serial-b],[data-overlap-a],[data-overlap-b]')]
    .filter(shown).map((el) => ({ name: [...el.attributes].find((a) => a.name.startsWith('data-')).name,
      x: +el.getAttribute('x'), width: +el.getAttribute('width') }));
  const caption = document.querySelector('.caption');
  const controls = document.querySelector('.controls')?.getBoundingClientRect();
  return {
    step: +fig.dataset.animationStep + 1,
    phase: +fig.dataset.animationPhase,
    finalPhase: +fig.dataset.animationFinalPhase,
    counter: document.querySelector('.counter')?.textContent.replace(/\\s+/g, ' ').trim(),
    aria: svg.getAttribute('aria-label'),
    captionText: caption?.textContent.replace(/\\s+/g, ' ').trim(),
    captionOverflow: caption ? caption.scrollHeight - caption.clientHeight : null,
    captionBottom: caption?.getBoundingClientRect().bottom,
    visibleText: texts.map((r) => r.text).join(' | '),
    minFont: texts.length ? Math.min(...texts.map((r) => r.size)) : null,
    smallFonts: texts.filter((r) => r.size < 10).map((r) => ({ text: r.text, size: r.size })),
    overflow: texts.filter((r) => r.left < sr.left - 1 || r.right > sr.right + 1 || r.top < sr.top - 1 || r.bottom > sr.bottom + 1)
      .map((r) => ({ text: r.text, left: r.left - sr.left, right: r.right - sr.right, top: r.top - sr.top, bottom: r.bottom - sr.bottom })),
    overlaps, bars,
    mechanismSignature: texts.map((r) => r.text).join('|') + bars.map((b) => b.name + b.x + ':' + b.width).join('|'),
    documentOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    controlsBottom: controls?.bottom,
    svgHeight: sr.height,
    documentHeight: document.documentElement.scrollHeight,
    viewportHeight: innerHeight,
  };
})()`;

async function waitFor(page, expression, timeout = 15000) {
  const start = Date.now();
  while (Date.now() - start < timeout) {
    if (await page.evaluate(expression)) return;
    await sleep(50);
  }
  throw new Error(`Timed out: ${expression}`);
}

function checkState(scope, state, width, height, expectedStep = 1, checkVertical = true) {
  const counter = `${String(expectedStep).padStart(2, '0')} / 06`;
  if (state.counter !== counter) fail(scope, `counter ${state.counter}, expected ${counter}`);
  if (state.aria !== state.captionText) fail(scope, `ARIA/caption mismatch in phase ${state.phase}`);
  for (const item of state.overflow) fail(scope, `phase ${state.phase} SVG overflow ${JSON.stringify(item)}`);
  for (const item of state.overlaps) fail(scope, `phase ${state.phase} text overlap ${JSON.stringify(item)}`);
  if (state.documentOverflow > 1 || state.captionOverflow > 1) fail(scope, `page=${state.documentOverflow} caption=${state.captionOverflow}`);
  if (state.minFont < 10) fail(scope, `phase ${state.phase} font ${JSON.stringify(state.smallFonts)}`);
  if (checkVertical && width < 600 && (state.controlsBottom > height + 1 || state.captionBottom > height + 1)) {
    fail(scope, `vertical budget caption=${state.captionBottom} controls=${state.controlsBottom}>${height}`);
  }
}

function checkMechanism(scope, state, lang) {
  const text = state.visibleText;
  if (/between finishes|完成时刻之差/.test(text)) fail(scope, 'old completion-gap label remains');
  if (state.phase < 3 && /saved by overlap|并行少等/.test(text)) fail(scope, `saved label appeared early in phase ${state.phase}`);
  const names = new Set(state.bars.map((bar) => bar.name));
  if (state.phase < 1 && names.has('data-serial-b')) fail(scope, 'serial B appeared in phase 0');
  if (state.phase >= 1 && !names.has('data-serial-b')) fail(scope, `serial B missing in phase ${state.phase}`);
  if (state.phase < 2 && names.has('data-overlap-a')) fail(scope, `overlap A appeared early in phase ${state.phase}`);
  if (state.phase >= 2 && !names.has('data-overlap-a')) fail(scope, `overlap A missing in phase ${state.phase}`);
  if (state.phase < 3 && names.has('data-overlap-b')) fail(scope, `overlap B appeared early in phase ${state.phase}`);
  if (state.phase !== state.finalPhase) return;
  const expected = lang === 'zh' ? '并行少等：200 − 120 = 80 ms' : '200 − 120 = 80 ms saved by overlap';
  if (!text.includes(expected)) fail(scope, `missing saved-by-overlap label: ${expected}`);
  if (!/120 \+ 80 = 200 ms/.test(text) || !/max\(120, 80\) = 120 ms/.test(text)) fail(scope, 'serial/overlap arithmetic missing');
  const byName = Object.fromEntries(state.bars.map((bar) => [bar.name, bar]));
  const sa = byName['data-serial-a'], sb = byName['data-serial-b'], oa = byName['data-overlap-a'], ob = byName['data-overlap-b'];
  if (!sa || !sb || !oa || !ob) { fail(scope, 'one or more timing bars missing'); return; }
  if (Math.abs(sa.width / sb.width - 1.5) > 0.001 || Math.abs(oa.width / ob.width - 1.5) > 0.001) fail(scope, '120:80 bar ratio drifted');
  if (Math.abs(sb.x - (sa.x + sa.width)) > 0.001) fail(scope, 'serial bars do not join');
  if (oa.x !== ob.x) fail(scope, 'overlap bars do not share time zero');
}

async function openStep(page, lang, entry, reduced) {
  const direct = entry === 'direct';
  const url = direct ? `${BASE}/ml-sys/ch/22-parallel-tool-calls/?step=1` : `${BASE}/ml-sys/ch/21-agent-loop/?step=6`;
  await page.goto(url);
  await page.evaluate(`localStorage.setItem('lang','${lang}'); localStorage.setItem('deep','0')`);
  await page.goto(url);
  await waitFor(page, `document.querySelector('figure.viz')?.dataset.animationStep === '${direct ? 0 : 5}'`);
  if (!direct) {
    await waitFor(page, `document.querySelector('a.chapter.next')`);
    await page.evaluate(`document.querySelector('a.chapter.next').click()`);
    await waitFor(page, `location.pathname.includes('22-parallel-tool-calls') && document.querySelector('figure.viz')?.dataset.animationStep === '0'`);
  }
  if (reduced) await waitFor(page, `document.querySelector('figure.viz')?.dataset.animationPhase === '3'`);
}

async function checkDeep(scope, page, lang, width) {
  await page.evaluate(`document.querySelector('button.deep').click()`);
  await waitFor(page, `document.querySelector('.deep-panel')?.open && document.querySelector('button.deep')?.getAttribute('aria-expanded') === 'true'`);
  await sleep(350);
  const state = await page.evaluate(`(() => {
    const panel = document.querySelector('.deep-panel');
    const body = document.querySelector('.deep-body');
    return {
      aria: document.querySelector('button.deep')?.getAttribute('aria-expanded'),
      open: panel?.open,
      text: body?.innerText.replace(/\\s+/g, ' ').trim(),
      bodyOverflow: body ? body.scrollWidth - body.clientWidth : null,
      documentOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      focusInside: panel?.contains(document.activeElement),
    };
  })()`);
  if (state.aria !== 'true' || !state.open || !state.focusInside) fail(scope, `drawer contract ${JSON.stringify(state)}`);
  if (state.bodyOverflow > 1 || state.documentOverflow > 1) fail(scope, `drawer overflow body=${state.bodyOverflow} document=${state.documentOverflow}`);
  const expected = lang === 'zh' ? '理想并行比串行少等' : 'ideal overlap saves';
  if (!state.text.includes(expected)) fail(scope, `deep saved-waiting explanation missing: ${expected}`);
  if (/between the two constructed finishes|两种构造完成时刻相差/.test(state.text)) fail(scope, 'old deep completion-gap wording remains');
  if (width >= 600) {
    const stage = await page.evaluate(stateExpression);
    if (stage.minFont < 10) fail(scope, `drawer-open desktop stage font ${JSON.stringify(stage.smallFonts)}`);
  }
  if ((lang === 'zh' && width === 390) || (lang === 'en' && width === 1440)) writeFileSync(`${OUT}/${scope}-deep.png`, await page.screenshot());
  deepEntries.push({ scope, lang, width, ...state });
  await page.press('Escape');
  await waitFor(page, `!document.querySelector('.deep-panel')?.open`);
  const focusReturned = await page.evaluate(`document.activeElement?.classList.contains('deep')`);
  if (!focusReturned) fail(scope, 'focus did not return to Deep dive');
}

try {
  for (const lang of ['en', 'zh']) for (const [width, height] of [[1440, 900], [360, 844], [390, 844], [430, 844]]) {
    for (const entry of ['direct', 'previous']) for (const reduced of [false, true]) {
      const scope = `s1-${lang}-${width}-${entry}${reduced ? '-reduced' : ''}`;
      console.error(scope);
      const page = await browser.tab({ width, height, mobile: width < 600, reducedMotion: reduced });
      const states = [];
      try {
        await openStep(page, lang, entry, reduced);
        const seen = new Set();
        const started = Date.now();
        while (Date.now() - started < 15000) {
          let state = await page.evaluate(stateExpression);
          if (!state) throw new Error('missing figure');
          if (!seen.has(state.phase)) {
            await sleep(300);
            state = await page.evaluate(stateExpression);
            seen.add(state.phase);
            if (states.length && state.mechanismSignature === states.at(-1).mechanismSignature) fail(scope, `phase ${state.phase}: mechanism did not change`);
            states.push(state);
            checkState(scope, state, width, height);
            checkMechanism(scope, state, lang);
            if (!reduced && ((lang === 'zh' && width === 390 && entry === 'direct') || (lang === 'en' && width === 1440 && entry === 'direct'))) {
              writeFileSync(`${OUT}/${scope}-p${state.phase}.png`, await page.screenshot());
            }
            if (state.phase === state.finalPhase) break;
          }
          await sleep(40);
        }
        if (seen.size !== (reduced ? 1 : 4) || !seen.has(3)) fail(scope, `phases seen ${[...seen]}`);
        stageEntries.push({ scope, lang, width, height, entry, reduced, states });
        await checkDeep(scope, page, lang, width);
        if (!reduced && entry === 'direct' && ((lang === 'zh' && width === 390) || (lang === 'en' && width === 1440))) {
          await page.press('ArrowRight');
          await waitFor(page, `document.querySelector('figure.viz')?.dataset.animationStep === '1' && document.querySelector('figure.viz')?.dataset.animationPhase === '3'`);
          await sleep(350);
          const seam = await page.evaluate(stateExpression);
          checkState(`${scope}-to-s2`, seam, width, height, 2, false);
          if (!/selected \[A, B\]/.test(seam.visibleText)) fail(`${scope}-to-s2`, 'Step 2 did not receive both parsed calls');
          if (width < 600 && (seam.controlsBottom > height + 1 || seam.captionBottom > height + 1)) {
            warnings.push(`${scope}-to-s2: pre-existing Step 2 vertical budget is outside ML-166; caption=${seam.captionBottom} controls=${seam.controlsBottom}>${height}`);
          }
          seamEntries.push({ scope: `${scope}-to-s2`, state: seam });
        }
      } finally {
        await page.close();
      }
    }
  }
} finally {
  await browser.close();
}

const report = { failures, warnings, stageEntries, deepEntries, seamEntries };
writeFileSync(`${OUT}/report.json`, JSON.stringify(report, null, 2));
console.log(JSON.stringify({ failures, warnings, stageEntries: stageEntries.length,
  stageStates: stageEntries.reduce((sum, entry) => sum + entry.states.length, 0), deepEntries: deepEntries.length,
  seamEntries: seamEntries.length }, null, 2));
if (failures.length) process.exit(1);
