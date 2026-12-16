import { createHash } from 'node:crypto';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { launch, sleep } from './lib/browser.mjs';

const base = (process.env.BASE || 'http://localhost:4894/learning-sglang').replace(/\/$/, '');
const out = process.env.OUT || '.bot/out/ml199-audit';
const selected = new Set((process.env.STEPS || '1,2,3,4,5,6').split(',').map(Number));
const full = process.env.FULL === '1';
const finalPhase = [4, 3, 3, 3, 3, 3];
const failures = [];
const states = [];
const deepStates = [];
let mechanismTransitions = 0;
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
    minFont: sizes.length ? Math.min(...sizes.map((item) => item.size)) : 0,
    minFontText: sizes.sort((a, b) => a.size - b.size)[0]?.text || '',
    overlaps,
    overflow: boxes.filter(({ rect }) => rect.left < svgRect.left - 1 || rect.right > svgRect.right + 1).map(({ el, rect }) => ({ text: el.textContent.trim(), by: Math.max(svgRect.left - rect.left, rect.right - svgRect.right) })),
    pageOverflow: document.documentElement.scrollWidth > document.documentElement.clientWidth + 1,
    captionClipped: (() => { const el = document.querySelector('.caption'); return el ? el.scrollHeight > el.clientHeight + 1 : true; })(),
    controlsBottom: controls?.bottom,
    captionBottom: caption?.bottom,
    documentHeight: document.documentElement.scrollHeight,
    innerHeight,
    layout: Object.fromEntries(['before-prefix', 'before-cut', 'before-previous-new', 'after-prefix', 'after-shifted', 'after-free'].map((name) => [name, Number(svg.querySelector('[data-' + name + ']')?.getAttribute('width') || 0)])),
    afterTokens: [...svg.querySelectorAll('[data-after-token]')].map((el) => ({ id: el.getAttribute('data-after-token'), position: Number(el.getAttribute('data-position')), stroke: el.querySelector('rect')?.getAttribute('stroke') || '' })),
    toolPosition: svg.querySelector('[data-tool-position]')?.textContent.trim() || '',
    movingSuffix: (() => { const el = svg.querySelector('[data-moving-suffix]'); return el ? { x: Number(el.getAttribute('x')), y: Number(el.getAttribute('y')), width: Number(el.getAttribute('width')), position: el.getAttribute('data-position') } : null; })(),
    movingKey: (() => { const el = svg.querySelector('[data-moving-key]'); return el ? { transform: el.getAttribute('transform'), position: el.getAttribute('data-key-position'), text: el.textContent.replace(/\\s+/g, ' ').trim() } : null; })(),
  };
})()`;

async function waitFor(page, expression, timeout = 12000) {
  const start = Date.now();
  while (Date.now() - start < timeout) {
    if (await page.evaluate(expression)) return;
    await sleep(60);
  }
  const diagnostic = await page.evaluate(`({ url: location.href, step: document.querySelector('.viz')?.getAttribute('data-animation-step'), phase: document.querySelector('.viz')?.getAttribute('data-animation-phase'), counter: document.querySelector('.counter')?.textContent })`);
  throw new Error(`Timed out: ${expression}; ${JSON.stringify(diagnostic)}`);
}

async function openStep(page, step, lang, entry) {
  const url = `${base}/ml-sys/ch/34-context-trimming/`;
  await page.goto(base);
  await page.evaluate(`localStorage.setItem('lang', '${lang}'); localStorage.setItem('deep', '0')`);
  await page.goto(`${url}?step=${entry === 'previous' ? step - 1 : step}`);
  await waitFor(page, `document.querySelector('.viz')?.getAttribute('data-animation-step') === '${entry === 'previous' ? step - 2 : step - 1}'`);
  await sleep(350);
  if (entry === 'previous') {
    await page.press('ArrowRight');
    await waitFor(page, `document.querySelector('.viz')?.getAttribute('data-animation-step') === '${step - 1}'`);
  }
}

function mechanismProblems(step, phase, state) {
  const text = state.visibleTexts.join(' | ');
  const problems = [];
  const need = (condition, label) => { if (!condition) problems.push(label); };
  if (step === 1) {
    need(text.includes('key + value') && (text.includes('cache = saved') || text.includes('cache = 保存')), 'KV and cache definitions');
    need(text.includes('without a valid cached pair') || text.includes('没有有效缓存对'), 'prefill definition');
    if (phase >= 3) {
      need((text.includes('PREVIOUS 32') && text.includes('NEXT 32')) || (text.includes('本次裁剪前') && text.includes('本次裁剪后')), 'previous/next cycle identities');
      need(text.includes('360,000') && text.includes('96,000'), 'cycle totals');
    }
    if (phase >= 4) need(text.includes('3.75'), 'cost ratio');
  } else if (step === 2) {
    need(text.includes('key + value') && (text.includes('cache = saved') || text.includes('cache = 保存')), 'KV and cache definitions');
    need(text.includes('without a valid cached pair') || text.includes('没有有效缓存对'), 'prefill definition');
    need(text.includes('27,000'), 'nonzero first round');
    if (phase >= 2) need(text.includes('381,000'), 'cached round-120 prefix');
    if (phase >= 3) need(text.includes('387,000'), 'window overflow question');
  } else if (step === 3) {
    need(text.includes('CUT_OLD') && text.includes('PREVIOUS_NEW'), 'before-region identities');
    need(state.layout['before-cut'] === state.layout['before-prefix'] * 4, '96,000 / 24,000 = 4 bar ratio');
    need(state.layout['before-previous-new'] === state.layout['before-cut'] * 2.75, '264,000 / 96,000 = 2.75 bar ratio');
    need(state.movingSuffix?.position === (phase >= 1 ? 'after' : 'before'), 'same suffix moves between BEFORE and AFTER');
    if (phase >= 1) {
      need(text.includes('FREE') && text.includes('NEXT_NEW'), 'free and next-new identities');
      need(state.layout['after-free'] === state.layout['before-cut'], 'cut and free share one scale');
      need(state.layout['after-shifted'] === state.layout['before-previous-new'], 'previous-new and shifted share one scale');
      need(text.includes('288,000') && text.includes('96,000'), 'retained and free arithmetic');
    }
    if (phase >= 2) need(text.includes('32'), '32-round cycle');
  } else if (step === 4) {
    need(text.includes('token ID') && text.includes('position'), 'card content versus position');
    need(text.includes('CUT_OLD'), 'removed-region identity');
    for (const id of ['SYS', 'A']) need(state.afterTokens.find((token) => token.id === id)?.stroke === 'var(--accent)', `${id} keeps the unmoved blue stroke`);
    if (phase >= 3) {
      need(state.afterTokens.find((token) => token.id === 'tool')?.position === 2, 'tool moves to p2');
      need(state.afterTokens.find((token) => token.id === 'answer')?.position === 3, 'answer moves to p3');
      need(!state.afterTokens.some((token) => token.id === 'old 1' || token.id === 'old 2'), 'cut cards leave the after row');
      need(text.includes('FREE') && text.includes('NEXT_NEW'), 'free slots accept next-new tokens');
    }
  } else if (step === 5) {
    need(text.includes('k_tool') && text.includes('45°'), 'constructed base vector and angle');
    need(text.includes('q0') && text.includes('p0'), 'separate query fixed at p0');
    need(text.includes('K_tool(p4)') && text.includes('(-1, 0)'), 'cached rotated key');
    need(text.includes('1 × (-1) + 0 × (0) = -1'), 'expanded cached-key score');
    need(state.movingKey?.position === (phase >= 2 ? 'p2' : 'p4'), 'same key changes position and value');
    if (phase >= 1) need(state.toolPosition.includes('p2'), 'tool moves to p2');
    if (phase >= 2) {
      need(text.includes('K_tool(p2)') && text.includes('(0, 1)'), 'recomputed rotated key');
      need(text.includes('1 × (0) + 0 × (1) = 0'), 'expanded new-position score');
    }
  } else if (step === 6) {
    need(text.includes('NEXT 32') || text.includes('接下来 32'), 'next-cycle identity');
    if (phase >= 2) need(text.includes('360,000') && text.includes('96,000'), 'next-cycle prefill account');
    if (phase >= 3) {
      need((text.includes('storage address') || text.includes('存储地址')) && text.includes('token position'), 'storage address versus token position');
      need(text.includes('p2 request') && text.includes('slot 17') && text.includes('K_tool(p4)') && text.includes('MISMATCH'), 'p2 request reads a p4 cache slot');
      need(text.includes('slot 99'), 'moving storage does not repair position');
      need(text.includes('11,250'), 'final average');
      need((text.includes('Chapter closes') || text.includes('Close:') || text.includes('本章收尾')) && text.includes('KV'), 'same closing statement on phone and desktop');
    }
  }
  return problems;
}

async function capture(page, combo, phase) {
  await waitFor(page, `document.querySelector('.viz')?.getAttribute('data-animation-phase') === '${phase}'`);
  await sleep(220);
  const state = await page.evaluate(inspect);
  const name = `s${combo.step}-${combo.lang}-${combo.width}-${combo.entry}-p${phase}`;
  check(!state.missing, `${name}: missing viz`);
  if (state.missing) return null;
  check(state.step === combo.step && state.phase === phase && state.finalPhase === finalPhase[combo.step - 1] && state.counter === `0${combo.step} / 06`, `${name}: wrong identity`);
  check(state.aria === state.caption, `${name}: ARIA/caption mismatch`);
  check(state.minFont >= 10, `${name}: small text ${state.minFont} on ${state.minFontText}`);
  check(!state.overlaps.length && !state.overflow.length && !state.pageOverflow && !state.captionClipped, `${name}: geometry ${JSON.stringify({ overlaps: state.overlaps, overflow: state.overflow, pageOverflow: state.pageOverflow, captionClipped: state.captionClipped })}`);
  if (combo.width < 600) check(state.controlsBottom <= combo.height + 0.01 && state.captionBottom <= combo.height + 0.01, `${name}: vertical budget ${JSON.stringify({ controlsBottom: state.controlsBottom, captionBottom: state.captionBottom, height: combo.height })}`);
  for (const problem of mechanismProblems(combo.step, phase, state)) check(false, `${name}: ${problem}`);
  const record = { name, ...combo, phase, signature: signature(state.mechanism), ...state, mechanism: undefined };
  if (phase === 0 || phase === finalPhase[combo.step - 1]) {
    const png = await page.screenshot();
    writeFileSync(join(out, `${name}.png`), png);
    record.pngMd5 = createHash('md5').update(png).digest('hex');
  }
  states.push(record);
  return record;
}

async function captureDeep(browser, step, lang, width) {
  const page = await browser.tab({ width, height: width === 1440 ? 900 : 844, mobile: width !== 1440 });
  const name = `deep-s${step}-${lang}-${width}`;
  try {
    await openStep(page, step, lang, 'direct');
    await waitFor(page, `document.querySelector('.viz')?.getAttribute('data-animation-phase') === '${finalPhase[step - 1]}'`);
    await page.evaluate(`document.querySelector('button.deep').click()`);
    await waitFor(page, `document.querySelector('#deep-panel')?.open === true`);
    await sleep(500);
    const result = await page.evaluate(`(() => {
      const body = document.querySelector('.deep-body'), panel = document.querySelector('#deep-panel'), bodyRect = body.getBoundingClientRect();
      return {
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
    check(result.heading.includes(lang === 'en' ? `Step ${step}` : `第 ${step} 步`), `${name}: wrong heading ${result.heading}`);
    check(result.katexErrors === 0 && result.bodyOverflow <= 1 && result.pageOverflow <= 1 && result.uncontained === 0, `${name}: deep rendering/overflow`);
    if (step <= 2) check(result.text.includes('valid cached pair') || result.text.includes('有效缓存对'), `${name}: missing cache-pair definition`);
    const png = await page.screenshot();
    writeFileSync(join(out, `${name}.png`), png);
    await page.press('Escape');
    await waitFor(page, `document.activeElement === document.querySelector('button.deep')`, 2500);
    deepStates.push({ name, step, lang, width, ...result, text: undefined, pngMd5: createHash('md5').update(png).digest('hex') });
  } finally {
    await page.close();
  }
}

let browser;
try {
  browser = await launch({ width: 1440, height: 900 });
  for (const step of selected) {
    const combos = full ? [
      { lang: 'en', width: 1440, height: 900, entry: 'direct' },
      { lang: 'zh', width: 1440, height: 900, entry: 'direct' },
      { lang: 'en', width: 390, height: 844, entry: 'direct' },
      { lang: 'zh', width: 360, height: 844, entry: 'direct' },
      { lang: 'zh', width: 390, height: 844, entry: 'direct' },
      { lang: 'zh', width: 430, height: 844, entry: 'direct' },
      ...(step > 1 ? [{ lang: 'zh', width: 390, height: 844, entry: 'previous' }] : []),
    ] : [
      { lang: 'en', width: 1440, height: 900, entry: 'direct' },
      { lang: 'zh', width: 390, height: 844, entry: 'direct' },
      ...(step > 1 ? [{ lang: 'zh', width: 390, height: 844, entry: 'previous' }] : []),
    ];
    for (const combo of combos) {
      const current = { ...combo, step };
      console.log(`stage s${step}-${combo.lang}-${combo.width}-${combo.entry}`);
      const page = await browser.tab({ width: combo.width, height: combo.height, mobile: combo.width !== 1440 });
      await openStep(page, step, combo.lang, combo.entry);
      const phases = combo.entry === 'direct' ? Array.from({ length: finalPhase[step - 1] + 1 }, (_, i) => i) : [0, finalPhase[step - 1]];
      let previous = null;
      let changes = 0;
      for (const phase of phases) {
        const record = await capture(page, current, phase);
        if (record && previous) {
          mechanismTransitions++;
          if (record.signature !== previous.signature) changes++;
          if (combo.step === 3 && record.movingSuffix?.position !== previous.movingSuffix?.position) {
            check(record.movingSuffix.width === previous.movingSuffix.width && (record.movingSuffix.x !== previous.movingSuffix.x || record.movingSuffix.y !== previous.movingSuffix.y), `${record.name}: suffix did not move on one scale`);
          }
          if (combo.step === 5 && record.movingKey?.position !== previous.movingKey?.position) {
            check(record.movingKey.transform !== previous.movingKey.transform && record.movingKey.text !== previous.movingKey.text, `${record.name}: key did not move and change value`);
          }
        }
        if (record) previous = record;
      }
      check(changes > 0, `s${step}-${combo.lang}-${combo.width}-${combo.entry}: no mechanism state change`);
      await page.close();
    }
    console.log(`reduced s${step}`);
    const reduced = await browser.tab({ width: 390, height: 844, mobile: true, reducedMotion: 'reduce' });
    await openStep(reduced, step, 'zh', 'direct');
    await capture(reduced, { step, lang: 'zh', width: 390, height: 844, entry: 'reduced' }, finalPhase[step - 1]);
    await reduced.close();
    for (const lang of ['en', 'zh']) for (const width of full ? [1440, 390] : [390]) await captureDeep(browser, step, lang, width);
  }
} finally {
  await browser?.close();
}

const summary = {
  failures,
  steps: [...selected],
  stageStates: states.length,
  deepStates: deepStates.length,
  mechanismTransitions,
  minFont: states.reduce((min, state) => Math.min(min, state.minFont), Infinity),
  maxPhoneControlsBottom: Math.max(...states.filter((state) => state.width < 600).map((state) => state.controlsBottom)),
};
writeFileSync(join(out, 'report.json'), JSON.stringify({ summary, states, deepStates }, null, 2) + '\n');
console.log(JSON.stringify(summary, null, 2));
process.exitCode = failures.length ? 1 : 0;
