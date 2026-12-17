import { createHash } from 'node:crypto';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { launch, sleep } from './lib/browser.mjs';

const base = (process.env.BASE || 'http://localhost:4530/learning-sglang').replace(/\/$/, '');
const out = process.env.OUT || '.bot/out/ml229-audit';
const steps = (process.env.STEPS || '3,5').split(',').map(Number);
const finals = { 3: 4, 4: 13, 5: process.env.BASELINE === '1' ? 3 : 4 };
const failures = [];
const states = [];
const deepStates = [];
mkdirSync(out, { recursive: true });
const check = (condition, message) => { if (!condition) failures.push(message); };
const signature = (value) => createHash('sha256').update(JSON.stringify(value)).digest('hex');

const inspect = `(() => {
  const root = document.querySelector('.viz'), svg = root?.querySelector('svg');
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
  const texts = [...svg.querySelectorAll('text')].filter((el) => el.textContent.trim() && opacity(el) >= 0.9 && !el.closest('[aria-hidden="true"]'));
  const boxes = texts.map((el) => ({ el, rect: el.getBoundingClientRect() }));
  const overlaps = [];
  for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) {
    const a = boxes[i].rect, b = boxes[j].rect;
    if (Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1) overlaps.push([boxes[i].el.textContent.trim(), boxes[j].el.textContent.trim()]);
  }
  const svgRect = svg.getBoundingClientRect();
  const sizes = texts.map((el) => {
    const ctm = el.getScreenCTM();
    return { text: el.textContent.trim().replace(/\\s+/g, ' '), size: ctm ? parseFloat(getComputedStyle(el).fontSize) * Math.hypot(ctm.b, ctm.d) : 0 };
  });
  const uncontained = [...svg.querySelectorAll('[data-repeat-index],[data-output-card],[data-response-config],[data-response-table],[data-response-row],[data-token-account],[data-metric-account],[data-tokenizer-card]')].flatMap((card) => {
    const bound = card.querySelector('rect')?.getBoundingClientRect();
    if (!bound) return [];
    return [...card.querySelectorAll('text')].filter((el) => opacity(el) >= 0.9).map((el) => {
      const rect = el.getBoundingClientRect();
      return { text: el.textContent.trim(), by: Math.max(bound.left - rect.left, rect.right - bound.right, bound.top - rect.top, rect.bottom - bound.bottom) };
    }).filter((item) => item.by > 1);
  });
  const responseRows = [...svg.querySelectorAll('[data-response-row]')].map((row) => ({
    id: row.getAttribute('data-response-row'),
    completion: row.querySelector('[data-completion]')?.textContent.trim() || '',
    latency: row.querySelector('[data-latency]')?.textContent.trim() || '',
  }));
  const footerCollisions = [...svg.querySelectorAll('text.note,text.footnote')].filter((el) => opacity(el) >= 0.9).flatMap((el) => {
    const a = el.getBoundingClientRect();
    return [...svg.querySelectorAll('rect')].filter((rect) => opacity(rect) >= 0.9).map((rect) => {
      const b = rect.getBoundingClientRect();
      const width = Math.min(a.right, b.right) - Math.max(a.left, b.left);
      const height = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
      return width > 1 && height > 1 ? { text: el.textContent.trim(), width, height } : null;
    }).filter(Boolean);
  });
  const caption = document.querySelector('.caption')?.getBoundingClientRect();
  const controls = document.querySelector('.controls')?.getBoundingClientRect();
  return {
    step: Number(root.getAttribute('data-animation-step')) + 1,
    phase: Number(root.getAttribute('data-animation-phase')),
    finalPhase: Number(root.getAttribute('data-animation-final-phase')),
    counter: document.querySelector('.counter')?.textContent.trim().replace(/\\s+/g, ' '),
    aria: svg.getAttribute('aria-label'),
    caption: document.querySelector('.caption')?.textContent.trim().replace(/\\s+/g, ' '),
    visibleTexts: texts.map((el) => el.textContent.trim().replace(/\\s+/g, ' ')),
    mechanism: [...svg.querySelectorAll('text,rect,line,path')].filter((el) => opacity(el) >= 0.9 && !el.closest('defs,marker,[aria-hidden="true"]')).map((el) => el.outerHTML),
    responseRows, uncontained, footerCollisions,
    minFont: sizes.length ? Math.min(...sizes.map((item) => item.size)) : 0,
    minFontText: sizes.sort((a, b) => a.size - b.size)[0]?.text || '',
    overlaps,
    overflow: boxes.filter(({ rect }) => rect.left < svgRect.left - 1 || rect.right > svgRect.right + 1).map(({ el, rect }) => ({ text: el.textContent.trim(), by: Math.max(svgRect.left - rect.left, rect.right - svgRect.right) })),
    pageOverflow: document.documentElement.scrollWidth > document.documentElement.clientWidth + 1,
    captionClipped: (() => { const el = document.querySelector('.caption'); return el ? el.scrollHeight > el.clientHeight + 1 : true; })(),
    controlsBottom: controls?.bottom,
    captionBottom: caption?.bottom,
    innerHeight,
    innerWidth,
  };
})()`;

async function waitFor(page, expression, timeout = 25000) {
  const start = Date.now();
  while (Date.now() - start < timeout) {
    if (await page.evaluate(expression)) return;
    await sleep(60);
  }
  throw new Error(`Timed out: ${expression}`);
}

async function openStep(page, step, lang, entry) {
  const url = `${base}/ml-sys/ch/39-benchmark-inputs/?step=${entry === 'previous' ? step - 1 : step}`;
  await page.goto(url);
  await page.evaluate(`localStorage.setItem('lang', '${lang}'); localStorage.setItem('deep', '0')`);
  await page.goto(url);
  await waitFor(page, `document.querySelector('.viz')?.getAttribute('data-animation-step') === '${entry === 'previous' ? step - 2 : step - 1}'`);
  await sleep(350);
  if (entry === 'previous') {
    await page.press('ArrowRight');
    await waitFor(page, `document.querySelector('.viz')?.getAttribute('data-animation-step') === '${step - 1}'`);
  }
}

function contentProblems(step, phase, lang, state) {
  const text = state.visibleTexts.join(' | ');
  const problems = [];
  const need = (condition, label) => { if (!condition) problems.push(label); };
  if (step === 3) {
    if (phase === 0) {
      need(text.includes('run_benchmark') && text.includes('get_tokenizer'), 'tokenizer entry path');
      const run = text.indexOf('run_benchmark'), helper = text.indexOf('get_tokenizer'), loader = text.indexOf('AutoTokenizer.from_pretrained');
      need(run >= 0 && helper > run && loader > helper, 'setup preserves run_benchmark → get_tokenizer → from_pretrained order');
      need(text.includes('AutoTokenizer.from_pretrained') && text.includes('tokenizer'), 'loaded tokenizer object');
      need(text.includes('trust_remote_code=True'), 'SGLang trust opt-in');
      need(text.includes('HF default False') || text.includes('Transformers default False') || text.includes('HF 默认 False') || text.includes('Transformers 默认 False'), 'Transformers default');
      need(text.includes('no CLI flag') || text.includes('no extra CLI flag') || text.includes('无需 CLI flag') || text.includes('无需额外 CLI flag'), 'no extra trust CLI flag');
      need(text.includes('client') || text.includes('客户端'), 'client-side trust boundary');
      need(text.includes('no dataset') || text.includes('不构造数据集'), 'load failure stops before dataset and requests');
    }
    if (phase >= 1) {
      need(text.includes('X/A') && text.includes('tokenizer.encode(prompt)'), 'real encode operation on X/A');
      need(text.includes('constructed') || text.includes('构造'), 'constructed IDs remain explicit');
      need(text.includes('trust') && (text.includes('HF default False') || text.includes('Transformers default False') || text.includes('HF 默认 False') || text.includes('Transformers 默认 False')), 'persistent trust boundary');
    }
    if (phase >= 2) need(text.includes('9 IDs'), 'repeat produces nine IDs');
    if (phase >= 3) need(text.includes('8 kept') && text.includes('1 removed'), 'truncate to eight IDs');
    if (phase === finals[step]) {
      need(text.includes('X/A'), 'Step 3 identifies X/A');
      need(text.includes('prompt 8') || text.includes('prompt_len = 8') || text.includes('8 + 4') || text.includes('申请输出 4') || text.includes('申请 4'), 'X/A prompt and requested output');
      need(text.includes('Y') && (text.includes('prompt 16') || text.includes('16 + 8') || text.includes('申请输出 8') || text.includes('申请 8')), 'Step 5 Y identity on the Step 3 seam');
      need(text.includes('original assistant 50') || text.includes('original assistant = 50') || text.includes('原 assistant 50') || text.includes('原 assistant = 50') || text.includes('not 50') || text.includes('不是 50'), 'independent original assistant length');
      need(text.includes('AutoTokenizer.from_pretrained'), 'final state preserves from_pretrained');
      need(text.includes('not weights') || text.includes('not model weights') || text.includes('不是权重') || text.includes('不是模型权重'), 'final tokenizer object is not model weights');
      need(text.includes('no CLI flag') || text.includes('no extra CLI flag') || text.includes('无需 CLI flag') || text.includes('无需额外 CLI flag'), 'final state preserves no-extra-flag boundary');
      need(text.includes('custom code in client') || text.includes('custom tokenizer/config code') || text.includes('自定义代码在客户端') || text.includes('自定义 tokenizer/config 代码'), 'final state preserves client code boundary');
      need(text.includes('uncaught') || text.includes('未捕获'), 'final state preserves uncaught failure');
      need(text.includes('generation requests') || text.includes('生成请求'), 'final failure names generation requests');
      need(text.includes('input_ids') && (text.includes('default: text') || text.includes('default decodes text') || text.includes('默认：text') || text.includes('默认解码为文本')), 'final state preserves ID and default-text request modes');
      need(text.includes('--tokenize-prompt') && (text.includes('both modes') || text.includes('loading still happens') || text.includes('两种请求模式') || text.includes('仍会加载')), 'request representation is separate from tokenizer loading');
      if (state.innerWidth < 600) {
        const run = text.indexOf('run_benchmark'), helper = text.indexOf('get_tokenizer'), loader = text.indexOf('AutoTokenizer.from_pretrained');
        need(run >= 0 && helper > run && loader > helper, 'phone preserves run_benchmark → get_tokenizer → from_pretrained order');
      }
    }
  }
  if (step === 4 && phase === finals[step]) {
    need(text.includes('CONSTRUCTED SHAREGPT SET') || text.includes('CONSTRUCTED RAW ROWS') || text.includes('构造 SHAREGPT 记录集') || text.includes('构造原始行'), 'Step 4 starts a separate ShareGPT record set');
    need(text.includes('no DatasetRow or replay') || text.includes('不生成 DatasetRow 或 replay') || (text.includes('未检查行不生成请求') && text.includes('没有 replay')), 'unchecked rows have no DatasetRow or replay');
  }
  if (step === 5) {
    if (phase >= 1) {
      const expected = [['A', '8', '320'], ['B', '3', '620'], ['C', '8', '360'], ['D', '5', '340']];
      for (const [id, completion, latency] of expected) {
        const row = state.responseRows.find((item) => item.id === id);
        need(row?.completion === completion && row?.latency === latency, `${id} completion/E2E ${JSON.stringify(row)}`);
      }
      need(text.includes('c = completion_tokens') && text.includes('L = E2E'), 'response field definitions');
      need(text.includes('L = done − start') || text.includes('L = E2E = done − start'), 'E2E endpoint definition');
    }
    if (phase >= 2) {
      need(text.includes('64 input + 32 requested') || text.includes('96 requested') || text.includes('申请 96') || text.includes('32 申请 = 96'), 'requested token account');
      need(text.includes('64 input + 24 reported') || text.includes('64 + 24 reported = 88') || text.includes('64 + 24 实际 = 88') || text.includes('24 实际 = 88'), 'reported token account');
    }
    if (phase >= 3) {
      need(text.includes('320 + 620 + 360 + 340') || text.includes('ΣL = 1,640') || text.includes('平均 L = 1,640'), 'mean E2E inputs');
      need(text.includes('1,640 ÷ 4 = 410 ms'), 'mean E2E result');
      need(text.includes('1,840') && text.includes('160') && text.includes('2,000 ms'), 'report window arithmetic');
      need(text.includes('≠ 410 ms') || text.includes('≠ mean E2E 410 ms') || text.includes('≠ 平均 E2E 410 ms'), 'mean E2E is not report wall time');
    }
    if (phase >= 4) {
      need(text.includes('88 ÷ 2.000 s = 44 tokens/s') || text.includes('88 ÷ 2.000 s = 44 token/s'), 'total throughput from returned tokens and report window');
      if (lang === 'en') {
        need(state.caption.includes('64 input + 24 reported = 88'), 'caption names input plus reported output');
        need(!state.caption.startsWith('Reported outputs make 88'), 'caption does not call 88 output-only');
      } else {
        need(state.caption.includes('实际输出合计 24') && state.caption.includes('88 ÷ 2.000 = 44 token/s'), 'Chinese caption names output total and total-token rate');
      }
      need(text.includes('W excluded') || text.includes('warmup W out') || text.includes('warmup W 不计入') || text.includes('预热 W 不计入'), 'warmup W is visibly excluded');
    }
  }
  return problems;
}

async function capture(page, combo, phase) {
  await waitFor(page, `document.querySelector('.viz')?.getAttribute('data-animation-phase') === '${phase}'`);
  await sleep(350);
  const state = await page.evaluate(inspect);
  const name = `s${combo.step}-${combo.lang}-${combo.width}-${combo.entry}-p${phase}`;
  check(!state.missing, `${name}: missing viz`);
  if (state.missing) return null;
  check(state.step === combo.step && state.phase === phase && state.finalPhase === finals[combo.step] && state.counter === `0${combo.step} / 06`, `${name}: wrong identity`);
  check(state.aria === state.caption, `${name}: ARIA/caption mismatch`);
  check(state.minFont >= 10, `${name}: small text ${state.minFont} on ${state.minFontText}`);
  check(!state.overlaps.length && !state.overflow.length && !state.uncontained.length && !state.footerCollisions.length && !state.pageOverflow && !state.captionClipped, `${name}: geometry ${JSON.stringify({ overlaps: state.overlaps, overflow: state.overflow, uncontained: state.uncontained, footerCollisions: state.footerCollisions, pageOverflow: state.pageOverflow, captionClipped: state.captionClipped })}`);
  if (combo.width < 600) check(state.controlsBottom <= combo.height + 0.01 && state.captionBottom <= combo.height + 0.01, `${name}: vertical budget ${JSON.stringify({ controlsBottom: state.controlsBottom, captionBottom: state.captionBottom, height: combo.height })}`);
  for (const problem of contentProblems(combo.step, phase, combo.lang, state)) check(false, `${name}: ${problem}`);
  const record = { name, ...combo, phase, signature: signature(state.mechanism), ...state, mechanism: undefined };
  const png = await page.screenshot();
  writeFileSync(join(out, `${name}.png`), png);
  states.push(record);
  return record;
}

async function captureDeep(browser, step, lang, width) {
  const page = await browser.tab({ width, height: width === 1440 ? 900 : 844, mobile: width !== 1440, reducedMotion: true });
  const name = `deep-s${step}-${lang}-${width}`;
  try {
    await openStep(page, step, lang, 'direct');
    await waitFor(page, `document.querySelector('.viz')?.getAttribute('data-animation-phase') === '${finals[step]}'`);
    await page.evaluate(`document.querySelector('button.deep').click()`);
    await waitFor(page, `document.querySelector('#deep-panel')?.open === true`);
    await sleep(300);
    const result = await page.evaluate(`(() => {
      const body = document.querySelector('.deep-body'), panel = document.querySelector('#deep-panel'), bodyRect = body.getBoundingClientRect();
      const stageTexts = [...document.querySelectorAll('.viz svg text')].filter((el) => {
        const style = getComputedStyle(el);
        return el.textContent.trim() && style.display !== 'none' && style.visibility !== 'hidden' && Number(style.opacity) >= 0.9;
      });
      const stageSizes = stageTexts.map((el) => {
        const ctm = el.getScreenCTM();
        return ctm ? parseFloat(getComputedStyle(el).fontSize) * Math.hypot(ctm.b, ctm.d) : 0;
      });
      const caption = document.querySelector('.caption');
      return {
        stageMinFont: stageSizes.length ? Math.min(...stageSizes) : 0,
        stageCaptionClipped: caption ? caption.scrollHeight > caption.clientHeight + 1 : true,
        expanded: document.querySelector('button.deep')?.getAttribute('aria-expanded'),
        heading: body.querySelector('h2')?.textContent.trim() || '',
        text: body.textContent.replace(/\\s+/g, ' ').trim(),
        katexErrors: body.querySelectorAll('.katex-error').length,
        bodyOverflow: body.scrollWidth - body.clientWidth,
        pageOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        uncontained: [...body.querySelectorAll('.katex-display, table')].filter((el) => { const r = el.getBoundingClientRect(); return r.width > 0 && (r.left < bodyRect.left - 1 || r.right > bodyRect.right + 1); }).length,
        focusInside: panel.contains(document.activeElement),
      };
    })()`);
    check(result.expanded === 'true' && result.focusInside, `${name}: expansion/focus`);
    check(result.stageMinFont >= 10 && !result.stageCaptionClipped, `${name}: open-drawer stage font/caption ${JSON.stringify({ stageMinFont: result.stageMinFont, stageCaptionClipped: result.stageCaptionClipped })}`);
    check(result.heading.includes(lang === 'en' ? `Step ${step}` : `第 ${step} 步`), `${name}: wrong heading ${result.heading}`);
    check(result.katexErrors === 0 && result.bodyOverflow <= 1 && result.pageOverflow <= 1 && result.uncontained === 0, `${name}: deep rendering/overflow`);
    if (step === 3) {
      check(result.text.includes('X/A') && (result.text.includes('prompt length 16') || result.text.includes('prompt 长度 16') || result.text.includes('16 + 8')) && (result.text.includes('requested output 8') || result.text.includes('申请输出 8') || result.text.includes('16 + 8')), `${name}: missing X/A to Y seam`);
      check(result.text.includes('get_tokenizer') && result.text.includes('AutoTokenizer.from_pretrained'), `${name}: missing tokenizer entry and loaded object`);
      check(result.text.includes('trust_remote_code=True') && result.text.includes('False'), `${name}: missing trust choice and Transformers default`);
      check(result.text.includes('uncaught') || result.text.includes('未捕获'), `${name}: missing uncaught failure boundary`);
      check(result.text.includes('2181-2193') && result.text.includes('2220'), `${name}: missing selection and request-order citations`);
    }
    if (step === 5) {
      for (const value of ['88', '410', '2.000', '44', '1,640', '1,840', '160']) check(result.text.includes(value), `${name}: missing ${value}`);
      check(result.text.includes('1302') && result.text.includes('1689-1698'), `${name}: missing metric and wall-clock citations`);
    }
    const png = await page.screenshot();
    writeFileSync(join(out, `${name}.png`), png);
    await page.press('Escape');
    await waitFor(page, `document.activeElement === document.querySelector('button.deep')`, 2500);
    deepStates.push({ name, step, lang, width, ...result, text: undefined });
  } finally {
    await page.close();
  }
}

let browser;
try {
  browser = await launch({ width: 1440, height: 900 });
  for (const step of steps) {
    for (const lang of ['en', 'zh']) for (const width of [1440, 390]) {
      const height = width === 1440 ? 900 : 844;
      const direct = { step, lang, width, height, entry: 'direct' };
      console.log(`stage s${step}-${lang}-${width}-direct`);
      const page = await browser.tab({ width, height, mobile: width !== 1440 });
      await openStep(page, step, lang, 'direct');
      let previous = null;
      for (let phase = 0; phase <= finals[step]; phase++) {
        const record = await capture(page, direct, phase);
        if (record && previous) check(record.signature !== previous.signature, `${record.name}: mechanism did not change`);
        if (record) previous = record;
      }
      await page.close();
      const previousEntry = { step, lang, width, height, entry: 'previous' };
      const prior = await browser.tab({ width, height, mobile: width !== 1440 });
      await openStep(prior, step, lang, 'previous');
      const early = await capture(prior, previousEntry, 0);
      const late = await capture(prior, previousEntry, finals[step]);
      if (early && late) check(early.signature !== late.signature, `${late.name}: previous-entry mechanism did not change`);
      await prior.close();
      const reduced = await browser.tab({ width, height, mobile: width !== 1440, reducedMotion: true });
      await openStep(reduced, step, lang, 'direct');
      await capture(reduced, { step, lang, width, height, entry: 'reduced' }, finals[step]);
      await reduced.close();
      if (step === 3) {
        const seam = await browser.tab({ width, height, mobile: width !== 1440, reducedMotion: true });
        await openStep(seam, 4, lang, 'direct');
        await capture(seam, { step: 4, lang, width, height, entry: 'next-seam' }, finals[4]);
        await seam.close();
      }
    }
    for (const lang of ['en', 'zh']) for (const width of [360, 430]) {
      const height = 844;
      const reduced = await browser.tab({ width, height, mobile: true, reducedMotion: true });
      await openStep(reduced, step, lang, 'direct');
      await capture(reduced, { step, lang, width, height, entry: 'reduced' }, finals[step]);
      await reduced.close();
      if (step === 3) {
        const seam = await browser.tab({ width, height, mobile: true, reducedMotion: true });
        await openStep(seam, 4, lang, 'direct');
        await capture(seam, { step: 4, lang, width, height, entry: 'next-seam' }, finals[4]);
        await seam.close();
      }
    }
    for (const lang of ['en', 'zh']) for (const width of [1440, 360, 390, 430]) await captureDeep(browser, step, lang, width);
  }
} finally {
  await browser?.close();
}

const summary = {
  failures,
  steps,
  stageStates: states.length,
  entries: new Set(states.map((state) => `s${state.step}-${state.lang}-${state.width}-${state.entry}`)).size,
  deepStates: deepStates.length,
  minFont: states.reduce((min, state) => Math.min(min, state.minFont), Infinity),
  maxPhoneControlsBottom: Math.max(...states.filter((state) => state.width < 600).map((state) => state.controlsBottom)),
};
writeFileSync(join(out, 'report.json'), JSON.stringify({ summary, states, deepStates }, null, 2) + '\n');
console.log(JSON.stringify(summary, null, 2));
process.exitCode = failures.length ? 1 : 0;
