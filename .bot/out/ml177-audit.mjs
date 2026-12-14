import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { launch, sleep } from '../../scripts/lib/browser.mjs';

const base = process.env.BASE || 'http://localhost:4873/learning-sglang';
const chapter = `${base}/ml-sys/ch/30-pipeline-microbatches/`;
const out = process.env.OUT || '.bot/out/ml177-audit';
const selected = (process.env.STEPS || '1,7,8').split(',').map(Number);
const finalPhases = { 1: 3, 7: 3, 8: 4 };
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
  const texts = [...svg.querySelectorAll('text')].filter((el) => visible(el) && !el.classList.contains('loops'));
  const svgRect = svg.getBoundingClientRect();
  const scale = svgRect.width / svg.viewBox.baseVal.width;
  const boxes = texts.map((el) => el.getBoundingClientRect());
  let minFont = Infinity, outside = 0;
  const overlapPairs = [], outsidePairs = [];
  texts.forEach((el, i) => {
    minFont = Math.min(minFont, parseFloat(getComputedStyle(el).fontSize) * scale);
    const a = boxes[i];
    if (a.left < svgRect.left - 1 || a.right > svgRect.right + 1 || a.top < svgRect.top - 1 || a.bottom > svgRect.bottom + 1) {
      outside++;
      outsidePairs.push(el.textContent + ': ' + (a.left - svgRect.left) + ',' + (a.top - svgRect.top) + ',' + (a.right - svgRect.right) + ',' + (a.bottom - svgRect.bottom));
    }
    for (let j = i + 1; j < boxes.length; j++) {
      const b = boxes[j];
      if (a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1) {
        overlapPairs.push(texts[i].textContent + ' <-> ' + texts[j].textContent);
      }
    }
  });
  const cells = (selector) => [...svg.querySelectorAll(selector)].filter(visible).map((el) => ({
    id: el.getAttribute('data-single-cell') || el.getAttribute('data-original-group') || el.getAttribute('data-smaller-group') || el.getAttribute('data-prefill-cell') || el.getAttribute('data-decode-current') || el.getAttribute('data-decode-future'),
    state: el.getAttribute('data-state'), text: el.textContent,
  }));
  const caption = document.querySelector('.caption');
  return {
    step: Number(fig.dataset.animationStep) + 1,
    phase: Number(fig.dataset.animationPhase),
    counter: document.querySelector('.counter')?.textContent?.replaceAll(' ', ''),
    language: document.documentElement.dataset.lang,
    aria: svg.getAttribute('aria-label'),
    caption: caption?.textContent?.trim() ?? '',
    captionClipped: caption ? caption.scrollHeight > caption.clientHeight + 1 : true,
    controlsBottom: document.querySelector('.controls')?.getBoundingClientRect().bottom ?? -1,
    documentHeight: document.documentElement.scrollHeight,
    pageOverflow: document.documentElement.scrollWidth - innerWidth,
    minFont, outside, overlapPairs, outsidePairs,
    texts: texts.map((el) => el.textContent).join('|'),
    single: cells('[data-single-cell]'), original: cells('[data-original-group]'), smaller: cells('[data-smaller-group]'),
    prefill: cells('[data-prefill-cell]'), decodeCurrent: cells('[data-decode-current]'), decodeFuture: cells('[data-decode-future]'),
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
  const finalPhase = finalPhases[state.step];
  check(state.counter === `${String(state.step).padStart(2, '0')}/08`, `${name} p${wanted}: wrong counter ${state.counter}`);
  check(state.phase === wanted, `${name}: wrong phase ${state.phase}, wanted ${wanted}`);
  check(state.language === combo.lang && state.aria === state.caption, `${name} p${wanted}: language or ARIA mismatch`);
  check(!state.captionClipped && state.pageOverflow <= 1, `${name} p${wanted}: caption or page overflow`);
  check(state.minFont >= 10, `${name} p${wanted}: font ${state.minFont}`);
  check(state.outside === 0 && state.overlapPairs.length === 0, `${name} p${wanted}: outside=${state.outside} ${state.outsidePairs.join(',')} overlaps=${state.overlapPairs.join(',')}`);
  if (combo.tab.mobile) check(state.controlsBottom > 0 && state.controlsBottom <= 844, `${name} p${wanted}: controls bottom ${state.controlsBottom}`);
  const zh = combo.lang === 'zh';
  if (state.step === 1) {
    for (const required of zh
      ? ['A = 一组请求 · slot = 一列时间', 'stage-slot = 一段在一列的一格', combo.tab.mobile ? 'KV = 已存 token 历史' : '已存 token 历史（KV）', combo.tab.mobile ? '激活 = 层输出' : '激活 = A 的层输出']
      : ['A = one request group · slot = one time column', 'stage-slot = one stage’s cell in that column', combo.tab.mobile ? 'KV = saved token history' : 'saved token history (KV)', combo.tab.mobile ? 'activation = layer output' : 'activation = A’s layer output']) {
      check(state.texts.includes(required), `${name} p${wanted}: missing definition ${required}`);
    }
    check(state.single.length === 4, `${name} p${wanted}: expected four single-group cells`);
    if (wanted === 0) check(state.single.every((cell) => cell.state === 'waiting' || cell.state === 'idle'), `${name} p0: computation revealed early`);
    if (wanted >= 1) check(state.single.find((cell) => cell.id === '0-0')?.state === 'compute', `${name} p${wanted}: A missing at S0 slot 1`);
    if (wanted >= 2) check(state.single.find((cell) => cell.id === '1-1')?.state === 'compute', `${name} p${wanted}: A missing at S1 slot 2`);
    if (wanted === finalPhase) {
      check(state.texts.includes('2') && state.texts.includes('4'), `${name}: final cell count missing`);
      check(state.texts.includes(zh ? '不同组可以同时计算' : 'different groups can overlap'), `${name}: overlap scope missing`);
    }
  } else if (state.step === 7) {
    for (const required of zh
      ? ['一个框 = 一个 microbatch，不是时间片', '4 个请求组 microbatch']
      : ['one box = one microbatch, not a time slot', '4 request-group microbatches']) {
      check(state.texts.includes(required), `${name} p${wanted}: missing microbatch definition ${required}`);
    }
    check(state.original.length === 4, `${name} p${wanted}: original microbatch count changed`);
    if (wanted === 0) check(state.smaller.length === 0, `${name} p0: smaller microbatches revealed early`);
    if (wanted >= 1) {
      check(state.smaller.length === 8, `${name} p${wanted}: smaller microbatch count ${state.smaller.length}`);
      check(state.texts.includes(zh ? '8 个更小 microbatch · A = A1 + A2' : '8 smaller microbatches · A = A1 + A2'), `${name}: split identity missing`);
    }
    if (wanted >= 2) check(state.texts.includes(zh ? '4 → 8 次交接' : '4 → 8 hand-offs'), `${name}: hand-off count missing`);
  } else if (state.step === 8) {
    for (const required of zh
      ? ['在当前 token 后生成下一个 token', 'PREFILL · 处理一个已有 prompt', 'chunk = 连续一段 prompt = 一个 microbatch']
      : ['generate the next token after the current one', 'PREFILL · process an existing prompt', 'chunk = one contiguous prompt piece = one microbatch']) {
      check(state.texts.includes(required), `${name} p${wanted}: missing decode/prefill/chunk definition ${required}`);
    }
    if (wanted >= 2) check(state.texts.includes('t2 = not generated') || state.texts.includes('t2 = 尚未生成'), `${name}: future-token boundary missing`);
    if (wanted >= 3) {
      check(state.prefill.length === 10, `${name}: prefill stage-slot count ${state.prefill.length}`);
      check(state.prefill.filter((cell) => cell.state === 'compute').length === 8, `${name}: prefill compute count changed`);
    }
    if (wanted === finalPhase) {
      check(state.texts.includes(zh ? '每个分块都走 S0 → S1' : 'Each chunk goes S0 → S1'), `${name}: per-chunk order missing`);
      check(state.texts.includes(zh ? '不同分块在第 2–4 片重叠' : 'different chunks overlap in slots 2–4'), `${name}: cross-chunk overlap missing`);
    }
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
  for (const step of selected) for (const combo of combos) {
    const finalText = new Map();
    for (const entry of step === 1 ? ['direct'] : ['direct', 'previous']) {
      const page = await browser.tab(combo.tab);
      const name = `s${step}-${combo.name}-${entry}`;
      entries.add(name);
      await page.goto(base);
      await page.evaluate(`localStorage.setItem('lang', '${combo.lang}'); localStorage.setItem('deep', '0')`);
      await page.goto(`${chapter}?step=${entry === 'direct' ? step : step - 1}`);
      await waitFor(page, `document.querySelector('figure.viz')?.dataset.animationStep === '${entry === 'direct' ? step - 1 : step - 2}'`);
      if (entry === 'previous') await page.press('ArrowRight');
      await waitFor(page, `document.querySelector('figure.viz')?.dataset.animationStep === '${step - 1}'`);
      const wantedPhases = entry === 'direct' ? Array.from({ length: finalPhases[step] + 1 }, (_, i) => i) : [0, finalPhases[step]];
      const signatures = [];
      for (const wanted of wantedPhases) {
        await waitFor(page, `document.querySelector('figure.viz')?.dataset.animationPhase === '${wanted}'`);
        await sleep(200);
        const state = await page.evaluate(probe);
        states.push({ name, entry, ...state });
        checkStage(state, wanted, combo, name);
        signatures.push([state.texts, ...state.single, ...state.smaller, ...state.prefill, ...state.decodeFuture].flatMap((cell) => typeof cell === 'string' ? cell : `${cell.id}:${cell.state}:${cell.text}`).join('|'));
        if (wanted === finalPhases[step]) {
          if (finalText.has(combo.name)) check(finalText.get(combo.name) === state.texts, `${name}: direct and previous final states differ`);
          finalText.set(combo.name, state.texts);
        }
        if (entry === 'direct' && (combo.name === 'en-desktop' || combo.name === 'zh-390') && (wanted === 0 || wanted === finalPhases[step])) {
          writeFileSync(join(out, `${name}-p${wanted}.png`), await page.screenshot());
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
  for (const step of selected) for (const combo of [combos[0], combos[4]]) {
    const page = await browser.tab({ ...combo.tab, reducedMotion: true });
    const name = `s${step}-${combo.name}-reduced`;
    await page.goto(base);
    await page.evaluate(`localStorage.setItem('lang', '${combo.lang}'); localStorage.setItem('deep', '0')`);
    await page.goto(`${chapter}?step=${step}`);
    await waitFor(page, `document.querySelector('figure.viz')?.dataset.animationPhase === '${finalPhases[step]}'`);
    const state = await page.evaluate(probe);
    states.push({ name, entry: 'reduced', ...state });
    checkStage(state, finalPhases[step], combo, name);
    const ordinary = states.find((candidate) => candidate.name === `s${step}-${combo.name}-direct` && candidate.phase === finalPhases[step]);
    const withoutLoops = (text = '') => text.replace(/^(loops|循环)\|/, '');
    check(ordinary && withoutLoops(ordinary.texts) === withoutLoops(state.texts), `${name}: reduced final mechanism differs`);
    writeFileSync(join(out, `${name}-p${finalPhases[step]}.png`), await page.screenshot());
    await page.close();
  }
} finally {
  await browser.close();
}

const minFont = Math.min(...states.map((state) => state.minFont));
const phoneStates = states.filter((state) => /-360|-390|-430/.test(state.name));
const summary = {
  failures, entries: entries.size, stageStates: states.length, reducedStates: selected.length * 2,
  minFont, maxPhoneControlsBottom: Math.max(...phoneStates.map((state) => state.controlsBottom)),
  mechanismTransitions, mechanismChecks,
};
writeFileSync(join(out, 'report.json'), JSON.stringify({ ...summary, states }, null, 2));
console.log(JSON.stringify(summary, null, 2));
process.exitCode = failures.length ? 1 : 0;
