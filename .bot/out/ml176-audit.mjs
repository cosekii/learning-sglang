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
const finalTexts = new Map();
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
    startCells: [...svg.querySelectorAll('[data-start]')].filter(visible).map((el) => ({ id: el.dataset.start, value: el.textContent })),
    endCells: [...svg.querySelectorAll('[data-end]')].filter(visible).map((el) => ({ id: el.dataset.end, value: el.textContent })),
    outcomeCells: [...svg.querySelectorAll('[data-outcome]')].filter(visible).map((el) => ({ id: el.dataset.outcome, value: el.textContent })),
    e2eCells: [...svg.querySelectorAll('[data-e2e]')].filter(visible).map((el) => ({ id: el.dataset.e2e, value: el.textContent })),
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

const ids = ['A', 'B', 'C', 'D'];
const actualStarts = [20, 500, 1060, 1500];
const terminalTimes = [320, 1100, 1360, 1800];
const startPhases = [0, 0, 1, 4];
const terminalPhases = [0, 2, 3, 5];
const succeeded = [true, false, true, true];

function expectedCells(wanted, lang, field) {
  return ids.map((id, i) => {
    const started = wanted >= startPhases[i];
    const terminal = wanted >= terminalPhases[i];
    let value = '—';
    if (field === 'start' && started) value = `${actualStarts[i]}`;
    if (field === 'end' && terminal) value = `${terminalTimes[i]}`;
    if (field === 'outcome') {
      if (!started) value = lang === 'zh' ? '未启动' : 'not sent';
      else if (!terminal) value = lang === 'zh' ? '等待' : 'waiting';
      else if (succeeded[i]) value = lang === 'zh' ? '成功' : 'success';
      else value = lang === 'zh' ? '失败 · 终结' : 'failed · terminal';
    }
    if (field === 'e2e' && terminal) value = succeeded[i] ? '300' : lang === 'zh' ? '无样本' : 'no sample';
    return { id, value };
  });
}

function checkStage(state, wanted, combo, name) {
  check(state.step === 5 && state.counter === '05/06', `${name} p${wanted}: wrong step ${state.step} ${state.counter}`);
  check(state.phase === wanted, `${name}: wrong phase ${state.phase}, wanted ${wanted}`);
  check(state.finalPhase === 8, `${name} p${wanted}: final phase ${state.finalPhase}, wanted 8`);
  check(state.language === combo.lang && state.aria === state.caption, `${name} p${wanted}: language or ARIA mismatch`);
  check(!state.captionClipped && state.pageOverflow <= 1, `${name} p${wanted}: caption or page overflow`);
  check(state.minFont >= 10, `${name} p${wanted}: font ${state.minFont}`);
  check(state.overlap === 0 && state.outside === 0, `${name} p${wanted}: overlap=${state.overlap} outside=${state.outside} ${state.overlapPairs.join(',')}`);
  if (combo.tab.mobile) check(state.controlsBottom > 0 && state.controlsBottom <= 844, `${name} p${wanted}: controls bottom ${state.controlsBottom}`);
  check(state.texts.includes(combo.lang === 'zh' ? 'E2E = 完成 − 启动' : 'E2E = END − START'), `${name} p${wanted}: E2E definition missing`);
  for (const field of ['start', 'end', 'outcome', 'e2e']) {
    const actual = state[`${field}Cells`];
    const expected = expectedCells(wanted, combo.lang, field);
    check(JSON.stringify(actual) === JSON.stringify(expected), `${name} p${wanted}: wrong ${field} cells ${JSON.stringify(actual)}, wanted ${JSON.stringify(expected)}`);
  }
  const successCount = 1 + (wanted >= 3 ? 1 : 0) + (wanted >= 5 ? 1 : 0);
  const sampleValues = wanted >= 5 ? [300, 300, 300] : wanted >= 3 ? [300, 300] : [300];
  const sampleText = combo.tab.mobile ? `E2E [${sampleValues.join(',')}] ms` : `E2E = [${sampleValues.join(', ')}] ms`;
  check(state.texts.includes(`${successCount} / 4`), `${name} p${wanted}: success/total should be ${successCount}/4`);
  check(state.texts.includes(sampleText), `${name} p${wanted}: missing ${sampleText}`);
  if (combo.tab.mobile) {
    const finalTitle = combo.lang === 'zh' ? '4 个请求，3 个成功' : '3 / 4 succeeded';
    if (wanted < 5) check(!state.texts.includes(finalTitle), `${name} p${wanted}: final phone title revealed before D completes`);
    else check(state.texts.includes(finalTitle), `${name} p${wanted}: final phone title missing after D completes`);
  }
  if (wanted < 2) {
    check(!state.texts.includes(combo.lang === 'zh' ? '失败 · 终结' : 'failed · terminal'), `${name} p${wanted}: B failed before 1,100 ms`);
  } else {
    check(state.texts.includes(combo.lang === 'zh' ? 'B 被排除，不记成 0、null 或 ∞' : 'B is excluded, not counted as 0, null or ∞'), `${name} p${wanted}: B exclusion missing`);
  }
  if (wanted === 2) {
    check(state.texts.includes(combo.lang === 'zh' ? '历时 600 ms' : '600 ms elapsed') && state.texts.includes('1,100 ms'), `${name} p2: failure timestamp or elapsed time missing`);
    check(state.texts.includes(combo.lang === 'zh' ? '不再有事件' : 'no more events'), `${name} p2: terminal not explained`);
  }
  check(wanted >= 7 || !state.texts.includes(combo.lang === 'zh' ? '墙钟 = 1,800 ms' : 'wall = 1,800 ms'), `${name} p${wanted}: wall time revealed before the median`);
  check(wanted >= 6 || !state.texts.includes('median'), `${name} p${wanted}: median revealed before all successes complete`);
  check(wanted >= 8 || !state.texts.includes('1.67 requests/s'), `${name} p${wanted}: throughput revealed before wall time`);
  if (wanted >= 6) check(state.texts.includes(combo.lang === 'zh' ? '中间值' : 'middle value') && state.texts.includes('300 ms'), `${name} p${wanted}: median or middle-value explanation missing`);
  if (wanted >= 7) check(state.texts.includes(combo.lang === 'zh' ? '墙钟 = 1,800 ms' : 'wall = 1,800 ms'), `${name} p${wanted}: wall time missing after the median`);
  if (wanted >= 8) {
    check(state.texts.includes('3 ÷ (1800 ms ÷ 1000) = 1.67 requests/s'), `${name} p8: throughput changed`);
    if (!combo.tab.mobile) check(state.texts.includes(combo.lang === 'zh' ? '分母保留完整的 1,800 ms' : 'the full 1,800 ms stays in the denominator'), `${name} p8: wall time changed`);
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
      const wantedPhases = entry === 'direct' ? [0, 1, 2, 3, 4, 5, 6, 7, 8] : [0, 2, 5, 6, 7, 8];
      const signatures = [];
      for (const wanted of wantedPhases) {
        await waitFor(page, `document.querySelector('figure.viz')?.dataset.animationPhase === '${wanted}'`);
        await sleep(350);
        const state = await page.evaluate(probe);
        states.push({ name, entry, ...state });
        checkStage(state, wanted, combo, name);
        signatures.push([state.texts, ...state.e2eCells.map((cell) => `${cell.id}:${cell.value}`)].join('|'));
        if ([0, 2, 5, 6, 7, 8].includes(wanted)) writeFileSync(join(out, `${name}-p${wanted}.png`), await page.screenshot());
        if (wanted === 8) {
          const finalKey = `s5-${combo.name}`;
          if (finalTexts.has(finalKey)) check(finalTexts.get(finalKey) === state.texts, `${name}: direct and previous final states differ`);
          finalTexts.set(finalKey, state.texts);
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
    await waitFor(page, `document.querySelector('figure.viz')?.dataset.animationPhase === '8'`);
    const state = await page.evaluate(probe);
    states.push({ name, entry: 'reduced', ...state });
    checkStage(state, 8, combo, name);
    const ordinary = states.find((candidate) => candidate.name === `s5-${combo.name}-direct` && candidate.phase === 8);
    const withoutLoops = (text = '') => text.replace(/^(loops|循环)\|/, '');
    check(ordinary && withoutLoops(ordinary.texts) === withoutLoops(state.texts), `${name}: reduced final mechanism differs`);
    writeFileSync(join(out, `${name}-p8.png`), await page.screenshot());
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
