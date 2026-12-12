// Omni-91: opening/closing mechanism matrix, reduced motion, deep drawers and negative controls.
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { launch, sleep } from '../../scripts/lib/browser.mjs';

const BASE = (process.env.BASE || 'http://localhost:4962/learning-sglang').replace(/\/$/, '');
const CHAPTER = `${BASE}/omni/ch/06-batching-backpressure/`;
const OUT = process.env.OUT || '.bot/out/omni91-audit';
mkdirSync(OUT, { recursive: true });
const failures = [];
const onlyStep = Number(process.env.ONLY_STEP || 0);
const onlyLang = process.env.ONLY_LANG || '';
const onlyWidth = Number(process.env.ONLY_WIDTH || 0);
const onlyEntry = process.env.ONLY_ENTRY || '';
const check = (condition, message) => { if (!condition) failures.push(message); };
const browser = await launch({ width: 1440, height: 900 });
const report = { stage: [], deep: [], failures, negativeControlDetected: false };

const visibleState = `(() => { try {
  const root = document.querySelector('.viz');
  const svg = root.querySelector('svg');
  const opacity = (el) => {
    let value = 1;
    for (let node = el; node && node !== svg; node = node.parentElement) {
      const style = getComputedStyle(node);
      if (style.display === 'none' || style.visibility === 'hidden') return 0;
      value *= Number(style.opacity);
    }
    return value;
  };
  const texts = [...svg.querySelectorAll('text')].filter((el) => el.textContent.trim() && opacity(el) >= 0.95);
  const boxes = texts.map((el) => ({ el, rect: el.getBoundingClientRect() }));
  const overlaps = [];
  for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) {
    const a = boxes[i].rect, b = boxes[j].rect;
    if (Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1) {
      overlaps.push([boxes[i].el.textContent.trim(), boxes[j].el.textContent.trim()]);
    }
  }
  const svgRect = svg.getBoundingClientRect();
  const overflow = boxes.filter(({ rect }) => rect.left < svgRect.left - 1 || rect.right > svgRect.right + 1).map(({ el }) => el.textContent.trim());
  const sizes = texts.map((el) => {
    const ctm = el.getScreenCTM();
    return ctm ? parseFloat(getComputedStyle(el).fontSize) * Math.hypot(ctm.b, ctm.d) : 0;
  });
  const unresolvedColors = [...svg.querySelectorAll('[fill],[stroke]')].flatMap((el) => ['fill', 'stroke'].flatMap((attr) => {
    const match = (el.getAttribute(attr) || '').match(/^var\\((--[^,)]+)/);
    if (!match) return [];
    return getComputedStyle(el).getPropertyValue(match[1]).trim() ? [] : [match[1]];
  }));
  const controls = document.querySelector('.controls');
  return {
    step: Number(root.getAttribute('data-animation-step')) + 1,
    phase: Number(root.getAttribute('data-animation-phase')),
    finalPhase: Number(root.getAttribute('data-animation-final-phase')),
    counter: document.querySelector('.counter')?.textContent.trim(),
    text: texts.map((el) => el.textContent.trim().replace(/\\s+/g, ' ')).join(' | '),
    allText: svg.textContent.replace(/\\s+/g, ' ').trim(),
    aria: svg.getAttribute('aria-label'), caption: document.querySelector('.caption')?.textContent.trim(),
    minFont: Math.min(...sizes), overflow, overlaps, unresolvedColors,
    controlsBottom: controls?.getBoundingClientRect().bottom,
    recap: [...svg.querySelectorAll('[data-recap-card]')].map((el) => ({ id: el.getAttribute('data-recap-card'), opacity: getComputedStyle(el.querySelector('rect')).opacity })),
  };
} catch (error) { return { error: String(error), stack: error.stack }; } })()`;
new Function(visibleState);

function requiredMissing(step, text) {
  const missing = [];
  const haystack = text.toLowerCase();
  if (step === 1) {
    for (const value of ['2 × 16 = 32 GB', '1 × 16 = 16 GB', '4.8 ms', 'SimpleScheduler', 'OmniScheduler', 'ReferenceEncodeService', 'audio_encoder', 'thinker + talker_ar', 'code2wav', 'DirectResponseBody', 'Step 2', 'Step 3', 'Step 4', 'Step 5', 'Step 6', 'Step 7', 'Step 8', 'Step 9']) {
      if (!haystack.includes(value.toLowerCase())) missing.push(value);
    }
  } else {
    for (const value of ['3 encode_one → 1 encode_batch', 'run_step([A, B])', '2 ready + 2 empty · 0 → 5 ms', '27,000 > 24,000', 'HTTP 429 / 503', 'direct 0 polls / Q0', 'hypothetical pump Q2', 'weights + KV = ? GB']) {
      if (!haystack.includes(value.toLowerCase())) missing.push(value);
    }
  }
  return missing;
}

async function openPage(step, lang, width, entry, reduce = false) {
  const page = await browser.tab({ width, height: width <= 900 ? 844 : 900, mobile: width <= 900 });
  await page.goto(CHAPTER);
  await page.evaluate(`localStorage.setItem('lang', '${lang}'); localStorage.setItem('deep', '0')`);
  if (reduce) await page.evaluate(`window.matchMedia = ((original) => (query) => query.includes('prefers-reduced-motion') ? { matches: true, media: query, addEventListener() {}, removeEventListener() {} } : original(query))(window.matchMedia)`);
  if (entry === 'previous' && step > 1) {
    await page.goto(`${CHAPTER}?step=${step - 1}`);
    await sleep(900);
    await page.press('ArrowRight');
  } else {
    await page.goto(entry === 'direct' ? `${CHAPTER}?step=${step}` : CHAPTER);
  }
  await sleep(900);
  return page;
}

try {
  for (const step of onlyStep ? [onlyStep] : [1, 10]) {
    for (const [lang, width] of [['en', 1440], ['zh', 1440], ['zh', 390]].filter(([l, w]) => (!onlyLang || l === onlyLang) && (!onlyWidth || w === onlyWidth))) {
      for (const entry of ['direct', 'previous'].filter((value) => !onlyEntry || value === onlyEntry)) {
        const page = await openPage(step, lang, width, entry);
        const finalPhase = step === 1 ? 10 : 8;
        const states = [];
        let previousSignature = '';
        for (let phase = 0; phase <= finalPhase; phase++) {
          await page.evaluate(`new Promise((resolve, reject) => {
            const root = document.querySelector('.viz');
            const deadline = Date.now() + 22000;
            const poll = () => {
              if (root?.getAttribute('data-animation-step') === '${step - 1}' && root?.getAttribute('data-animation-phase') === '${phase}') { resolve(true); return; }
              if (Date.now() > deadline) { reject(new Error('phase timeout')); return; }
              setTimeout(poll, 25);
            };
            poll();
          })`);
          await sleep(180);
          const state = await page.evaluate(visibleState);
          if (state.error) throw new Error(state.stack || state.error);
          const signature = `${state.text}|${state.recap.map((card) => `${card.id}:${card.opacity}`).join(',')}`;
          check(signature !== previousSignature, `same mechanism signature at step ${step}, phase ${phase}, ${lang}/${width}/${entry}`);
          previousSignature = signature;
          check(state.counter === `${String(step).padStart(2, '0')} / 10`, `counter ${state.counter} at step ${step}`);
          check(state.finalPhase === finalPhase, `final phase metadata ${state.finalPhase} at step ${step}`);
          check(state.aria === state.caption, `ARIA/caption mismatch at step ${step}, phase ${phase}`);
          check(state.overflow.length === 0, `SVG overflow ${state.overflow.join(', ')} at step ${step}, phase ${phase}, ${width}`);
          check(state.overlaps.length === 0, `text overlap ${JSON.stringify(state.overlaps)} at step ${step}, phase ${phase}, ${width}`);
          check(state.minFont >= 10, `font ${state.minFont} at step ${step}, phase ${phase}, ${width}`);
          check(state.unresolvedColors.length === 0, `unresolved colours ${state.unresolvedColors.join(',')}`);
          if (width <= 900) check(state.controlsBottom <= 845, `controls bottom ${state.controlsBottom} at step ${step}, phase ${phase}`);
          states.push(state);
        }
        const finalText = states.at(-1).allText;
        const missing = requiredMissing(step, finalText);
        check(missing.length === 0, `missing final content ${missing.join(', ')} at step ${step}, ${lang}/${width}/${entry}`);
        const negative = step === 1 ? finalText.replace('1 × 16 = 16 GB', '') : finalText.replace('weights + KV = ? GB', '');
        check(requiredMissing(step, negative).length > 0, `negative control not detected at step ${step}`);
        report.negativeControlDetected = true;
        writeFileSync(join(OUT, `s${step}-${lang}-${width}-${entry}-final.png`), await page.screenshot());
        report.stage.push({ step, lang, width, entry, states: states.length, minFont: Math.min(...states.map((state) => state.minFont)), maxControlsBottom: Math.max(...states.map((state) => state.controlsBottom || 0)), finalText, phaseStates: states.map((state) => ({ phase: state.phase, text: state.text, recap: state.recap })) });
        await page.close();
      }
    }
    for (const [lang, width] of [['en', 1440], ['zh', 390]]) {
      const page = await openPage(step, lang, width, 'direct', true);
      await page.evaluate(`new Promise((resolve, reject) => {
        const root = document.querySelector('.viz');
        const deadline = Date.now() + 22000;
        const poll = () => {
          if (root?.getAttribute('data-animation-step') === '${step - 1}' && root?.getAttribute('data-animation-phase') === '${step === 1 ? 10 : 8}') { resolve(true); return; }
          if (Date.now() > deadline) { reject(new Error('reduced-motion timeout')); return; }
          setTimeout(poll, 25);
        };
        poll();
      })`);
      const state = await page.evaluate(visibleState);
      if (state.error) throw new Error(state.stack || state.error);
      check(state.phase === (step === 1 ? 10 : 8), `reduced motion did not settle at final phase, step ${step}`);
      check(requiredMissing(step, state.allText).length === 0, `reduced-motion content missing at step ${step}, ${lang}/${width}`);
      check(state.overflow.length === 0 && state.overlaps.length === 0, `reduced-motion geometry failure at step ${step}`);
      report.stage.push({ step, lang, width, entry: 'reduced', states: 1, minFont: state.minFont, maxControlsBottom: state.controlsBottom });
      writeFileSync(join(OUT, `s${step}-${lang}-${width}-reduced-final.png`), await page.screenshot());
      await page.close();
    }
    for (const lang of ['en', 'zh']) for (const width of [1440, 360, 390, 430]) {
      const page = await openPage(step, lang, width, 'direct');
      await page.evaluate(`document.querySelector('button.deep')?.click()`);
      await sleep(350);
      const state = await page.evaluate(`(() => {
        const body = document.querySelector('.deep-body');
        const panel = document.querySelector('#deep-panel');
        const bounds = body?.getBoundingClientRect();
        const offenders = [...(body?.querySelectorAll('.katex, table, code') || [])].filter((el) => {
          const r = el.getBoundingClientRect();
          return bounds && (r.left < bounds.left - 1 || r.right > bounds.right + 1);
        }).map((el) => el.tagName + ':' + el.textContent.slice(0, 90));
        return {
          expanded: document.querySelector('button.deep')?.getAttribute('aria-expanded'), open: panel?.open,
          focusInside: panel?.contains(document.activeElement),
          bodyOverflow: body ? body.scrollWidth - body.clientWidth : null,
          pageOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
          offenders, katexErrors: body?.querySelectorAll('.katex-error').length,
          title: document.querySelector('#deep-title')?.textContent.trim(),
          text: body?.textContent.replace(/\\s+/g, ' ').trim(),
        };
      })()`);
      check(state.expanded === 'true' && state.open && state.focusInside, `drawer interaction at step ${step}, ${lang}/${width}`);
      check(state.bodyOverflow <= 1 && state.pageOverflow <= 1 && state.offenders.length === 0, `drawer overflow at step ${step}, ${lang}/${width}: ${JSON.stringify(state)}`);
      check(state.katexErrors === 0, `KaTeX errors at step ${step}, ${lang}/${width}`);
      check(state.title.includes(`step ${step} of 10`) || state.title.includes(`第 ${step} / 10 步`), `drawer title ${state.title}`);
      const deepNeedles = step === 1
        ? ['Llama-3-8B/H100', 'ReferenceEncodeService', 'OmniScheduler', 'DirectResponseBody']
        : ['27,000', 'Q2', lang === 'zh' ? '第 7 章第 1 步' : 'Chapter 7 Step 1'];
      for (const needle of deepNeedles) check(state.text.includes(needle), `deep missing ${needle} at step ${step}, ${lang}/${width}`);
      writeFileSync(join(OUT, `s${step}-${lang}-${width}-deep.png`), await page.screenshot());
      await page.press('Tab');
      check(await page.evaluate(`document.querySelector('#deep-panel')?.contains(document.activeElement)`), `Tab escaped drawer at step ${step}, ${lang}/${width}`);
      await page.press('Escape');
      await sleep(180);
      check(await page.evaluate(`document.querySelector('button.deep')?.getAttribute('aria-expanded') === 'false' && document.activeElement === document.querySelector('button.deep')`), `focus return at step ${step}, ${lang}/${width}`);
      report.deep.push({ step, lang, width, bodyOverflow: state.bodyOverflow, pageOverflow: state.pageOverflow, offenders: state.offenders.length });
      await page.close();
    }
  }
} finally {
  await browser.close();
  writeFileSync(join(OUT, 'report.json'), JSON.stringify(report, null, 2));
}

console.log(JSON.stringify({ stageEntries: report.stage.length, stageStates: report.stage.reduce((sum, entry) => sum + entry.states, 0), deepEntries: report.deep.length, negativeControlDetected: report.negativeControlDetected, failures }, null, 2));
if (failures.length) process.exit(1);
