import { mkdirSync, writeFileSync } from 'node:fs';
import { launch, sleep } from '../../scripts/lib/browser.mjs';

const base = process.env.BASE || 'http://localhost:4872/learning-sglang';
const chapter = `${base}/ml-sys/ch/02-inference-memory-budget/`;
const out = process.env.OUT || '.bot/out/ml174-audit';
const negative = process.env.NEGATIVE === '1';
const staticMechanism = process.env.STATIC_MECHANISM === '1';
mkdirSync(out, { recursive: true });
const browser = await launch({ port: 0 });
const failures = [];
const states = [];
const entries = new Set();
let mechanismTransitions = 0;
let mechanismChecks = 0;
const check = (condition, message) => { if (!condition) failures.push(message); };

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
  const overlapPairs = [];
  texts.forEach((el, i) => {
    minFont = Math.min(minFont, parseFloat(getComputedStyle(el).fontSize) * scale);
    const a = boxes[i];
    if (a.left < svgRect.left - 1 || a.right > svgRect.right + 1) outside++;
    for (let j = i + 1; j < boxes.length; j++) {
      const b = boxes[j];
      if (a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1) {
        overlap++;
        overlapPairs.push(texts[i].textContent + ' <-> ' + texts[j].textContent);
      }
    }
  });
  const width = (selector) => {
    const el = document.querySelector(selector);
    return visible(el) ? Number(el.getAttribute('width')) : null;
  };
  const formula = document.querySelector('[data-runtime-short]');
  const track = document.querySelector('[data-runtime-track]');
  let runtimeFormulaClear = true;
  if (visible(formula) && visible(track)) {
    const a = formula.getBoundingClientRect(), b = track.getBoundingClientRect();
    runtimeFormulaClear = !(a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top);
  }
  const caption = document.querySelector('.caption');
  return {
    step: Number(fig.dataset.animationStep) + 1,
    phase: Number(fig.dataset.animationPhase),
    finalPhase: Number(fig.dataset.animationFinalPhase),
    counter: document.querySelector('.counter')?.textContent?.replaceAll(' ', ''),
    aria: svg.getAttribute('aria-label'),
    caption: caption?.textContent?.trim().split(String.fromCharCode(10)).map((line) => line.trim()).filter(Boolean).join(' '),
    captionClipped: caption ? caption.scrollHeight > caption.clientHeight + 1 : true,
    controlsBottom: document.querySelector('.controls')?.getBoundingClientRect().bottom ?? -1,
    documentHeight: document.documentElement.scrollHeight,
    language: document.documentElement.dataset.lang,
    loops: Boolean(svg.querySelector('text.loops')),
    runtimeTrack: width('[data-runtime-track]'),
    runtimeHeadroom: width('[data-runtime-headroom]'),
    runtimeOverflow: width('[data-runtime-overflow]'),
    runtimeFormulaClear,
    activationFill: document.querySelector('[data-step6-activation]')?.getAttribute('fill'),
    activationStroke: document.querySelector('[data-step6-activation]')?.getAttribute('stroke'),
    activationDash: document.querySelector('[data-step6-activation]')?.getAttribute('stroke-dasharray'),
    minFont, overlap, outside, overlapPairs,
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

function checkStage(state, wanted, combo, name) {
  check(state.step === 6 && state.counter === '06/06', `${name} p${wanted}: wrong step ${state.step} ${state.counter}`);
  check(state.phase === wanted, `${name}: wrong phase ${state.phase}, wanted ${wanted}`);
  check(state.language === combo.lang && state.aria === state.caption, `${name} p${wanted}: language or ARIA mismatch`);
  check(!state.captionClipped && state.pageOverflow <= 1, `${name} p${wanted}: caption or page overflow`);
  check(state.minFont >= 10, `${name} p${wanted}: font ${state.minFont}`);
  check(state.overlap === 0 && state.outside === 0, `${name} p${wanted}: overlap=${state.overlap} outside=${state.outside}`);
  check(state.loops === !name.includes('reduced'), `${name} p${wanted}: incorrect loops badge`);
  check(combo.lang === 'zh' ? state.caption.includes('仍可能显存不足') : state.caption.includes('can still run out'), `${name} p${wanted}: caption lost conditional runtime risk`);
  check(!state.caption.includes('inevitable') && !state.caption.includes('必然'), `${name} p${wanted}: conditional risk became certain OOM`);
  if (combo.tab.mobile) check(state.controlsBottom > 0 && state.controlsBottom <= 844, `${name} p${wanted}: controls bottom ${state.controlsBottom}`);
  if (wanted >= 2) check(state.texts.includes('G = ? GB'), `${name} p${wanted}: G became known`);
  if (wanted >= 3) {
    check(state.texts.includes('A = ? GB'), `${name} p${wanted}: A became known`);
    check(state.activationFill === 'var(--bg)' && state.activationStroke === 'var(--fg)' && Boolean(state.activationDash), `${name} p${wanted}: activation reuses model orange instead of a neutral dashed treatment`);
  }
  if (wanted >= 4) check(state.texts.includes('D = ? GB'), `${name} p${wanted}: D became known`);
  if (wanted >= 5) check(state.texts.includes('G + A + D') && state.texts.includes('11.7'), `${name} p${wanted}: missing fit inequality`);
  if (wanted < 6) {
    check(state.runtimeTrack === null, `${name} p${wanted}: constructed example appeared early`);
  } else {
    check(state.texts.includes(combo.lang === 'zh' ? '构造' : 'CONSTRUCTED'), `${name} p${wanted}: missing constructed label`);
    check(state.texts.includes('13 GB') && state.texts.includes('1.3 GB') && state.texts.includes('11.7'), `${name} p${wanted}: missing 13/11.7/1.3 GB example`);
    check(state.texts.includes(combo.lang === 'zh' ? '总需求 G+A+D' : 'required G+A+D'), `${name} p${wanted}: constructed total lost its G+A+D identity`);
    check(state.texts.includes('13 > 11.7'), `${name} p${wanted}: missing overflow comparison`);
    check(state.runtimeTrack > 0 && state.runtimeHeadroom > 0 && state.runtimeOverflow > 0, `${name} p${wanted}: missing same-scale bars`);
    check(Math.abs(state.runtimeHeadroom + state.runtimeOverflow - state.runtimeTrack) < 0.01, `${name} p${wanted}: required bar does not close`);
    check(Math.abs(state.runtimeHeadroom / state.runtimeTrack - 11.7 / 13) < 0.0001, `${name} p${wanted}: wrong headroom scale`);
    check(Math.abs(state.runtimeOverflow / state.runtimeTrack - 1.3 / 13) < 0.0001, `${name} p${wanted}: wrong overflow scale`);
    check(state.runtimeFormulaClear, `${name} p${wanted}: overflow formula crosses the same-scale bar`);
    if (negative) check(state.texts.includes('NOT_A_BUDGET'), `${name}: negative control did not fire`);
  }
  if (wanted === state.finalPhase) {
    check(state.texts.includes('hybrid') && state.texts.includes('num_batch'), `${name}: next-chapter handoff missing`);
    check(state.texts.includes(combo.lang === 'zh' ? '共同前缀' : 'shares a prefix'), `${name}: shared-prefix premise missing`);
    check(state.texts.includes(combo.lang === 'zh' ? '随 token 更新的摘要' : 'running summary'), `${name}: running-summary definition missing`);
  } else {
    check(!state.texts.includes('num_batch'), `${name} p${wanted}: handoff appeared before the overflow example`);
  }
}

const combos = [
  { name: 'en-desktop', lang: 'en', tab: {} },
  { name: 'zh-desktop', lang: 'zh', tab: {} },
  { name: 'en-390', lang: 'en', tab: { width: 390, height: 844, mobile: true } },
  { name: 'zh-360', lang: 'zh', tab: { width: 360, height: 844, mobile: true } },
  { name: 'zh-390', lang: 'zh', tab: { width: 390, height: 844, mobile: true } },
  { name: 'zh-430', lang: 'zh', tab: { width: 430, height: 844, mobile: true } },
];

try {
  for (const combo of combos) {
    for (const entry of ['direct', 'previous']) {
      const page = await browser.tab(combo.tab);
      const name = `s6-${combo.name}-${entry}`;
      entries.add(name);
      await page.goto(base);
      await page.evaluate(`localStorage.setItem('lang', '${combo.lang}'); localStorage.setItem('deep', '0')`);
      await page.goto(`${chapter}?step=${entry === 'direct' ? 6 : 5}`);
      await waitFor(page, `document.querySelector('figure.viz')?.dataset.animationStep === '${entry === 'direct' ? 5 : 4}' && document.querySelector('.counter')`);
      if (entry === 'previous') await page.press('ArrowRight');
      await waitFor(page, `document.querySelector('figure.viz')?.dataset.animationStep === '5'`);
      const finalPhase = Number(await page.evaluate(`document.querySelector('figure.viz').dataset.animationFinalPhase`));
      const wantedPhases = entry === 'direct' ? Array.from({ length: finalPhase + 1 }, (_, i) => i) : [0, finalPhase];
      const signatures = [];
      for (const wanted of wantedPhases) {
        await waitFor(page, `document.querySelector('figure.viz')?.dataset.animationPhase === '${wanted}'`);
        await sleep(400);
        const state = await page.evaluate(probe);
        states.push({ name, entry, ...state });
        checkStage(state, wanted, combo, name);
        signatures.push(staticMechanism ? 'static' : [state.texts, state.runtimeTrack, state.runtimeHeadroom, state.runtimeOverflow].join('|'));
        if (wanted === finalPhase || (entry === 'direct' && [5, 6].includes(wanted))) writeFileSync(`${out}/${name}-p${wanted}.png`, await page.screenshot());
      }
      for (let i = 1; i < signatures.length; i++) {
        mechanismChecks++;
        const changed = signatures[i] !== signatures[i - 1];
        check(changed, `${name}: mechanism transition ${i} did not advance`);
        if (changed) mechanismTransitions++;
      }
      await page.close();
    }
  }

  for (const combo of [combos[0], combos[3]]) {
    const page = await browser.tab({ ...combo.tab, reducedMotion: true });
    const name = `s6-${combo.name}-reduced`;
    entries.add(name);
    await page.goto(base);
    await page.evaluate(`localStorage.setItem('lang', '${combo.lang}'); localStorage.setItem('deep', '0')`);
    await page.goto(`${chapter}?step=6`);
    await waitFor(page, `document.querySelector('figure.viz')?.dataset.animationPhase === document.querySelector('figure.viz')?.dataset.animationFinalPhase`);
    const state = await page.evaluate(probe);
    states.push({ name, entry: 'reduced', ...state });
    checkStage(state, state.finalPhase, combo, name);
    const ordinary = states.find((candidate) => candidate.name === `s6-${combo.name}-direct` && candidate.phase === state.finalPhase);
    check(ordinary?.texts.replace(/^(loops|循环)\|/, '') === state.texts.replace(/^(loops|循环)\|/, ''), `${name}: reduced-motion final mechanism differs`);
    writeFileSync(`${out}/${name}-p${state.finalPhase}.png`, await page.screenshot());
    await page.close();
  }

  if (process.env.SKIP_DEEP !== '1') {
    for (const lang of ['en', 'zh']) {
      for (const width of [1440, 360, 390, 430]) {
        const page = await browser.tab({ width, height: width === 1440 ? 900 : 844, mobile: width < 600, reducedMotion: true });
        const name = `deep-s6-${lang}-${width}`;
        await page.goto(base);
        await page.evaluate(`localStorage.setItem('lang', '${lang}'); localStorage.setItem('deep', '0')`);
        await page.goto(`${chapter}?step=6`);
        await waitFor(page, `document.querySelector('figure.viz')?.dataset.animationPhase === document.querySelector('figure.viz')?.dataset.animationFinalPhase`);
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
        check(state.expanded === 'true' && state.focusInside, `${name}: expansion or focus`);
        check(state.bodyOverflow <= 1 && state.pageOverflow <= 1 && state.uncontained === 0, `${name}: overflow ${state.bodyOverflow}/${state.pageOverflow}/${state.uncontained}`);
        check(state.katexErrors === 0 && !state.rawMath, `${name}: math rendering`);
        check(width < 600 || state.minStageFont >= 10, `${name}: stage font ${state.minStageFont}`);
        check(state.text.includes(lang === 'zh' ? '第 6 步' : 'Step 6'), `${name}: wrong deep section`);
        check(state.text.includes('13') && state.text.includes('11.7') && state.text.includes('1.3'), `${name}: deep missing overflow arithmetic`);
        check(state.text.includes(lang === 'zh' ? '构造' : 'constructed'), `${name}: deep missing constructed boundary`);
        check(state.text.includes(lang === 'zh' ? '只给三项的总和' : 'only the combined total'), `${name}: deep no longer preserves unknown parts`);
        for (let i = 0; i < 6; i++) {
          await page.press('Tab');
          check(await page.evaluate(`document.querySelector('#deep-panel').contains(document.activeElement)`), `${name}: Tab escaped`);
        }
        if ((lang === 'en' && width === 1440) || (lang === 'zh' && width === 390)) writeFileSync(`${out}/${name}.png`, await page.screenshot());
        await page.press('Escape');
        await waitFor(page, `document.querySelector('#deep-panel')?.open === false`);
        await waitFor(page, `document.activeElement === document.querySelector('button.deep')`, 2500);
        check(await page.evaluate(`document.activeElement === document.querySelector('button.deep')`), `${name}: focus did not return`);
        await page.close();
      }
    }
  }
} finally {
  await browser.close();
}

const stageStates = states.filter((state) => state.step).length;
const deepStates = states.filter((state) => state.name?.startsWith('deep-')).length;
const reducedStates = states.filter((state) => state.entry === 'reduced').length;
const minFont = Math.min(...states.filter((state) => state.step).map((state) => state.minFont));
const maxControlsBottom = Math.max(...states.filter((state) => state.step).map((state) => state.controlsBottom));
const summary = { failures, entries: entries.size, stageStates, deepStates, reducedStates, minFont, maxControlsBottom, mechanismTransitions, mechanismChecks };
writeFileSync(`${out}/report.json`, JSON.stringify({ ...summary, states }, null, 2));
console.log(JSON.stringify(summary, null, 2));
process.exit(failures.length ? 1 : 0);
