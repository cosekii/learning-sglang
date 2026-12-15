import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { launch, sleep } from '../../scripts/lib/browser.mjs';

const base = process.env.BASE || 'http://localhost:4876/learning-sglang';
const chapter = `${base}/ml-sys/ch/30-pipeline-microbatches/`;
const out = process.env.OUT || '.bot/out/ml179-audit';
mkdirSync(out, { recursive: true });
const browser = await launch({ port: 0 });
const failures = [];
const states = [];
const deepStates = [];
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
  let minFont = Infinity;
  const overlapPairs = [], outsidePairs = [], panelOverflow = [];
  texts.forEach((el, i) => {
    minFont = Math.min(minFont, parseFloat(getComputedStyle(el).fontSize) * scale);
    const a = boxes[i];
    if (a.left < svgRect.left - 1 || a.right > svgRect.right + 1 || a.top < svgRect.top - 1 || a.bottom > svgRect.bottom + 1) {
      outsidePairs.push(el.textContent);
    }
    for (let j = i + 1; j < boxes.length; j++) {
      const b = boxes[j];
      if (a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1) {
        overlapPairs.push(texts[i].textContent + ' <-> ' + texts[j].textContent);
      }
    }
    const panel = el.closest('[data-pp-real]')?.querySelector('rect');
    if (panel && visible(el)) {
      const p = panel.getBoundingClientRect();
      if (a.left < p.left || a.right > p.right || a.top < p.top || a.bottom > p.bottom) panelOverflow.push(el.textContent);
    }
  });
  const ppGroup = svg.querySelector('[data-pp-real]');
  const caption = document.querySelector('.caption');
  const preview = [...svg.querySelectorAll('[data-preview-cell]')].filter(visible).map((el) => ({
    id: el.getAttribute('data-preview-cell'), state: el.getAttribute('data-state'), bottom: el.getBoundingClientRect().bottom,
  }));
  const ppBottoms = ppGroup && visible(ppGroup) ? [...ppGroup.querySelectorAll('rect,text')].filter(visible).map((el) => el.getBoundingClientRect().bottom) : [];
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
    mechanismBelowFold: [...preview.map((cell) => cell.bottom), ...ppBottoms].filter((bottom) => bottom > 844),
    texts: texts.map((el) => el.textContent).join('|'),
    preview,
    pp: {
      visible: !!ppGroup && visible(ppGroup), current: ppGroup?.getAttribute('data-current'), mbId: ppGroup?.getAttribute('data-mb-id'), previous: ppGroup?.getAttribute('data-previous'),
      scope: ppGroup?.querySelector('[data-pp-scope]')?.textContent || '', running: ppGroup?.querySelector('[data-pp-running]')?.textContent || '',
      reqs: ppGroup?.querySelector('[data-pp-reqs]')?.textContent || '', action: ppGroup?.querySelector('[data-pp-action]')?.textContent || '', proxy: ppGroup?.querySelector('[data-pp-proxy]')?.textContent || '', chain: ppGroup?.querySelector('[data-pp-chain]')?.textContent || '',
    },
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
  check(state.step === 3 && state.counter === '03/08', `${name} p${wanted}: wrong step or counter ${state.counter}`);
  check(state.phase === wanted, `${name}: wrong phase ${state.phase}, wanted ${wanted}`);
  check(state.language === combo.lang && state.aria === state.caption, `${name} p${wanted}: language or ARIA mismatch`);
  check(!state.captionClipped && state.pageOverflow <= 1, `${name} p${wanted}: caption or page overflow`);
  check(state.minFont >= 10, `${name} p${wanted}: font ${state.minFont}`);
  check(state.outsidePairs.length === 0 && state.overlapPairs.length === 0 && state.panelOverflow.length === 0, `${name} p${wanted}: outside=${state.outsidePairs.join(',')} overlaps=${state.overlapPairs.join(',')} panel=${state.panelOverflow.join(',')}`);
  const zh = combo.lang === 'zh';
  const mobile = combo.tab.mobile;
  check(state.texts.includes(zh ? 'microbatch = 一小份已有工作' : 'microbatch = a small unit of existing work') || state.texts.includes(zh ? 'microbatch = 一小份已有工作' : 'microbatch = small existing work'), `${name} p${wanted}: microbatch definition missing`);
  check(state.texts.includes(zh ? '并非默认一请求一格' : mobile ? 'not one-request defaults' : 'no one-request default'), `${name} p${wanted}: one-request scope missing`);
  if (wanted === 0) {
    check(!state.pp.visible, `${name} p0: real PP panel appeared early`);
    check(state.preview.every((cell) => cell.state !== 'compute'), `${name} p0: compute appeared early`);
  }
  if (wanted >= 1) {
    const index = Math.min(wanted - 1, 2);
    const current = ['A', 'B', 'A'][index];
    const previous = ['none', 'A', 'B'][index];
    const mbId = ['0', '1', '0'][index];
    const reqs = [['r1', 'r2'], ['r3', 'r4'], ['r1', 'r2']][index];
    check(state.pp.visible && state.pp.current === current && state.pp.mbId === mbId && state.pp.previous === previous, `${name} p${wanted}: wrong PP identity ${JSON.stringify(state.pp)}`);
    check(state.pp.scope.includes(mobile ? 'NON-LAST' : 'non-last') && state.texts.includes(zh ? '普通 decode' : 'ordinary decode'), `${name} p${wanted}: stage/decode scope missing ${state.pp.scope}`);
    check(state.texts.includes(zh ? '无额外槽位' : 'no extra slot'), `${name} p${wanted}: no-extra-slot scope missing`);
    check(state.texts.includes('running_mbs') && state.texts.includes(zh ? '不等待' : mobile ? 'no wait' : 'launch = start, not wait'), `${name} p${wanted}: saved-batch/launch definition missing`);
    check((mobile ? state.pp.scope : state.pp.proxy).includes(zh ? (mobile ? 'S1: outputs' : '末段') : mobile ? 'S1: outputs' : 'last rank'), `${name} p${wanted}: last-rank output path missing`);
    check(state.pp.running.includes(`running_mbs[${mbId}] = running_batch`) && state.pp.reqs.includes(`${current}.reqs = [${reqs.join(', ')}]`), `${name} p${wanted}: batch bridge or reqs missing`);
    check(state.pp.reqs.includes(zh ? '每请求 1 token' : mobile ? '1 token/req' : '1 next token/request'), `${name} p${wanted}: multi-request decode missing`);
    const launch = zh ? `启动${mobile ? '' : '当前'} ${current}` : `launch ${mobile ? '' : 'current '}${current}`;
    const send = zh ? `发送${mobile ? '' : '当前'} ${current} proxy` : `send ${mobile ? '' : 'current '}${current} proxy`;
    check(state.pp.action.includes(launch) && state.pp.action.includes(send), `${name} p${wanted}: launch/send order missing ${state.pp.action}`);
    if (previous === 'none') check(state.pp.action.includes(zh ? (mobile ? '尚无上一份' : '尚无上一份结果') : mobile ? 'none yet' : 'no previous result yet'), `${name} p${wanted}: empty previous result missing`);
    else check(state.pp.action.includes(zh ? `处理 ${previous}` : mobile ? `process ${previous}` : `process previous ${previous} result`), `${name} p${wanted}: previous processing missing`);
    check(state.pp.proxy.includes(zh ? '边界激活' : 'boundary activation'), `${name} p${wanted}: proxy definition missing`);
  }
  if (wanted === 4) {
    check(state.pp.chain.includes('A → B → A') && state.pp.chain.includes(zh ? 'C' : 'C'), `${name}: final real decode chain missing`);
    check(state.pp.chain.includes(zh ? (mobile ? 'C 仅在网格' : 'C 只属于构造网格') : mobile ? 'C = grid only' : 'C belongs only to the constructed grid'), `${name}: constructed-grid identity missing`);
    check(state.texts.includes(zh ? '第 2、3 片' : mobile ? 'Slots 2+3' : 'Slots 2 and 3'), `${name}: overlap summary missing`);
    check(state.texts.includes(zh ? (mobile ? 'D 之后呢' : 'D 进入 stage 0 后会怎样？') : mobile ? 'what after D' : 'What happens after D enters stage 0?'), `${name}: next-step question missing`);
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
    for (const entry of ['direct', 'previous']) {
      const page = await browser.tab(combo.tab);
      const name = `s3-${combo.name}-${entry}`;
      entries.add(name);
      await openChapter(page, combo.lang);
      await page.goto(`${chapter}?step=${entry === 'direct' ? 3 : 2}`);
      await waitFor(page, `document.querySelector('figure.viz')?.dataset.animationStep === '${entry === 'direct' ? 2 : 1}'`);
      if (entry === 'previous') await page.press('ArrowRight');
      await waitFor(page, `document.querySelector('figure.viz')?.dataset.animationStep === '2'`);
      const wantedPhases = entry === 'direct' ? [0, 1, 2, 3, 4] : [0, 4];
      const signatures = [];
      for (const wanted of wantedPhases) {
        await waitFor(page, `document.querySelector('figure.viz')?.dataset.animationPhase === '${wanted}'`);
        await sleep(150);
        const state = await page.evaluate(probe);
        states.push({ name, entry, ...state });
        checkStage(state, wanted, combo, name);
        signatures.push([state.texts, ...state.preview.map((cell) => `${cell.id}:${cell.state}`), state.pp.action].join('|'));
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
    const name = `s3-${combo.name}-reduced`;
    entries.add(name);
    await openChapter(page, combo.lang);
    await page.goto(`${chapter}?step=3`);
    await waitFor(page, `document.querySelector('figure.viz')?.dataset.animationPhase === '4'`);
    const state = await page.evaluate(probe);
    states.push({ name, entry: 'reduced', ...state });
    checkStage(state, 4, combo, name);
    const ordinary = states.find((candidate) => candidate.name === `s3-${combo.name}-direct` && candidate.phase === 4);
    const withoutLoops = (text = '') => text.replace(/^(loops|循环)\|/, '');
    check(ordinary && withoutLoops(ordinary.texts) === withoutLoops(state.texts), `${name}: reduced final mechanism differs`);
    writeFileSync(join(out, `${name}-p4.png`), await page.screenshot());
    await page.close();
  }
  for (const combo of combos) {
    const page = await browser.tab(combo.tab);
    const name = `s3-${combo.name}-deep`;
    await openChapter(page, combo.lang);
    await page.goto(`${chapter}?step=3`);
    await waitFor(page, `document.querySelector('figure.viz')?.dataset.animationPhase === '4'`);
    await page.evaluate(`(() => { const b = document.querySelector('button.deep'); if (b?.getAttribute('aria-expanded') !== 'true') b.click(); })()`);
    await sleep(300);
    const deep = await page.evaluate(`(() => {
      const body = document.querySelector('.deep-body'), panel = document.querySelector('#deep-panel');
      const bodyRect = body.getBoundingClientRect();
      return {
        expanded: document.querySelector('button.deep')?.getAttribute('aria-expanded'), open: !!panel?.open,
        heading: body.querySelector('h2')?.textContent.trim() || '', text: body.textContent.replace(/\\s+/g, ' ').trim(),
        bodyOverflow: body.scrollWidth - body.clientWidth, pageOverflow: document.documentElement.scrollWidth - innerWidth,
        katexErrors: body.querySelectorAll('.katex-error').length, rawMath: body.textContent.includes('$$'),
        focusInside: panel?.contains(document.activeElement) || false,
        wide: [...body.querySelectorAll('table,.katex-display')].filter((el) => !el.closest('.katex-mathml')).map((el) => ({ tag: el.tagName, right: el.getBoundingClientRect().right - bodyRect.right, scroll: el.scrollWidth - el.clientWidth })).filter((item) => item.right > 1 || item.scroll > 1),
      };
    })()`);
    const deepPng = await page.screenshot();
    for (let i = 0; i < 8; i++) await page.press('Tab');
    deep.focusContainedAfterTabs = await page.evaluate(`document.querySelector('#deep-panel')?.contains(document.activeElement) || false`);
    await page.press('Escape');
    await sleep(200);
    deep.escapeReturnedFocus = await page.evaluate(`document.activeElement === document.querySelector('button.deep')`);
    check(deep.expanded === 'true' && deep.open && deep.heading.includes(combo.lang === 'zh' ? '第 3 步' : 'Step 3'), `${name}: wrong drawer state ${deep.heading}`);
    check(deep.bodyOverflow <= 1 && deep.pageOverflow <= 1 && deep.katexErrors === 0 && !deep.rawMath && deep.wide.length === 0, `${name}: drawer rendering failed ${JSON.stringify({ ...deep, text: undefined })}`);
    check(deep.focusInside && deep.focusContainedAfterTabs && deep.escapeReturnedFocus, `${name}: drawer focus failed`);
    for (const required of combo.lang === 'zh' ? ['多请求 decode', 'running_mbs[mb_id]', '_pp_launch_batch', '第 8 步独立的单请求例'] : ['multi-request decode', 'running_mbs[mb_id]', '_pp_launch_batch', 'separate one-request example']) {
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
};
writeFileSync(join(out, 'report.json'), JSON.stringify({ ...summary, states, deepStates }, null, 2));
console.log(JSON.stringify(summary, null, 2));
process.exitCode = failures.length ? 1 : 0;
