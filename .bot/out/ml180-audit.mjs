import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { launch, sleep } from '../../scripts/lib/browser.mjs';

const base = process.env.BASE || 'http://localhost:4877/learning-sglang';
const chapter = `${base}/ml-sys/ch/30-pipeline-microbatches/`;
const out = process.env.OUT || '.bot/out/ml180-audit';
mkdirSync(out, { recursive: true });
const browser = await launch({ port: 0 });
const failures = [];
const states = [];
const deepStates = [];
const entries = new Set();
let mechanismTransitions = 0;
let mechanismChecks = 0;
const check = (condition, message) => { if (!condition) failures.push(message); };
const near = (actual, expected) => Math.abs(actual - expected) < 0.001;

const probe = `(() => { try {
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
  let minFont = Infinity;
  const overlapPairs = [], outsidePairs = [], panelOverflow = [];
  texts.forEach((el, i) => {
    minFont = Math.min(minFont, parseFloat(getComputedStyle(el).fontSize) * scale);
    const a = boxes[i];
    if (a.left < svgRect.left - 1 || a.right > svgRect.right + 1 || a.top < svgRect.top - 1 || a.bottom > svgRect.bottom + 1) outsidePairs.push(el.textContent);
    for (let j = i + 1; j < boxes.length; j++) {
      const b = boxes[j];
      if (a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1) overlapPairs.push(texts[i].textContent + ' <-> ' + texts[j].textContent);
    }
    const memoryPanel = el.closest('[data-memory-case]');
    const panelRect = memoryPanel?.querySelector('rect');
    if (panelRect) {
      const p = panelRect.getBoundingClientRect();
      if (a.left < p.left - 1 || a.right > p.right + 1 || a.top < p.top - 1 || a.bottom > p.bottom + 1) panelOverflow.push(el.textContent);
    }
  });
  const memory = [...svg.querySelectorAll('[data-memory-case]')].map((g) => {
    const track = g.querySelector('[data-memory-track]');
    const weight = g.querySelector('[data-memory-weight]');
    const kv = g.querySelector('[data-memory-kv]');
    const limit = g.querySelector('[data-memory-limit]');
    return {
      name: g.getAttribute('data-memory-case'), visible: visible(g),
      total: Number(g.getAttribute('data-total')), limit: Number(g.getAttribute('data-limit')), scale: Number(g.getAttribute('data-scale')),
      trackX: track?.x.baseVal.value ?? null, trackWidth: track?.width.baseVal.value ?? null,
      weightWidth: weight?.width.baseVal.value ?? null, kvWidth: kv?.width.baseVal.value ?? null,
      limitOffset: track && limit ? limit.x1.baseVal.value - track.x.baseVal.value : null,
      weightFill: weight ? getComputedStyle(weight).fill : null, limitStroke: limit ? getComputedStyle(limit).stroke : null,
      result: g.querySelector('[data-memory-result]').textContent,
      bottoms: visible(g) ? [...g.querySelectorAll('rect,text,line')].filter(visible).map((el) => el.getBoundingClientRect().bottom) : [],
    };
  });
  const cells = [...svg.querySelectorAll('[data-single-cell]')].filter(visible).map((el) => ({
    id: el.getAttribute('data-single-cell'), state: el.getAttribute('data-state'), fill: getComputedStyle(el).fill,
    bottom: el.getBoundingClientRect().bottom,
  }));
  const count = svg.querySelector('[data-single-count]');
  const caption = document.querySelector('.caption');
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
    minFont, outsidePairs, overlapPairs, panelOverflow,
    texts: texts.map((el) => el.textContent).join('|'),
    memory, cells,
    summaryVisible: !!count && visible(count),
    mechanismBelowFold: [...memory.flatMap((item) => item.bottoms), ...cells.map((cell) => cell.bottom)].filter((bottom) => bottom > 844),
  };
} catch (error) { return { probeError: error.stack }; } })()`;

async function waitFor(page, expression, timeout = 18000) {
  const start = Date.now();
  while (Date.now() - start < timeout) {
    if (await page.evaluate(expression)) return;
    await sleep(80);
  }
  throw new Error(`Timed out: ${expression}`);
}

function checkMemory(state, name, wanted) {
  const one = state.memory.find((item) => item.name === 'one');
  const split = state.memory.find((item) => item.name === 'split');
  check(one?.visible, `${name} p${wanted}: one-card memory case missing`);
  check(split && split.visible === (wanted >= 1), `${name} p${wanted}: split visibility is ${split?.visible}`);
  for (const item of state.memory.filter((entry) => entry.visible)) {
    const expected = item.name === 'one' ? { weight: 24, kv: 2, total: 26 } : { weight: 12, kv: 1, total: 13 };
    check(item.scale === 26 && item.limit === 16 && item.total === expected.total, `${name} p${wanted}: wrong ${item.name} memory inputs ${JSON.stringify(item)}`);
    if (item.trackWidth !== null) {
      check(near(item.weightWidth, item.trackWidth * expected.weight / 26), `${name} p${wanted}: ${item.name} weight width ${item.weightWidth}`);
      check(near(item.kvWidth, item.trackWidth * expected.kv / 26), `${name} p${wanted}: ${item.name} KV width ${item.kvWidth}`);
      check(near(item.limitOffset, item.trackWidth * 16 / 26), `${name} p${wanted}: ${item.name} limit offset ${item.limitOffset}`);
      check(item.weightFill !== 'rgb(0, 0, 0)' && item.limitStroke !== 'rgb(0, 0, 0)', `${name} p${wanted}: unresolved memory colour`);
    }
    check(item.result.includes(String(expected.total)) && item.result.includes('16'), `${name} p${wanted}: ${item.name} result missing`);
  }
  if (one && split?.visible && one.trackWidth !== null && split.trackWidth !== null) check(near(one.trackWidth, split.trackWidth) && near(one.limitOffset, split.limitOffset), `${name} p${wanted}: before/after bars use different scales`);
}

function checkStage(state, wanted, combo, name) {
  const zh = combo.lang === 'zh';
  const mobile = combo.tab.mobile;
  check(state.step === 1 && state.counter === '01/08', `${name} p${wanted}: wrong step or counter ${state.counter}`);
  check(state.phase === wanted, `${name}: wrong phase ${state.phase}, wanted ${wanted}`);
  check(state.language === combo.lang && state.aria === state.caption, `${name} p${wanted}: language or ARIA mismatch`);
  check(!state.captionClipped && state.pageOverflow <= 1, `${name} p${wanted}: caption or page overflow`);
  check(state.minFont >= 10, `${name} p${wanted}: font ${state.minFont}`);
  check(state.outsidePairs.length === 0 && state.overlapPairs.length === 0 && state.panelOverflow.length === 0, `${name} p${wanted}: outside=${state.outsidePairs.join(',')} overlaps=${state.overlapPairs.join(',')} panel=${state.panelOverflow.join(',')}`);
  check(state.texts.includes('8×3 = 24') || state.texts.includes('8×3=24') || state.texts.includes('8×3 + 2 KV'), `${name} p${wanted}: total weight derivation missing`);
  check((state.texts.includes('KV: 2 GB') || state.texts.includes('2 KV')) && ((state.texts.includes('KV: 1 GB') || state.texts.includes('1 KV')) === (wanted >= 1)), `${name} p${wanted}: separate KV terms wrong`);
  check(state.texts.includes(zh ? '已存 token 历史' : mobile ? 'token history' : 'saved token history'), `${name} p${wanted}: KV definition missing`);
  checkMemory(state, name, wanted);
  if (wanted < 2) check(state.cells.length === 0, `${name} p${wanted}: bubble grid appeared before the memory reason`);
  if (wanted >= 2) {
    check(state.cells.length === 4, `${name} p${wanted}: wrong grid cell count ${state.cells.length}`);
    const expected = wanted === 2 ? ['waiting', 'waiting', 'waiting', 'waiting'] : wanted === 3 ? ['compute', 'waiting', 'idle', 'waiting'] : ['compute', 'idle', 'idle', 'compute'];
    check(state.cells.map((cell) => cell.state).join(',') === expected.join(','), `${name} p${wanted}: cell states ${state.cells.map((cell) => cell.state).join(',')}`);
    const weight = state.memory.find((item) => item.name === 'one');
    const compute = state.cells.find((cell) => cell.state === 'compute');
    if (compute && weight?.weightFill) check(compute.fill !== weight.weightFill, `${name} p${wanted}: compute and weight colours share a fill`);
  }
  check(state.summaryVisible === (wanted >= 5), `${name} p${wanted}: summary visibility wrong`);
  if (wanted === 5) {
    check(state.texts.includes(zh ? '2 格计算 + 2 格空闲 = 4 个 stage 格' : '2 compute + 2 idle = 4 stage-slots'), `${name}: final grid count missing`);
    check(state.texts.includes(zh ? (mobile ? '不同组怎样重叠？' : '它们怎样用上空闲格？') : mobile ? 'groups can overlap. How?' : 'How can they use the empty cells?'), `${name}: next-step question missing`);
  }
  if (mobile) {
    check(state.controlsBottom > 0 && state.controlsBottom <= 844, `${name} p${wanted}: controls bottom ${state.controlsBottom}`);
    check(state.captionTop > 0 && state.captionTop < 844, `${name} p${wanted}: caption top ${state.captionTop}`);
    check(state.mechanismBelowFold.length === 0, `${name} p${wanted}: mechanism below fold ${state.mechanismBelowFold.join(',')}`);
  } else {
    check(state.controlsBottom > 0 && state.controlsBottom <= 900, `${name} p${wanted}: desktop controls bottom ${state.controlsBottom}`);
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

async function openChapter(page, lang) {
  await page.goto(base);
  await page.evaluate(`localStorage.setItem('lang', '${lang}'); localStorage.setItem('deep', '0')`);
}

try {
  for (const combo of combos) {
    const finalText = new Map();
    for (const entry of ['direct', 'next']) {
      const page = await browser.tab(combo.tab);
      const name = `s1-${combo.name}-${entry}`;
      entries.add(name);
      await openChapter(page, combo.lang);
      await page.goto(`${chapter}?step=${entry === 'direct' ? 1 : 2}`);
      await waitFor(page, `document.querySelector('figure.viz')?.dataset.animationStep === '${entry === 'direct' ? 0 : 1}'`);
      if (entry === 'next') await page.press('ArrowLeft');
      await waitFor(page, `document.querySelector('figure.viz')?.dataset.animationStep === '0'`);
      const wantedPhases = entry === 'direct' ? [0, 1, 2, 3, 4, 5] : [0, 5];
      const signatures = [];
      for (const wanted of wantedPhases) {
        await waitFor(page, `document.querySelector('figure.viz')?.dataset.animationPhase === '${wanted}'`);
        await sleep(150);
        const state = await page.evaluate(probe);
        if (state.probeError) throw new Error(state.probeError);
        states.push({ name, entry, ...state });
        checkStage(state, wanted, combo, name);
        signatures.push([state.texts, ...state.cells.map((cell) => `${cell.id}:${cell.state}`), ...state.memory.map((item) => `${item.name}:${item.visible}`)].join('|'));
        if (wanted === 5) {
          if (finalText.has(combo.name)) check(finalText.get(combo.name) === state.texts, `${name}: direct and next-step final states differ`);
          finalText.set(combo.name, state.texts);
        }
        if (entry === 'direct' || wanted === 5) writeFileSync(join(out, `${name}-p${wanted}.png`), await page.screenshot());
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
  for (const combo of [combos[0], combos[5]]) {
    const page = await browser.tab({ ...combo.tab, reducedMotion: true });
    const name = `s1-${combo.name}-reduced`;
    entries.add(name);
    await openChapter(page, combo.lang);
    await page.goto(`${chapter}?step=1`);
    await waitFor(page, `document.querySelector('figure.viz')?.dataset.animationPhase === '5'`);
    const state = await page.evaluate(probe);
    states.push({ name, entry: 'reduced', ...state });
    checkStage(state, 5, combo, name);
    const ordinary = states.find((candidate) => candidate.name === `s1-${combo.name}-direct` && candidate.phase === 5);
    const withoutLoops = (text = '') => text.replace(/^(loops|循环)\|/, '');
    check(ordinary && withoutLoops(ordinary.texts) === withoutLoops(state.texts), `${name}: reduced final mechanism differs`);
    writeFileSync(join(out, `${name}-p5.png`), await page.screenshot());
    await page.close();
  }
  for (const combo of combos) {
    const page = await browser.tab(combo.tab);
    const name = `s1-${combo.name}-deep`;
    await openChapter(page, combo.lang);
    await page.goto(`${chapter}?step=1`);
    await waitFor(page, `document.querySelector('figure.viz')?.dataset.animationPhase === '5'`);
    await page.evaluate(`(() => { const b = document.querySelector('button.deep'); if (b?.getAttribute('aria-expanded') !== 'true') b.click(); })()`);
    await sleep(300);
    const deep = await page.evaluate(`(() => {
      const body = document.querySelector('.deep-body'), panel = document.querySelector('#deep-panel');
      const bodyRect = body.getBoundingClientRect();
      const fig = document.querySelector('figure.viz');
      const svg = fig.querySelector('svg');
      const scale = svg.getBoundingClientRect().width / svg.viewBox.baseVal.width;
      const fonts = [...svg.querySelectorAll('text')].filter((el) => {
        if (!el.getBoundingClientRect().width) return false;
        let opacity = 1;
        for (let node = el; node; node = node.parentElement) { const style = getComputedStyle(node); if (style.display === 'none' || style.visibility === 'hidden') return false; opacity *= Number(style.opacity); }
        return opacity > 0.05;
      }).map((el) => parseFloat(getComputedStyle(el).fontSize) * scale);
      return {
        expanded: document.querySelector('button.deep')?.getAttribute('aria-expanded'), open: !!panel?.open,
        heading: body.querySelector('h2')?.textContent.trim() || '', text: body.textContent.replace(/\\s+/g, ' ').trim(),
        bodyOverflow: body.scrollWidth - body.clientWidth, pageOverflow: document.documentElement.scrollWidth - innerWidth,
        katexErrors: body.querySelectorAll('.katex-error').length, rawMath: body.textContent.includes('$$'),
        focusInside: panel?.contains(document.activeElement) || false,
        modal: panel?.matches(':modal') || false,
        minStageFont: Math.min(...fonts),
        captionClipped: document.querySelector('.caption').scrollHeight > document.querySelector('.caption').clientHeight + 1,
        wide: [...body.querySelectorAll('table,.katex-display')].filter((el) => !el.closest('.katex-mathml')).map((el) => ({ tag: el.tagName, right: el.getBoundingClientRect().right - bodyRect.right, scroll: el.scrollWidth - el.clientWidth })).filter((item) => item.right > 1 || item.scroll > 1),
      };
    })()`);
    const deepPng = await page.screenshot();
    for (let i = 0; i < 8; i++) await page.press('Tab');
    deep.focusContainedAfterTabs = await page.evaluate(`document.querySelector('#deep-panel')?.contains(document.activeElement) || false`);
    await page.press('Escape');
    await sleep(200);
    deep.escapeReturnedFocus = await page.evaluate(`document.activeElement === document.querySelector('button.deep')`);
    check(deep.expanded === 'true' && deep.open && deep.heading.includes(combo.lang === 'zh' ? '第 1 步' : 'Step 1'), `${name}: wrong drawer state ${deep.heading}`);
    check(deep.bodyOverflow <= 1 && deep.pageOverflow <= 1 && deep.katexErrors === 0 && !deep.rawMath && deep.wide.length === 0, `${name}: drawer rendering failed ${JSON.stringify({ ...deep, text: undefined })}`);
    check(deep.focusInside && deep.focusContainedAfterTabs && deep.escapeReturnedFocus && deep.modal, `${name}: drawer focus or modal state failed`);
    check(!deep.captionClipped && (combo.tab.mobile || deep.minStageFont >= 10), `${name}: open-drawer stage failed font ${deep.minStageFont}`);
    for (const required of combo.lang === 'zh' ? ['24', '26', '13', '已存 token 历史', '唯一办法'] : ['24', '26', '13', 'saved token history', 'only way']) {
      check(deep.text.includes(required), `${name}: missing deep mechanism ${required}`);
    }
    deepStates.push({ name, ...deep, text: undefined });
    writeFileSync(join(out, `${name}.png`), deepPng);
    await page.close();
  }
} finally {
  await browser.close();
}

const phoneStates = states.filter((state) => /-360|-390|-430/.test(state.name));
const summary = {
  failures, entries: entries.size, stageStates: states.length, reducedStates: 2, deepStates: deepStates.length,
  minFont: Math.min(...states.map((state) => state.minFont)),
  maxPhoneControlsBottom: Math.max(...phoneStates.map((state) => state.controlsBottom)),
  mechanismTransitions, mechanismChecks,
  note: 'Step 1 has no earlier in-chapter step; next uses ?step=2 then ArrowLeft.',
};
writeFileSync(join(out, 'report.json'), JSON.stringify({ ...summary, states, deepStates }, null, 2));
console.log(JSON.stringify(summary, null, 2));
process.exitCode = failures.length ? 1 : 0;
