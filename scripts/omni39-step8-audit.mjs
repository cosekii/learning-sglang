import { mkdirSync, writeFileSync } from 'node:fs';
import { launch, sleep } from './lib/browser.mjs';

const BASE = process.env.BASE || 'http://localhost:5139/learning-sglang/omni/ch/39-llada2-uni-masked-image/';
const OUT = (process.env.OUT || new URL('../.bot/out/llada39-step8/audit/', import.meta.url).pathname).replace(/\/?$/, '/');
const NEGATIVE = process.env.NEGATIVE === '1';
const STEP = 8;
const TOTAL = 8;
const COUNTER = '08 / 08';
const PAGE = `${BASE}?step=${STEP}`;
const failures = [];
const stageEntries = [];
const deepEntries = [];
const fail = (scope, message) => failures.push(`${scope}: ${message}`);
mkdirSync(OUT, { recursive: true });

async function waitFor(page, expression, timeout = 20000) {
  const start = Date.now();
  while (Date.now() - start < timeout) {
    if (await page.evaluate(expression)) return;
    await sleep(80);
  }
  throw new Error(`Timed out: ${expression}`);
}

const stateExpression = `(() => {
  const fig = document.querySelector('figure.viz');
  const svg = fig?.querySelector('svg');
  if (!fig || !svg) return null;
  const shown = (el) => {
    for (let node = el, opacity = 1; node; node = node.parentElement) {
      const style = getComputedStyle(node);
      if (style.display === 'none' || style.visibility === 'hidden') return false;
      opacity *= Number(style.opacity);
      if (opacity < 0.05) return false;
      if (node === svg) break;
    }
    return true;
  };
  const sr = svg.getBoundingClientRect();
  const texts = [...svg.querySelectorAll('text')].filter(shown).map((el) => {
    const r = el.getBoundingClientRect();
    const ctm = el.getScreenCTM();
    return { text: el.textContent.trim(), left: r.left, right: r.right, top: r.top, bottom: r.bottom,
      size: parseFloat(getComputedStyle(el).fontSize) * (ctm ? Math.hypot(ctm.b, ctm.d) : 1) };
  });
  const overflow = texts.filter((r) => r.left < sr.left - 1 || r.right > sr.right + 1 || r.top < sr.top - 1 || r.bottom > sr.bottom + 1)
    .map((r) => ({ text: r.text, left: r.left - sr.left, right: r.right - sr.right }));
  const overlaps = [];
  for (let i = 0; i < texts.length; i++) for (let j = i + 1; j < texts.length; j++) {
    const a = texts[i], b = texts[j];
    const x = Math.min(a.right, b.right) - Math.max(a.left, b.left);
    const y = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
    if (x > 1 && y > 1) overlaps.push([a.text, b.text, x, y]);
  }
  const field = (name) => {
    const el = fig.querySelector('[data-vae-' + name + ']');
    return { visible: el ? shown(el) : false, text: el?.textContent.replace(/\\s+/g, ' ').trim(), state: el?.getAttribute('data-state') };
  };
  const controls = document.querySelector('.controls')?.getBoundingClientRect();
  const counter = document.querySelector('.counter')?.getBoundingClientRect();
  const captionEl = document.querySelector('.caption');
  const vars = new Set();
  for (const el of svg.querySelectorAll('*')) for (const name of ['fill', 'stroke']) {
    const match = (el.getAttribute(name) || '').match(/var\\((--[^,)]+)\\)/);
    if (match) vars.add(match[1]);
  }
  return {
    phase: +fig.dataset.animationPhase, finalPhase: +fig.dataset.animationFinalPhase,
    counter: document.querySelector('.counter')?.textContent.replace(/\\s+/g, ' ').trim(),
    aria: svg.getAttribute('aria-label'), captionText: captionEl?.textContent.replace(/\\s+/g, ' ').trim(),
    captionOverflow: captionEl ? captionEl.scrollHeight - captionEl.clientHeight : null,
    visibleText: texts.map((r) => r.text).join(' | '), minFont: texts.length ? Math.min(...texts.map((r) => r.size)) : null,
    overflow, overlaps, undefinedVars: [...vars].filter((name) => !getComputedStyle(svg).getPropertyValue(name).trim()),
    latent: field('latent'), probe: field('probe'), probePair: field('probe-pair'), raw: field('raw'), normalized: field('normalized'), clamp: field('clamp'),
    pixel: field('pixel'), pixelProduced: field('pixel-produced'), pixelBytes: field('pixel-bytes'), swatch: field('swatch'),
    toySize: field('toy-size'), defaultSize: field('default-size'), close: field('close'), caller: field('caller'),
    loopVisible: texts.some((el) => /^(loops|循环)$/.test(el.text)),
    reducedMotion: matchMedia('(prefers-reduced-motion: reduce)').matches,
    documentOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    controlsBottom: controls?.bottom, counterBottom: counter?.bottom,
  };
})()`;
new Function(stateExpression);

function checkState(scope, state, lang, width) {
  if (state.counter !== COUNTER) fail(scope, `counter=${state.counter}, expected ${COUNTER}`);
  if (state.aria !== state.captionText) fail(scope, `ARIA/caption mismatch: ${state.aria} vs ${state.captionText}`);
  for (const item of state.overflow) fail(scope, `phase ${state.phase} overflow ${JSON.stringify(item)}`);
  for (const item of state.overlaps) fail(scope, `phase ${state.phase} overlap ${JSON.stringify(item)}`);
  for (const name of state.undefinedVars) fail(scope, `undefined colour ${name}`);
  if (state.documentOverflow > 1 || state.captionOverflow > 1) fail(scope, `page=${state.documentOverflow} caption=${state.captionOverflow}`);
  if (state.minFont < 10) fail(scope, `phase ${state.phase} font=${state.minFont}`);
  if (state.reducedMotion && state.loopVisible) fail(scope, 'reduced motion shows loops');
  if (!state.reducedMotion && !state.loopVisible) fail(scope, 'animated entry has no loops');
  if (width < 600 && (state.controlsBottom > 845 || state.counterBottom > 845)) fail(scope, `controls below viewport: ${state.controlsBottom}/${state.counterBottom}`);

  const rawExpected = width < 600 ? '[-2,0,2]' : 'A 6.5, B 99 → [-2,0,2]';
  const produced = [
    ['latent', 1, '7÷2+3=6.5'],
    ['raw', 3, rawExpected],
    ['normalized', 4, '[0,0.5,1]'],
    ['pixel', 5, '0.5×255=127.5 → 127'],
    ['toySize', 6, `${lang === 'zh' ? '小例' : 'toy'} W=2×16×1=32 · H=1×16×1=16`],
    ['defaultSize', 7, `${lang === 'zh' ? '默认' : 'default'} W=H=32×16×2=1,024`],
  ];
  for (const [name, reveal, expected] of produced) {
    const field = state[name];
    const wanted = state.phase >= reveal ? 'calculated' : 'pending';
    if (field.state !== wanted) fail(scope, `${name} state=${field.state}, expected ${wanted} at phase ${state.phase}`);
    if (state.phase >= reveal && field.text !== expected) fail(scope, `${name}=${field.text}, expected ${expected}`);
    if (state.phase < reveal && name !== 'pixel' && !field.text.endsWith('?')) fail(scope, `${name} leaked before phase ${reveal}: ${field.text}`);
  }
  const visibility = [
    ['probe', 2], ['clamp', 4], ['pixelProduced', 5], ['pixelBytes', 5], ['swatch', 5], ['close', 8],
  ];
  for (const [name, reveal] of visibility) {
    if (state[name].visible !== (state.phase >= reveal)) fail(scope, `${name} visible=${state[name].visible}, expected phase ${reveal}`);
  }
  if (width >= 600 && state.caller.visible !== (state.phase >= 8)) fail(scope, `caller visible=${state.caller.visible}`);
  if (state.phase < 4 && state.visibleText.includes('−0.5→0')) fail(scope, 'clamp result leaked before phase 4');
  if (state.phase < 5 && state.visibleText.includes('0.5×255=127.5')) fail(scope, 'byte result leaked before phase 5');
  if (state.phase >= 2 && width < 600 && state.probe.text !== 'B = 99') fail(scope, `phone probe=${state.probe.text}`);
  if (width < 600) {
    if (state.probePair.visible !== (state.phase >= 3)) fail(scope, `probe pair visible=${state.probePair.visible} at phase ${state.phase}`);
    if (state.phase >= 3 && state.probePair.text !== 'A6.5,B99→') fail(scope, `phone probe pair=${state.probePair.text}`);
  }
  if (state.phase >= 5 && state.pixelBytes.text !== (width < 600
    ? `(0,127,255) · ${lang === 'zh' ? '0…255 整数' : '0…255 integers'}`
    : `${lang === 'zh' ? '像素字节' : 'pixel bytes'} = (0,127,255)`)) fail(scope, `pixel bytes=${state.pixelBytes.text}`);
  const legend = lang === 'zh' ? '橙色 = 新产生的值' : 'AMBER = new values';
  if (state.phase === 0 && state.visibleText.includes(legend)) fail(scope, 'legend has no produced object in phase 0');
  if (state.phase >= 1 && !state.visibleText.includes(legend)) fail(scope, 'produced-value legend missing');

  if (state.phase === state.finalPhase) {
    const required = lang === 'zh'
      ? ['构造 z2=7', '公开 stub VAE', 'VAE = 把数值解码成图片', '7÷2+3=6.5', '[-2,0,2]', '[0,0.5,1]', '0.5×255=127.5 → 127', '(0,127,255)', produced[4][2], produced[5][2]]
      : ['CONSTRUCTED z2=7', 'PUBLIC STUB VAE', 'VAE = picture decoder', '7÷2+3=6.5', '[-2,0,2]', '[0,0.5,1]', '0.5×255=127.5 → 127', '(0,127,255)', produced[4][2], produced[5][2]];
    required.push(width < 600 ? (lang === 'zh' ? '红／绿／蓝值' : 'red/green/blue') : (lang === 'zh' ? 'stub 的红／绿／蓝值' : 'stub red/green/blue values'));
    if (width < 600) required.push('A6.5,B99→');
    required.push('−0.5→0', '1.5→1');
    required.push(width < 600
      ? (lang === 'zh' ? '下一问：准入估算 = 3F+2？' : 'Next: admission estimate = 3F+2?')
      : (lang === 'zh' ? '掩码填充 → ID · decoder sampler → z2 · VAE → 调用方图片' : 'mask filling → IDs · decoder sampler → z2 · VAE → caller’s image'));
    if (width >= 600) required.push(lang === 'zh' ? '下一问：interleaved 工作开始前，准入怎样估算 3F+2 次 dispatch？' : 'Next: before interleaved work starts, how does admission estimate 3F+2 dispatches?');
    for (const text of required) if (!state.visibleText.includes(text)) fail(scope, `missing final text ${text}`);
  }
}

let browser = await launch({ port: 0 });
async function stageEntry(lang, width, height, reduced = false, entry = 'direct') {
  const scope = `${entry}-${lang}-${width}${reduced ? '-reduced' : ''}`;
  const page = await browser.tab({ width, height, mobile: width < 600 });
  const states = [];
  const seen = new Set();
  const signatures = new Set();
  try {
    if (reduced) await page.setReducedMotion(true);
    await page.goto(BASE);
    await page.evaluate(`localStorage.setItem('lang','${lang}'); localStorage.setItem('deep','0')`);
    await page.goto(entry === 'direct' ? PAGE : `${BASE}?step=${STEP - 1}`);
    if (entry === 'previous') {
      await waitFor(page, `document.querySelector('figure.viz')?.dataset.animationStep === '${STEP - 2}' && document.querySelector('.counter')?.textContent.includes('07 / 08')`);
      await waitFor(page, `(() => { const f=document.querySelector('figure.viz'); return f && f.dataset.animationPhase===f.dataset.animationFinalPhase; })()`);
      const previousText = await page.evaluate(`document.querySelector('figure.viz svg')?.textContent.replace(/\\s+/g, ' ').trim() || ''`);
      if (!previousText.includes('z2 = 1 + (6/7) × 7 = 7')) fail(scope, 'Step 7 final z2 producer missing before the seam');
      await page.press('ArrowRight');
    }
    await waitFor(page, `document.querySelector('figure.viz')?.dataset.animationStep === '${STEP - 1}' && document.querySelector('.counter')?.textContent.includes('${COUNTER}')${width < 600 ? " && document.querySelector('figure.viz svg')?.getAttribute('viewBox')?.startsWith('0 0 300 ')" : ''}`);
    if (reduced) await waitFor(page, `(() => { const f=document.querySelector('figure.viz'); return f && f.dataset.animationPhase===f.dataset.animationFinalPhase; })()`);
    const start = Date.now();
    while (Date.now() - start < 30000) {
      let state = await page.evaluate(stateExpression);
      if (!state) throw new Error('stage missing');
      if (!seen.has(state.phase)) await sleep(50);
      state = await page.evaluate(stateExpression);
      if (NEGATIVE && state.phase === state.finalPhase) {
        state.latent.state = 'pending';
        state.raw.text = '[raw removed]';
        state.visibleText = state.visibleText.replace('7÷2+3=6.5', 'input removed').replace('Next: before interleaved work starts, how does admission estimate 3F+2 dispatches?', 'next removed').replace('AMBER = new values', 'legend removed');
      }
      if (!seen.has(state.phase)) {
        seen.add(state.phase);
        states.push(state);
        signatures.add([state.latent.text, state.probe.visible, state.raw.text, state.normalized.text, state.clamp.visible, state.pixelProduced.visible, state.toySize.text, state.defaultSize.text, state.close.visible].join('::'));
        checkState(scope, state, lang, width);
        if (!NEGATIVE && entry === 'direct' && ((lang === 'en' && width === 1440 && !reduced) || (lang === 'zh' && width === 390 && !reduced))) {
          writeFileSync(`${OUT}s8-${scope}-p${state.phase}.png`, await page.screenshot());
        }
      }
      if (reduced ? seen.has(state.finalPhase) : seen.size === state.finalPhase + 1) break;
      await sleep(100);
    }
    const finalPhase = states.at(-1)?.finalPhase ?? 8;
    if (!seen.has(finalPhase)) fail(scope, `saw ${[...seen]}, missing final ${finalPhase}`);
    if (reduced && states.length !== 1) fail(scope, `reduced states=${states.length}`);
    if (!reduced && signatures.size !== finalPhase + 1) fail(scope, `mechanism changes=${signatures.size}, expected ${finalPhase + 1}`);
    stageEntries.push({ scope, entry, lang, width, height, reduced, states, mechanismChanges: signatures.size });
  } catch (error) {
    fail(scope, error.stack || error.message);
  } finally {
    await page.close();
  }
}

async function deepEntry(lang, width, height) {
  const scope = `deep-${lang}-${width}`;
  const page = await browser.tab({ width, height, mobile: width < 600 });
  try {
    await page.setReducedMotion(true);
    await page.goto(BASE);
    await page.evaluate(`localStorage.setItem('lang','${lang}'); localStorage.setItem('deep','0')`);
    await page.goto(PAGE);
    await waitFor(page, `(() => { const f=document.querySelector('figure.viz'); return f && f.dataset.animationStep==='${STEP - 1}' && f.dataset.animationPhase===f.dataset.animationFinalPhase && document.querySelector('.counter')?.textContent.includes('${COUNTER}'); })()`);
    await page.press('D');
    await waitFor(page, `document.querySelector('#deep-panel')?.open === true`);
    await sleep(300);
    const record = await page.evaluate(`(() => {
      const panel=document.querySelector('#deep-panel'), body=document.querySelector('.deep-body'), br=body.getBoundingClientRect();
      const figures=[...document.querySelectorAll('figure.viz svg text')].filter((el)=>getComputedStyle(el).display!=='none').map((el)=>{
        const ctm=el.getScreenCTM(); return parseFloat(getComputedStyle(el).fontSize)*(ctm?Math.hypot(ctm.b,ctm.d):1);
      });
      const visibleBody=body.cloneNode(true); visibleBody.querySelectorAll('.katex-mathml').forEach((el)=>el.remove());
      return {
        expanded:document.querySelector('button.deep')?.getAttribute('aria-expanded'), open:panel.open,
        focusInside:panel.contains(document.activeElement), bodyOverflow:body.scrollWidth-body.clientWidth,
        documentOverflow:document.documentElement.scrollWidth-document.documentElement.clientWidth,
        formulaOverflow:[...body.querySelectorAll('.katex-display')].map((el)=>el.scrollWidth-el.clientWidth),
        mathOverflow:[...body.querySelectorAll('.katex')].map((el)=>{const r=el.getBoundingClientRect();return Math.max(br.left-r.left,r.right-br.right,0);}),
        tableOverflow:[...body.querySelectorAll('table')].map((el)=>{const r=el.getBoundingClientRect();return Math.max(br.left-r.left,r.right-br.right,0);}),
        mathCount:body.querySelectorAll('.katex').length, rawMath:visibleBody.textContent.includes('$$'), katexErrors:body.querySelectorAll('.katex-error').length,
        minStageFont:Math.min(...figures), captionOverflow:document.querySelector('.caption').scrollHeight-document.querySelector('.caption').clientHeight,
        heading:body.querySelector('h2')?.textContent, counter:document.querySelector('.counter')?.textContent.replace(/\\s+/g,' ').trim(),
        text:visibleBody.textContent.replace(/\\s+/g,' ').trim(),
      };
    })()`);
    if (record.expanded !== 'true' || !record.open || !record.focusInside) fail(scope, 'drawer identity or focus failed');
    if (record.counter !== COUNTER || !record.heading?.includes(lang === 'zh' ? '第 8 步' : 'Step 8')) fail(scope, `wrong drawer: ${record.counter} ${record.heading}`);
    if (record.bodyOverflow > 1 || record.documentOverflow > 1 || record.captionOverflow > 1) fail(scope, `drawer overflow body=${record.bodyOverflow} page=${record.documentOverflow} caption=${record.captionOverflow}`);
    if (!record.mathCount || record.formulaOverflow.some((n) => n > 1) || record.mathOverflow.some((n) => n > 1) || record.tableOverflow.some((n) => n > 1)) fail(scope, 'formula or table overflow');
    if (record.rawMath || record.katexErrors) fail(scope, 'raw math or KaTeX error');
    if (record.minStageFont < 10) fail(scope, `drawer-open stage font=${record.minStageFont}`);
    const required = lang === 'zh'
      ? ['image_decoder.py:321-322,360-377', 'test_image_decoder.py:428-478', '第二个构造 VAE 输入 99', '调用方', 'clamp 把超出区间的值替换成最近的边界值', '图外推导', '基础像素数', '公开测试断言 (0,127,255)', '不是四舍五入到 128', '最后一个规划步']
      : ['image_decoder.py:321-322,360-377', 'test_image_decoder.py:428-478', 'second constructed VAE input, 99', 'caller', 'Clamping replaces values outside an interval with the nearest boundary', 'Derived · not drawn', 'Base pixels', 'public test asserts (0,127,255)', 'not rounded to 128', 'last planned step'];
    for (const text of required) if (!record.text.includes(text)) fail(scope, `deep missing ${text}`);
    await page.press('Tab');
    const tabInside = await page.evaluate(`document.querySelector('#deep-panel').contains(document.activeElement)`);
    if (!tabInside) fail(scope, 'Tab escaped drawer');
    writeFileSync(`${OUT}s8-${scope}.png`, await page.screenshot());
    await page.press('Escape');
    await waitFor(page, `!document.querySelector('#deep-panel')?.open && document.activeElement?.classList.contains('deep')`);
    deepEntries.push({ scope, lang, width, height, ...record, tabInside });
  } catch (error) {
    fail(scope, error.stack || error.message);
  } finally {
    await page.close();
  }
}

try {
  const configs = NEGATIVE ? [{ lang: 'en', width: 1440, height: 900 }] : [
    { lang: 'en', width: 1440, height: 900 }, { lang: 'zh', width: 1440, height: 900 },
    { lang: 'zh', width: 360, height: 844 }, { lang: 'zh', width: 390, height: 844 }, { lang: 'zh', width: 430, height: 844 },
    { lang: 'en', width: 360, height: 844 }, { lang: 'en', width: 390, height: 844 }, { lang: 'en', width: 430, height: 844 },
    { lang: 'en', width: 1440, height: 900, reduced: true }, { lang: 'zh', width: 390, height: 844, reduced: true },
  ];
  for (const config of configs) await stageEntry(config.lang, config.width, config.height, !!config.reduced);
  if (!NEGATIVE) {
    for (const config of configs.filter((item) => !item.reduced && (item.width === 1440 || (item.lang === 'zh' && item.width === 390)))) {
      await stageEntry(config.lang, config.width, config.height, false, 'previous');
    }
    for (const lang of ['en', 'zh']) for (const width of [1440, 360, 390, 430]) await deepEntry(lang, width, width === 1440 ? 900 : 844);
  }
} finally {
  await browser.close();
}

const stageStateCount = stageEntries.reduce((sum, entry) => sum + entry.states.length, 0);
const report = {
  base: BASE, capturedAt: new Date().toISOString(), step: STEP, totalSteps: TOTAL, negativeControl: NEGATIVE,
  stageEntryCount: stageEntries.length, stageStateCount,
  reducedStates: stageEntries.filter((entry) => entry.reduced).reduce((sum, entry) => sum + entry.states.length, 0),
  deepEntryCount: deepEntries.length,
  census: { M: NEGATIVE ? 0 : 1, S: 0, F: 0, X: 0, H: NEGATIVE ? 0 : 1 },
  minDesktopFont: Math.min(...stageEntries.filter((entry) => entry.width === 1440).flatMap((entry) => entry.states.map((state) => state.minFont))),
  minPhoneFont: Math.min(...stageEntries.filter((entry) => entry.width < 600).flatMap((entry) => entry.states.map((state) => state.minFont))),
  maxPhoneControlsBottom: Math.max(...stageEntries.filter((entry) => entry.width < 600).flatMap((entry) => entry.states.map((state) => state.controlsBottom))),
  stageEntries, deepEntries, failures,
};
writeFileSync(`${OUT}report.json`, JSON.stringify(report, null, 2));
console.log(JSON.stringify({ stageEntries: stageEntries.length, stageStateCount, reducedStates: report.reducedStates,
  deepEntries: deepEntries.length, census: report.census, minDesktopFont: report.minDesktopFont,
  minPhoneFont: report.minPhoneFont, maxPhoneControlsBottom: report.maxPhoneControlsBottom, failures }, null, 2));
if (NEGATIVE) {
  if (!failures.length) process.exitCode = 1;
  else console.log(`negative control detected ${failures.length} expected failures`);
} else if (failures.length) process.exitCode = 1;
