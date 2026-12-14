import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { launch, sleep } from '../../scripts/lib/browser.mjs';

const base = process.env.BASE || 'http://localhost:4872/learning-sglang';
const chapter = `${base}/ml-sys/ch/38-benchmark-traffic/`;
const out = process.env.OUT || '.bot/out/ml176-audit';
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
  let minFont = Infinity, overlap = 0, outside = 0;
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
  const caption = document.querySelector('.caption');
  return {
    step: Number(fig.dataset.animationStep) + 1,
    phase: Number(fig.dataset.animationPhase),
    finalPhase: Number(fig.dataset.animationFinalPhase),
    counter: document.querySelector('.counter')?.textContent?.replaceAll(' ', ''),
    language: document.documentElement.dataset.lang,
    aria: svg.getAttribute('aria-label'),
    caption: caption?.textContent?.trim() ?? '',
    captionClipped: caption ? caption.scrollHeight > caption.clientHeight + 1 : true,
    controlsBottom: document.querySelector('.controls')?.getBoundingClientRect().bottom ?? -1,
    documentHeight: document.documentElement.scrollHeight,
    pageOverflow: document.documentElement.scrollWidth - innerWidth,
    minFont, overlap, outside, overlapPairs,
    texts: texts.map((el) => el.textContent).join('|'),
    e2eCells: [...svg.querySelectorAll('[data-e2e]')].filter(visible).map((el) => ({ id: el.dataset.e2e, value: el.textContent })),
    endCells: [...svg.querySelectorAll('[data-end]')].filter(visible).map((el) => ({ id: el.dataset.end, value: el.textContent })),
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
  check(state.step === 5 && state.counter === '05/06', `${name} p${wanted}: wrong step ${state.step} ${state.counter}`);
  check(state.phase === wanted, `${name}: wrong phase ${state.phase}, wanted ${wanted}`);
  check(state.language === combo.lang && state.aria === state.caption, `${name} p${wanted}: language or ARIA mismatch`);
  check(!state.captionClipped && state.pageOverflow <= 1, `${name} p${wanted}: caption or page overflow`);
  check(state.minFont >= 10, `${name} p${wanted}: font ${state.minFont}`);
  check(state.overlap === 0 && state.outside === 0, `${name} p${wanted}: overlap=${state.overlap} outside=${state.outside} ${state.overlapPairs.join(',')}`);
  if (combo.tab.mobile) check(state.controlsBottom > 0 && state.controlsBottom <= 844, `${name} p${wanted}: controls bottom ${state.controlsBottom}`);
  check(state.texts.includes(combo.lang === 'zh' ? 'E2E = 完成 − 启动' : 'E2E = END − START'), `${name} p${wanted}: E2E definition missing`);
  check(JSON.stringify(state.endCells) === JSON.stringify([{ id: 'A', value: '320' }, { id: 'B', value: '1100' }, { id: 'C', value: '1360' }, { id: 'D', value: '1800' }]), `${name} p${wanted}: wrong END cells ${JSON.stringify(state.endCells)}`);
  if (wanted === 0) check(state.texts.includes(combo.lang === 'zh' ? 'B 在 1,100 ms 失败' : 'B fails at 1,100 ms'), `${name} p0: failure premise missing`);
  if (wanted >= 1) {
    check(state.texts.includes('3 / 4') && state.texts.includes(combo.lang === 'zh' ? '成功' : 'succeeded'), `${name} p${wanted}: success count missing`);
    check(state.texts.includes(combo.tab.mobile ? 'E2E [300,300,300] ms' : 'E2E = [300, 300, 300] ms'), `${name} p${wanted}: wrong latency samples`);
    check(state.texts.includes(combo.lang === 'zh' ? 'B 被排除，不记成 0、null 或 ∞' : 'B is excluded, not counted as 0, null or ∞'), `${name} p${wanted}: B exclusion missing`);
    check(JSON.stringify(state.e2eCells) === JSON.stringify([{ id: 'A', value: '300' }, { id: 'C', value: '300' }, { id: 'D', value: '300' }]), `${name} p${wanted}: wrong per-request E2E cells ${JSON.stringify(state.e2eCells)}`);
  }
  if (wanted >= 2) check(state.texts.includes(combo.tab.mobile ? 'median 300 ms' : 'median = 300 ms'), `${name} p${wanted}: wrong median`);
  if (wanted >= 3) {
    check(state.texts.includes('3 ÷ (1800 ms ÷ 1000) = 1.67 requests/s'), `${name} p3: throughput changed`);
    check(state.texts.includes(combo.lang === 'zh' ? '分母保留完整的 1,800 ms' : 'the full 1,800 ms stays in the denominator'), `${name} p3: wall time changed`);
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
      const name = `s5-${combo.name}-${entry}`;
      entries.add(name);
      await page.goto(base);
      await page.evaluate(`localStorage.setItem('lang', '${combo.lang}'); localStorage.setItem('deep', '0')`);
      await page.goto(`${chapter}?step=${entry === 'direct' ? 5 : 4}`);
      await waitFor(page, `document.querySelector('figure.viz')?.dataset.animationStep === '${entry === 'direct' ? 4 : 3}'`);
      if (entry === 'previous') await page.press('ArrowRight');
      await waitFor(page, `document.querySelector('figure.viz')?.dataset.animationStep === '4'`);
      const wantedPhases = entry === 'direct' ? [0, 1, 2, 3] : [0, 3];
      const signatures = [];
      let finalText = '';
      for (const wanted of wantedPhases) {
        await waitFor(page, `document.querySelector('figure.viz')?.dataset.animationPhase === '${wanted}'`);
        await sleep(350);
        const state = await page.evaluate(probe);
        states.push({ name, entry, ...state });
        checkStage(state, wanted, combo, name);
        signatures.push([state.texts, ...state.e2eCells.map((cell) => `${cell.id}:${cell.value}`)].join('|'));
        if (wanted === 3) {
          if (finalText && finalText !== state.texts) check(false, `${name}: direct and previous final states differ`);
          finalText = state.texts;
          writeFileSync(join(out, `${name}-p3.png`), await page.screenshot());
        }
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

  for (const combo of [combos[0], combos[4]]) {
    const page = await browser.tab({ ...combo.tab, reducedMotion: true });
    const name = `s5-${combo.name}-reduced`;
    await page.goto(base);
    await page.evaluate(`localStorage.setItem('lang', '${combo.lang}'); localStorage.setItem('deep', '0')`);
    await page.goto(`${chapter}?step=5`);
    await waitFor(page, `document.querySelector('figure.viz')?.dataset.animationPhase === '3'`);
    const state = await page.evaluate(probe);
    states.push({ name, entry: 'reduced', ...state });
    checkStage(state, 3, combo, name);
    const ordinary = states.find((candidate) => candidate.name === `s5-${combo.name}-direct` && candidate.phase === 3);
    const withoutLoops = (text = '') => text.replace(/^(loops|循环)\|/, '');
    check(ordinary && withoutLoops(ordinary.texts) === withoutLoops(state.texts), `${name}: reduced final mechanism differs`);
    writeFileSync(join(out, `${name}-p3.png`), await page.screenshot());
    await page.close();
  }
} finally {
  await browser.close();
}

const stageStates = states.length;
const minFont = Math.min(...states.map((state) => state.minFont));
const maxPhoneControlsBottom = Math.max(...states.filter((state) => state.name.includes('-360') || state.name.includes('-390') || state.name.includes('-430')).map((state) => state.controlsBottom));
const summary = { failures, entries: entries.size, stageStates, reducedStates: 2, minFont, maxPhoneControlsBottom, mechanismTransitions, mechanismChecks };
writeFileSync(join(out, 'report.json'), JSON.stringify({ ...summary, states }, null, 2));
console.log(JSON.stringify(summary, null, 2));
process.exitCode = failures.length ? 1 : 0;
