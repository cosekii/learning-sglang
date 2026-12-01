// Lane k1: targeted Omni-11 mechanism and presentation probe for Omni 07 Steps 2–3.
// This is not a full-EVAL verdict or a finding closure.
import { mkdirSync, writeFileSync } from 'node:fs';
import { launch, sleep } from '../../scripts/lib/browser.mjs';

const base = (process.env.BASE ?? 'http://localhost:4353/learning-sglang').replace(/\/$/, '');
const chapter = `${base}/omni/ch/07-shared-gpu-budgets/`;
const outDir = new URL('./omni11-steps2-3-audit/', import.meta.url).pathname;
mkdirSync(outDir, { recursive: true });

const STATE = `(() => {
  const root = document.querySelector('[data-animation-step]');
  const svg = document.querySelector('.canvas svg');
  const srect = svg.getBoundingClientRect();
  const visible = (el) => {
    const r = el.getBoundingClientRect();
    let opacity = 1;
    for (let node = el; node && node !== svg; node = node.parentElement) opacity *= Number(getComputedStyle(node).opacity);
    return r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== 'hidden' && opacity > 0.05;
  };
  const texts = [...svg.querySelectorAll('text')].filter((el) => el.textContent.trim() && visible(el));
  let minFont = Infinity;
  const boxes = texts.map((el) => {
    const r = el.getBoundingClientRect();
    minFont = Math.min(minFont, parseFloat(getComputedStyle(el).fontSize) * (srect.width / svg.viewBox.baseVal.width));
    return { x0: r.x, y0: r.y, x1: r.right, y1: r.bottom, text: el.textContent.slice(0, 40) };
  });
  const outOfSvg = boxes.filter((b) => b.x0 < srect.x - 1 || b.x1 > srect.right + 1);
  const overlaps = [];
  for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) {
    const a = boxes[i], b = boxes[j];
    if (Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0) > 2 && Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0) > 2) overlaps.push([a.text, b.text]);
  }
  const one = (kind, name) => [...svg.querySelectorAll('[data-capacity="' + kind + '"]')].find((el) => el.getAttribute('data-panel') === name);
  const width = (el) => Number(el?.getAttribute('width') ?? 0);
  const capacity = ['pass', 'fail'].map((name) => ({
    name,
    fractionWidth: width(one('fraction', name)),
    reserveWidth: width(one('reserve', name)),
    panelStroke: one('panel', name)?.getAttribute('stroke'),
    verdictVisible: one('verdict', name) ? visible(one('verdict', name)) : false,
  }));
  const kvOne = (kind, n) => [...svg.querySelectorAll('[data-kv="' + kind + '"]')].find((el) => el.getAttribute('data-case') === String(n));
  const kv = [0, 1, 2].map((n) => {
    const second = kvOne('second', n);
    const first = kvOne('first', n);
    const outcome = kvOne('outcome', n);
    return {
      engines: n,
      consumed: kvOne('consumed', n)?.textContent ?? '',
      firstVisible: first ? visible(first) : false,
      secondVisible: second ? visible(second) : false,
      secondAttempt: kvOne('second-attempt', n)?.textContent ?? '',
      outcomeVisible: outcome ? visible(outcome) : false,
    };
  });
  const dialog = document.querySelector('dialog.deep-panel');
  const body = dialog?.querySelector('.deep-body');
  const caption = document.querySelector('.caption');
  const captionSpan = caption?.querySelector('span');
  return {
    step: root.getAttribute('data-animation-step'),
    phase: root.getAttribute('data-animation-phase'),
    final: root.getAttribute('data-animation-final-phase'),
    counter: document.querySelector('.counter')?.textContent.replace(/\s+/g, ' ').trim(),
    language: document.documentElement.dataset.lang,
    stageText: texts.map((el) => el.textContent).join('|'),
    capacity,
    kv,
    mechanism: JSON.stringify({ capacity, kv, text: texts.map((el) => el.textContent) }),
    minFont: Math.round(minFont * 1000) / 1000,
    outOfSvg,
    overlaps,
    pageOverflow: document.documentElement.scrollWidth - innerWidth,
    deepOpen: dialog?.open ?? false,
    ariaExpanded: document.querySelector('button.deep')?.getAttribute('aria-expanded'),
    deepTitle: dialog?.querySelector('#deep-title')?.textContent ?? '',
    deepOverflow: body ? body.scrollWidth - body.clientWidth : 0,
    focusInside: dialog ? dialog.contains(document.activeElement) : null,
    captionClipped: caption && captionSpan ? captionSpan.getBoundingClientRect().height > caption.clientHeight + 1 : null,
  };
})()`;

const waitPhase = async (page, step, target, timeout = 24000) => {
  const start = Date.now();
  while (Date.now() - start < timeout) {
    const identity = await page.evaluate(`(() => { const root = document.querySelector('[data-animation-step]'); return [root?.getAttribute('data-animation-step'), root?.getAttribute('data-animation-phase')]; })()`);
    if (identity[0] === String(step - 1) && identity[1] === String(target)) return true;
    await sleep(60);
  }
  return false;
};
const setLang = async (page, lang, url) => {
  await page.goto(url);
  await page.evaluate(`localStorage.setItem('lang', '${lang}'); localStorage.setItem('deep', '0')`);
  await page.goto(url);
};

const browser = await launch({ port: 0 });
const failures = [];
const states = [];
const finalText = new Map();
const check = (condition, message) => { if (!condition) failures.push(message); };
const checkState = (name, step, lang, phase, state) => {
  check(state.step === String(step - 1) && state.phase === String(phase) && state.counter === `0${step} / 07`, `${name}: wrong identity`);
  check(state.language === lang, `${name}: wrong language`);
  check(state.minFont >= 10, `${name}: minimum font ${state.minFont}`);
  check(state.outOfSvg.length === 0 && state.overlaps.length === 0 && state.pageOverflow <= 0, `${name}: layout failure`);
  if (step === 2) {
    for (const panel of state.capacity) {
      const fraction = panel.name === 'pass' ? 40 : 72;
      check(panel.panelStroke === 'var(--line)', `${name}: ${panel.name} border reuses a data color`);
      check((phase >= 1) === (panel.fractionWidth > 0), `${name}: wrong fraction phase`);
      check((phase >= 2) === (panel.reserveWidth > 0), `${name}: wrong reserve phase`);
      check((phase >= 3) === panel.verdictVisible, `${name}: wrong verdict phase`);
      if (phase >= 2) check(Math.abs(panel.fractionWidth / fraction - panel.reserveWidth / 20) < 0.001, `${name}: panels do not share one scale`);
    }
  } else {
    for (const panel of state.kv) {
      if (panel.engines > 0) {
        check(panel.consumed.endsWith(`consumed=${phase >= 1}`), `${name}: wrong consumed flag for ${panel.engines} engines`);
        check(panel.firstVisible === (phase >= 1), `${name}: wrong first-claim phase`);
      }
      check(panel.outcomeVisible === (phase >= 3), `${name}: wrong outcome phase`);
      if (panel.engines === 2) {
        check(panel.secondVisible === (phase >= 2), `${name}: wrong second-attempt phase`);
        if (phase >= 2) check(panel.secondAttempt === (lang === 'zh' ? '第二次试领 ×' : '2nd try ×'), `${name}: second attempt is not labeled as an attempt`);
      }
    }
  }
};

try {
  for (const step of [2, 3]) {
    for (const combo of [
      { name: 'en-desktop', lang: 'en', tab: {} },
      { name: 'zh-desktop', lang: 'zh', tab: {} },
      { name: 'zh-390', lang: 'zh', tab: { width: 390, height: 844, mobile: true } },
    ]) {
      for (const entry of ['direct', 'previous']) {
        const page = await browser.tab(combo.tab);
        const name = `s${step}-${combo.name}-${entry}`;
        await setLang(page, combo.lang, `${chapter}?step=${entry === 'direct' ? step : step - 1}`);
        if (entry === 'previous') { await sleep(800); await page.press('ArrowRight'); }
        let priorMechanism = '';
        for (let phase = 0; phase <= 3; phase++) {
          const ok = await waitPhase(page, step, phase);
          await sleep(450);
          const state = await page.evaluate(STATE);
          states.push({ name, entry, ok, ...state });
          check(ok, `${name}-p${phase}: phase was not reached`);
          checkState(`${name}-p${phase}`, step, combo.lang, phase, state);
          if (phase > 0) check(state.mechanism !== priorMechanism, `${name}-p${phase}: no mechanism change from the previous phase`);
          priorMechanism = state.mechanism;
          writeFileSync(`${outDir}${name}-p${phase}.png`, await page.screenshot());
          if (phase === 3) {
            const key = `${step}-${combo.name}`;
            if (finalText.has(key)) check(finalText.get(key) === state.stageText, `${name}: direct/previous final text differs`);
            finalText.set(key, state.stageText);
          }
        }
        await page.close();
      }
    }
  }

  for (const step of [2, 3]) {
    for (const lang of ['en', 'zh']) {
      for (const width of [1440, 390]) {
        const page = await browser.tab(width === 1440 ? {} : { width, height: 844, mobile: true });
        const name = `s${step}-${lang}-${width}-deep`;
        await setLang(page, lang, `${chapter}?step=${step}`);
        await waitPhase(page, step, 3);
        await page.evaluate(`document.querySelector('button.deep').click()`);
        await sleep(400);
        const state = await page.evaluate(STATE);
        states.push({ name, moment: 'deep', ...state });
        check(state.deepOpen && state.ariaExpanded === 'true' && state.focusInside, `${name}: drawer/focus not open`);
        check(state.deepTitle.includes(String(step)) && state.deepOverflow <= 1 && state.pageOverflow <= 0, `${name}: wrong section or overflow`);
        check(state.minFont >= 10 && !state.captionClipped, `${name}: font/caption failure`);
        for (let i = 0; i < 6; i++) {
          await page.press('Tab');
          check(await page.evaluate(`document.querySelector('dialog.deep-panel').contains(document.activeElement)`), `${name}: Tab escaped at ${i + 1}`);
        }
        writeFileSync(`${outDir}${name}.png`, await page.screenshot());
        await page.press('Escape');
        await sleep(250);
        check(await page.evaluate(`document.activeElement === document.querySelector('button.deep')`), `${name}: focus did not return`);
        await page.close();
      }
    }
  }
} finally {
  await browser.close();
}
const entryCount = new Set(states.filter((state) => state.entry).map((state) => state.name)).size;
const stageStateCount = states.filter((state) => state.entry).length;
const deepStateCount = states.length - stageStateCount;
const report = { failures, entryCount, stageStateCount, deepStateCount, stateCount: states.length, states };
writeFileSync(`${outDir}report.json`, JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify({ failures, entryCount, stageStateCount, deepStateCount, stateCount: states.length }, null, 2));
process.exit(failures.length ? 1 : 0);
