// Verify Z02's basic-service step across every phase, language, viewport, entry, and deep dive.
import { createHash } from 'node:crypto';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { launch, sleep } from '../../scripts/lib/browser.mjs';

const base = (process.env.BASE || 'http://localhost:4362/learning-sglang').replace(/\/$/, '');
const out = process.env.OUT || '.bot/out/z02-basic-service-audit-v2';
const states = [];
const deepStates = [];
const failures = [];
const configs = [
  { step: 2, phases: 3, counter: '02/10' },
  { step: 3, phases: 4, counter: '03/10' },
];
mkdirSync(out, { recursive: true });
const hash = (value) => createHash('sha256').update(JSON.stringify(value)).digest('hex');
const check = (condition, message) => { if (!condition) failures.push(message); };

const inspect = `(() => {
  const root = document.querySelector('.viz');
  const svg = root?.querySelector('svg');
  if (!root || !svg) return { missing: true };
  const opacity = (el) => {
    let value = 1;
    for (let node = el; node && node !== svg; node = node.parentElement) {
      const style = getComputedStyle(node);
      if (style.display === 'none' || style.visibility === 'hidden') return 0;
      value *= Number(style.opacity);
    }
    return value;
  };
  const texts = [...svg.querySelectorAll('text')].filter((el) => el.textContent.trim() && opacity(el) >= 0.90 && !el.closest('[aria-hidden="true"]'));
  const shapes = [...svg.querySelectorAll('rect,line,path')].filter((el) => !el.closest('defs,marker,[aria-hidden="true"]') && opacity(el) >= 0.90);
  const boxes = texts.map((el) => ({ el, rect: el.getBoundingClientRect() }));
  const sizes = texts.map((el) => {
    const ctm = el.getScreenCTM();
    return { text: el.textContent.trim().replace(/\\s+/g, ' '), size: ctm ? parseFloat(getComputedStyle(el).fontSize) * Math.hypot(ctm.b, ctm.d) : 0 };
  });
  const overlaps = [];
  for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) {
    const a = boxes[i].rect, b = boxes[j].rect;
    if (Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1) {
      overlaps.push([boxes[i].el.textContent.trim(), boxes[j].el.textContent.trim()]);
    }
  }
  const svgRect = svg.getBoundingClientRect();
  const overflow = boxes.filter(({ rect }) => rect.left < svgRect.left - 1 || rect.right > svgRect.right + 1).map(({ el, rect }) => ({
    text: el.textContent.trim(), by: Math.max(svgRect.left - rect.left, rect.right - svgRect.right),
  }));
  const cardOverflow = boxes.filter(({ el, rect }) => {
    if (el.closest('.footnote,.title,.label,[aria-hidden="true"]')) return false;
    let cardElement;
    if (el.parentElement?.firstElementChild?.tagName === 'rect') cardElement = el.parentElement.firstElementChild;
    else {
      for (let node = el.previousElementSibling; node; node = node.previousElementSibling) {
        if (node.tagName === 'rect') { cardElement = node; break; }
      }
    }
    if (!cardElement) return false;
    const card = cardElement.getBoundingClientRect();
    return rect.left < card.left - 1 || rect.right > card.right + 1 || rect.top < card.top - 1 || rect.bottom > card.bottom + 1;
  }).map(({ el }) => el.textContent.trim());
  return {
    step: Number(root.getAttribute('data-animation-step')) + 1,
    phase: Number(root.getAttribute('data-animation-phase')),
    finalPhase: Number(root.getAttribute('data-animation-final-phase')),
    counter: document.querySelector('.counter')?.textContent.trim().replace(/\\s+/g, ''),
    deepExpanded: document.querySelector('button.deep')?.getAttribute('aria-expanded'),
    visibleTexts: texts.map((el) => el.textContent.trim().replace(/\\s+/g, ' ')),
    mechanism: { texts: texts.map((el) => el.textContent.trim()), shapes: shapes.map((el) => el.outerHTML) },
    minFont: sizes.length ? Math.min(...sizes.map((item) => item.size)) : 0,
    minFontText: sizes.sort((a, b) => a.size - b.size)[0]?.text || '',
    overlaps, overflow, cardOverflow,
    pageOverflow: document.documentElement.scrollWidth > document.documentElement.clientWidth + 1,
    loopFill: Boolean(svg.querySelector('.lp-fill')),
  };
})()`;

async function openStep(page, cfg, lang, entry) {
  const url = `${base}/ml-sys/ch/05-distributed-serving/?step=${entry === 'direct' ? cfg.step : cfg.step - 1}`;
  await page.goto(url);
  await page.evaluate(`localStorage.setItem('lang', '${lang}'); localStorage.setItem('deep', '0')`);
  await page.goto(url);
  await page.evaluate(`(() => { const b = document.querySelector('button.deep'); if (b?.getAttribute('aria-expanded') === 'true') b.click(); })()`);
  await sleep(400);
  if (entry === 'previous') {
    await page.press('ArrowRight');
    await sleep(250);
  }
}

function checkPhase(cfg, lang, phase, state, name) {
  const has = (text) => state.visibleTexts.includes(text);
  const zh = lang === 'zh';
  if (cfg.step === 2) {
    check(has('Dynamo 670661f6 · SGLang 0.4.2') || has('Dynamo 670661f6'), `${name}: version evidence missing`);
    check(has(zh ? 'SGLang /health → 200 = 服务器回答 OK' : 'SGLang /health → 200 = replied OK') === (phase >= 1), `${name}: health check phase mismatch`);
    check(has(zh ? 'Dynamo /v1/models → 模型已登记' : 'Dynamo /v1/models → model listed') === (phase >= 1), `${name}: Dynamo entrance phase mismatch`);
    check(has(zh ? 'stream:false = 一次完整回答' : 'stream:false = one whole answer') === (phase >= 2), `${name}: non-streaming answer mismatch`);
    check(has(zh ? '上限：8 个 token' : 'cap: 8 tokens') === (phase >= 2), `${name}: token cap mismatch`);
    check(state.visibleTexts.filter((text) => text === '?').length === Math.max(0, 2 - phase), `${name}: pending-card count mismatch`);
    if (phase === 2) {
      for (const text of zh
        ? ['选一个服务器地址', '地址先回应，模型还没跑', '一个回答 = 模型跑了一次', '质量、速度、其他机器：都没查']
        : ['choose one server address', 'it replies before model runs', 'one answer = model ran once', 'quality, speed, other machines: unchecked']) {
        check(has(text), `${name}: missing final text ${text}`);
      }
    }
    return;
  }
  for (const [index, text] of (zh ? ['GPU 显存已满', 'CUDA / 驱动报错', '模型下载停住', '端口已被占用'] : ['GPU MEMORY FULL', 'CUDA / DRIVER ERROR', 'MODEL DOWNLOAD STOPS', 'PORT ALREADY BUSY']).entries()) {
    check(has(text) === (phase >= index), `${name}: clue ${index} phase mismatch`);
  }
  check(state.visibleTexts.filter((text) => text === '?').length === Math.max(0, 3 - phase), `${name}: pending-clue count mismatch`);
  if (phase === 3) {
    for (const text of zh
      ? ['加载权重还是回答时？', 'driver = GPU 的驱动软件', '检查网络和模型权限', 'port = HTTP 的编号门', '修改 --port 和请求地址']
      : ['weights loading or answering?', "driver = GPU's driver software", 'check network + model permission', "port = HTTP's numbered door", 'change --port + request address']) {
      check(has(text), `${name}: missing final clue ${text}`);
    }
  }
}

async function capture(page, cfg, lang, width, entry, phase) {
  const name = `s${cfg.step}-${lang}-${width}-${entry}-p${phase}`;
  let state;
  for (let i = 0; i < 240; i++) {
    state = await page.evaluate(inspect);
    if (state.step === cfg.step && state.phase === phase && state.counter === cfg.counter) break;
    await sleep(50);
  }
  check(!state.missing, `${name}: viz missing`);
  if (state.missing) return null;
  check(state.step === cfg.step && state.phase === phase && state.finalPhase === cfg.phases - 1 && state.counter === cfg.counter, `${name}: bad identity ${JSON.stringify({ step: state.step, phase: state.phase, finalPhase: state.finalPhase, counter: state.counter })}`);
  check(state.deepExpanded === 'false', `${name}: deep drawer covered the stage`);
  check(state.loopFill, `${name}: mechanism loop indicator missing`);
  check(state.minFont >= 10, `${name}: minimum font ${state.minFont} on ${state.minFontText}`);
  check(!state.overlaps.length && !state.overflow.length && !state.cardOverflow.length && !state.pageOverflow, `${name}: geometry failed ${JSON.stringify({ overlaps: state.overlaps, overflow: state.overflow, cardOverflow: state.cardOverflow, pageOverflow: state.pageOverflow })}`);
  checkPhase(cfg, lang, phase, state, name);
  const signature = hash(state.mechanism);
  const png = await page.screenshot();
  const filename = `${name}.png`;
  writeFileSync(join(out, filename), png);
  const record = { name, step: cfg.step, lang, width, entry, phase, signature, ...state, mechanism: undefined, pngMd5: createHash('md5').update(png).digest('hex') };
  states.push(record);
  return record;
}

async function captureDeep(page, cfg, lang, width) {
  await openStep(page, cfg, lang, 'direct');
  for (let i = 0; i < 240; i++) {
    const current = await page.evaluate(`document.querySelector('.viz')?.getAttribute('data-animation-phase')`);
    if (current === String(cfg.phases - 1)) break;
    await sleep(50);
  }
  await page.evaluate(`(() => { const b = document.querySelector('button.deep'); if (b?.getAttribute('aria-expanded') !== 'true') b.click(); })()`);
  await sleep(450);
  const deep = await page.evaluate(`(() => {
    const body = document.querySelector('.deep-body');
    const dialog = document.querySelector('dialog.deep-panel');
    return {
      expanded: document.querySelector('button.deep')?.getAttribute('aria-expanded'),
      counter: document.querySelector('.counter')?.textContent.trim().replace(/\\s+/g, ''),
      text: body?.textContent.replace(/\\s+/g, ' ').trim() || '',
      katexErrors: document.querySelectorAll('.deep-body .katex-error').length,
      rawMath: body?.textContent.includes('$$') || false,
      overflow: body ? body.scrollWidth - body.clientWidth : null,
      wide: body ? [...body.querySelectorAll('*')].filter((el) => {
        const style = getComputedStyle(el);
        return style.display !== 'none' && style.visibility !== 'hidden' && !el.closest('.katex-mathml');
      }).map((el) => ({
        tag: el.tagName, className: String(el.className), text: el.textContent?.replace(/\\s+/g, ' ').trim().slice(0, 140),
        scroll: el.scrollWidth - el.clientWidth,
        right: el.getBoundingClientRect().right - body.getBoundingClientRect().right,
      })).filter((item) => item.scroll > 1 || item.right > 1).slice(0, 20) : [],
      pageOverflow: document.documentElement.scrollWidth > document.documentElement.clientWidth + 1,
      focusInside: Boolean(dialog?.contains(document.activeElement)),
    };
  })()`);
  check(deep.focusInside, `s${cfg.step}-${lang}-${width}-deep: focus did not enter the drawer`);
  const tabStops = [];
  for (let i = 0; i < 8; i++) {
    await page.press('Tab');
    tabStops.push(await page.evaluate(`document.querySelector('dialog.deep-panel')?.contains(document.activeElement)`));
  }
  await page.press('Escape');
  await sleep(150);
  const closed = await page.evaluate(`({
    expanded: document.querySelector('button.deep')?.getAttribute('aria-expanded'),
    focusReturned: document.activeElement === document.querySelector('button.deep'),
  })`);
  const stage = await page.evaluate(inspect);
  const name = `s${cfg.step}-${lang}-${width}-deep`;
  check(deep.expanded === 'true' && deep.counter === cfg.counter, `${name}: wrong open state`);
  check(tabStops.every(Boolean), `${name}: Tab escaped the drawer ${JSON.stringify(tabStops)}`);
  check(closed.expanded === 'false' && closed.focusReturned, `${name}: Escape or focus return failed ${JSON.stringify(closed)}`);
  check(stage.minFont >= 10, `${name}: drawer-open stage font ${stage.minFont} on ${stage.minFontText}`);
  check(deep.text && !deep.katexErrors && !deep.rawMath && deep.overflow <= 1 && !deep.pageOverflow, `${name}: rendering failed ${JSON.stringify({ ...deep, text: undefined })}`);
  const required = cfg.step === 2
    ? (lang === 'en'
      ? ['no /health route', 'stream:false', '50ed4c011ffb37e1c16248b99deab7d4dbdde79b', 'SGLANG_ENABLE_HEALTH_ENDPOINT_GENERATION', 'Run it · not drawn', 'Step 7 switches']
      : ['没有 /health 路由', 'stream:false', '50ed4c011ffb37e1c16248b99deab7d4dbdde79b', 'SGLANG_ENABLE_HEALTH_ENDPOINT_GENERATION', '运行方法 · 图外说明', '第 7 步才改用'])
    : (lang === 'en'
      ? ['driver software', 'numbered door', 'not four failures observed in this chapter', 'change --port and the request address together']
      : ['GPU 的驱动软件', 'HTTP 的编号门', '不是本章实际遇到的四次故障', '--port 和请求地址要一起改']);
  for (const text of required) check(deep.text.includes(text), `${name}: missing deep evidence ${text}`);
  const png = await page.screenshot();
  const filename = `${name}.png`;
  writeFileSync(join(out, filename), png);
  deepStates.push({ name, step: cfg.step, lang, width, ...deep, text: undefined, tabStops, closed, stageMinFont: stage.minFont, stageMinFontText: stage.minFontText, pngMd5: createHash('md5').update(png).digest('hex') });
}

let browser;
try {
  browser = await launch({ width: 1440, height: 900 });
  for (const cfg of configs) {
    for (const combo of [{ lang: 'en', width: 1440 }, { lang: 'zh', width: 1440 }, { lang: 'zh', width: 390 }]) {
      const finals = {};
      for (const entry of ['direct', 'previous']) {
        const page = await browser.tab({ width: combo.width, height: combo.width === 390 ? 1400 : 900, mobile: combo.width === 390 });
        await openStep(page, cfg, combo.lang, entry);
        let previous = null;
        for (let phase = 0; phase < cfg.phases; phase++) {
          const record = await capture(page, cfg, combo.lang, combo.width, entry, phase);
          if (record && previous) check(record.signature !== previous.signature, `${record.name}: mechanism did not change`);
          if (record) previous = record;
        }
        const key = `${combo.lang}-${combo.width}`;
        if (previous) {
          const finalText = JSON.stringify(previous.visibleTexts);
          if (finals[key] && finals[key] !== finalText) failures.push(`${key}: final text differs between entries`);
          finals[key] ??= finalText;
        }
        await page.close();
      }
    }
    for (const lang of ['en', 'zh']) for (const width of [1440, 360, 390, 430]) {
      const page = await browser.tab({ width, height: width === 1440 ? 900 : 1400, mobile: width !== 1440 });
      await captureDeep(page, cfg, lang, width);
      await page.close();
    }
  }
} finally {
  browser?.close();
}

const transitions = states.filter((state) => state.phase > 0);
const summary = {
  states: states.length,
  expectedStates: 42,
  transitions: transitions.length,
  changedTransitions: transitions.filter((state) => {
    const previous = states[states.indexOf(state) - 1];
    return previous && previous.step === state.step && previous.lang === state.lang && previous.width === state.width && previous.entry === state.entry && previous.signature !== state.signature;
  }).length,
  mechanismClass: 'H',
  deepStates: deepStates.length,
  uniquePngHashes: new Set([...states, ...deepStates].map((state) => state.pngMd5)).size,
  minFont: states.length ? Math.min(...states.map((state) => state.minFont)) : 0,
  deepStageMinFont: deepStates.length ? Math.min(...deepStates.map((state) => state.stageMinFont)) : 0,
  overlaps: states.reduce((sum, state) => sum + state.overlaps.length, 0),
  overflow: states.reduce((sum, state) => sum + state.overflow.length, 0),
  cardOverflow: states.reduce((sum, state) => sum + state.cardOverflow.length, 0),
  failures,
};
writeFileSync(join(out, 'report.json'), JSON.stringify({ base, summary, states, deepStates }, null, 2) + '\n');
console.log(JSON.stringify({ summary, report: join(out, 'report.json') }, null, 2));
if (failures.length || states.length !== 42 || summary.changedTransitions !== 30 || deepStates.length !== 16) process.exit(1);
