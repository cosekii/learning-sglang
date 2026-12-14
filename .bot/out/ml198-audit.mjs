import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { launch, sleep } from '../../scripts/lib/browser.mjs';

const base = process.env.BASE || 'http://localhost:4875/learning-sglang';
const chapter = `${base}/ml-sys/ch/30-pipeline-microbatches/`;
const out = process.env.OUT || '.bot/out/ml198-audit';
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
    for (let node = el; node; node = node.parentElement) {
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
    id: el.getAttribute('data-prefill-cell') || (el.hasAttribute('data-decode-current') ? 'current' : 'future'),
    state: el.getAttribute('data-state'), fill: getComputedStyle(el).fill,
    bottom: el.getBoundingClientRect().bottom,
  }));
  const caption = document.querySelector('.caption');
  const prefill = cells('[data-prefill-cell]');
  const decode = [...cells('[data-decode-current]'), ...cells('[data-decode-future]')];
  return {
    step: Number(fig.dataset.animationStep) + 1,
    phase: Number(fig.dataset.animationPhase),
    counter: document.querySelector('.counter')?.textContent?.replaceAll(' ', ''),
    language: document.documentElement.dataset.lang,
    aria: svg.getAttribute('aria-label'),
    caption: caption?.textContent?.trim() ?? '',
    captionTop: caption?.getBoundingClientRect().top ?? -1,
    captionClipped: caption ? caption.scrollHeight > caption.clientHeight + 1 : true,
    controlsBottom: document.querySelector('.controls')?.getBoundingClientRect().bottom ?? -1,
    documentHeight: document.documentElement.scrollHeight,
    svgHeight: svgRect.height,
    pageOverflow: document.documentElement.scrollWidth - innerWidth,
    minFont, outside, overlapPairs, outsidePairs,
    mechanismBelowFold: [...prefill, ...decode].filter((cell) => cell.bottom > 844).map((cell) => cell.id),
    texts: texts.map((el) => el.textContent).join('|'),
    prefill, decode,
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
  check(state.step === 8 && state.counter === '08/08', `${name} p${wanted}: wrong step or counter ${state.counter}`);
  check(state.phase === wanted, `${name}: wrong phase ${state.phase}, wanted ${wanted}`);
  check(state.language === combo.lang && state.aria === state.caption, `${name} p${wanted}: language or ARIA mismatch`);
  check(!state.captionClipped && state.pageOverflow <= 1, `${name} p${wanted}: caption or page overflow`);
  check(state.minFont >= 10, `${name} p${wanted}: font ${state.minFont}`);
  check(state.outside === 0 && state.overlapPairs.length === 0, `${name} p${wanted}: outside=${state.outside} ${state.outsidePairs.join(',')} overlaps=${state.overlapPairs.join(',')}`);
  const zh = combo.lang === 'zh';
  const mobile = combo.tab.mobile;
  const required = zh
    ? [mobile ? '下一个 token 依赖当前 token' : '下一个 token 依赖当前 token', 'PREFILL · 一个已有 prompt', '每个已有分块 = 一个 microbatch']
    : [mobile ? 'next token needs the current token' : 'the next token depends on the current one', 'PREFILL · one existing prompt', 'each existing chunk = one microbatch'];
  for (const text of required) check(state.texts.includes(text), `${name} p${wanted}: missing definition ${text}`);
  if (wanted === 0) check(!state.texts.includes(zh ? 't1 可以前进' : 't1 can advance'), `${name} p0: decode advanced early`);
  if (wanted >= 1) check(state.texts.includes(zh ? 't1 可以前进' : 't1 can advance'), `${name} p${wanted}: t1 advancement missing`);
  if (wanted >= 2) check(state.texts.includes(zh ? (mobile ? 't2 尚未生成' : 't2 = 尚未生成') : 't2 = not generated'), `${name} p${wanted}: future-token boundary missing`);
  if (wanted >= 3) {
    check(state.prefill.length === 10, `${name}: prefill stage-slot count ${state.prefill.length}`);
    check(state.prefill.filter((cell) => cell.state === 'compute').length === 8, `${name}: prefill compute count changed`);
    for (const chunk of ['p1', 'p2', 'p3', 'p4']) check(state.texts.includes(chunk), `${name}: missing ${chunk}`);
  }
  if (wanted === 4) {
    const close = zh
      ? mobile ? 'PP 按层拆分 · 已有工作重叠' : 'PP 按层拆分 · microbatch 重叠已有工作'
      : mobile ? 'PP splits layers · existing work overlaps' : 'PP splits layers · microbatches overlap existing work';
    check(state.texts.includes(close), `${name}: closing mechanism missing`);
    const bubbles = mobile
      ? zh ? '填入／收尾气泡仍在' : 'fill/drain bubbles'
      : zh ? '剩余气泡 = 填入和收尾的空闲格' : 'remaining bubbles = fill and drain idle cells';
    check(state.texts.includes(bubbles), `${name}: fill/drain boundary missing`);
  }
  if (mobile) {
    check(state.controlsBottom > 0 && state.controlsBottom <= 844, `${name} p${wanted}: controls bottom ${state.controlsBottom}`);
    check(state.captionTop > 0 && state.captionTop < 844, `${name} p${wanted}: caption top ${state.captionTop}`);
    check(state.mechanismBelowFold.length === 0, `${name} p${wanted}: mechanism below fold ${state.mechanismBelowFold.join(',')}`);
  }
}

const combos = [
  { name: 'en-desktop', lang: 'en', tab: {} },
  { name: 'zh-desktop', lang: 'zh', tab: {} },
  { name: 'en-360', lang: 'en', tab: { width: 360, height: 844, mobile: true } },
  { name: 'en-390', lang: 'en', tab: { width: 390, height: 844, mobile: true } },
  { name: 'en-430', lang: 'en', tab: { width: 430, height: 844, mobile: true } },
  { name: 'zh-360', lang: 'zh', tab: { width: 360, height: 844, mobile: true } },
  { name: 'zh-390', lang: 'zh', tab: { width: 390, height: 844, mobile: true } },
  { name: 'zh-430', lang: 'zh', tab: { width: 430, height: 844, mobile: true } },
];

try {
  for (const combo of combos) {
    const finalText = new Map();
    for (const entry of ['direct', 'previous']) {
      const page = await browser.tab(combo.tab);
      const name = `s8-${combo.name}-${entry}`;
      entries.add(name);
      await page.goto(base);
      await page.evaluate(`localStorage.setItem('lang', '${combo.lang}'); localStorage.setItem('deep', '0')`);
      await page.goto(`${chapter}?step=${entry === 'direct' ? 8 : 7}`);
      await waitFor(page, `document.querySelector('figure.viz')?.dataset.animationStep === '${entry === 'direct' ? 7 : 6}'`);
      if (entry === 'previous') await page.press('ArrowRight');
      await waitFor(page, `document.querySelector('figure.viz')?.dataset.animationStep === '7'`);
      const wantedPhases = entry === 'direct' ? [0, 1, 2, 3, 4] : [0, 4];
      const signatures = [];
      for (const wanted of wantedPhases) {
        await waitFor(page, `document.querySelector('figure.viz')?.dataset.animationPhase === '${wanted}'`);
        await sleep(150);
        const state = await page.evaluate(probe);
        states.push({ name, entry, ...state });
        checkStage(state, wanted, combo, name);
        signatures.push([state.texts, ...state.prefill, ...state.decode].flatMap((cell) => typeof cell === 'string' ? cell : `${cell.id}:${cell.state}:${cell.fill}`).join('|'));
        if (wanted === 4) {
          if (finalText.has(combo.name)) check(finalText.get(combo.name) === state.texts, `${name}: direct and previous final states differ`);
          finalText.set(combo.name, state.texts);
        }
        if (entry === 'direct' && (combo.name === 'en-desktop' || combo.tab.mobile)) {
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
  for (const combo of [combos[0], combos[4]]) {
    const page = await browser.tab({ ...combo.tab, reducedMotion: true });
    const name = `s8-${combo.name}-reduced`;
    entries.add(name);
    await page.goto(base);
    await page.evaluate(`localStorage.setItem('lang', '${combo.lang}'); localStorage.setItem('deep', '0')`);
    await page.goto(`${chapter}?step=8`);
    await waitFor(page, `document.querySelector('figure.viz')?.dataset.animationPhase === '4'`);
    const state = await page.evaluate(probe);
    states.push({ name, entry: 'reduced', ...state });
    checkStage(state, 4, combo, name);
    const ordinary = states.find((candidate) => candidate.name === `s8-${combo.name}-direct` && candidate.phase === 4);
    const withoutLoops = (text = '') => text.replace(/^(loops|循环)\|/, '');
    check(ordinary && withoutLoops(ordinary.texts) === withoutLoops(state.texts), `${name}: reduced final mechanism differs`);
    writeFileSync(join(out, `${name}-p4.png`), await page.screenshot());
    await page.close();
  }
} finally {
  await browser.close();
}

const phoneStates = states.filter((state) => /-360|-390|-430/.test(state.name));
const summary = {
  failures, entries: entries.size, stageStates: states.length, reducedStates: 2,
  minFont: Math.min(...states.map((state) => state.minFont)),
  maxPhoneControlsBottom: Math.max(...phoneStates.map((state) => state.controlsBottom)),
  maxPhoneDocumentHeight: Math.max(...phoneStates.map((state) => state.documentHeight)),
  mechanismTransitions, mechanismChecks,
};
writeFileSync(join(out, 'report.json'), JSON.stringify({ ...summary, states }, null, 2));
console.log(JSON.stringify(summary, null, 2));
process.exitCode = failures.length ? 1 : 0;
