// Verify Z07's benchmark record across phases, languages, viewports, entries, and deep dives.
// Start the dev server, then run `BASE=http://localhost:4362/learning-sglang node .bot/out/z07-benchmark-record-audit.mjs`.
import { createHash } from 'node:crypto';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { launch, sleep } from '../../scripts/lib/browser.mjs';

const base = (process.env.BASE || 'http://localhost:4362/learning-sglang').replace(/\/$/, '');
const out = process.env.OUT || '.bot/out/z07-benchmark-record-audit';
const states = [];
const deepStates = [];
const reusedStates = [];
const failures = [];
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
    const group = el.closest('[data-card]');
    const cardRect = group?.querySelector(':scope > rect')?.getBoundingClientRect();
    if (!cardRect) return false;
    return rect.left < cardRect.left - 1 || rect.right > cardRect.right + 1 || rect.top < cardRect.top - 1 || rect.bottom > cardRect.bottom + 1;
  }).map(({ el }) => el.textContent.trim());
  const caption = document.querySelector('.caption');
  const captionSpan = caption?.querySelector('span');
  const lineHeight = caption ? parseFloat(getComputedStyle(caption).lineHeight) : 0;
  return {
    step: Number(root.getAttribute('data-animation-step')) + 1,
    phase: Number(root.getAttribute('data-animation-phase')),
    finalPhase: Number(root.getAttribute('data-animation-final-phase')),
    counter: document.querySelector('.counter')?.textContent.trim().replace(/\\s+/g, ' '),
    deepExpanded: document.querySelector('button.deep')?.getAttribute('aria-expanded'),
    visibleTexts: texts.map((el) => el.textContent.trim().replace(/\\s+/g, ' ')),
    faintTexts: [...svg.querySelectorAll('text')].filter((el) => el.textContent.trim() && opacity(el) >= 0.05).map((el) => el.textContent.trim().replace(/\\s+/g, ' ')),
    loopBadge: texts.some((el) => /^(loops|循环)/.test(el.textContent.trim())),
    recordFields: [...svg.querySelectorAll('[data-record]')].filter((el) => opacity(el) >= 0.90).map((el) => el.getAttribute('data-record')),
    mechanism: { texts: texts.map((el) => el.textContent.trim()), shapes: shapes.map((el) => el.outerHTML) },
    minFont: sizes.length ? Math.min(...sizes.map((item) => item.size)) : 0,
    minFontText: sizes.sort((a, b) => a.size - b.size)[0]?.text || '',
    overlaps, overflow, cardOverflow,
    captionLines: captionSpan && lineHeight ? Math.round(captionSpan.getBoundingClientRect().height / lineHeight) : 0,
    pageOverflow: document.documentElement.scrollWidth > document.documentElement.clientWidth + 1,
  };
})()`;

async function openStep(page, lang, entry) {
  const step = entry === 'direct' ? 7 : 6;
  const url = `${base}/ml-sys/ch/14-profile-rl-systems/?step=${step}`;
  await page.goto(url);
  await page.evaluate(`localStorage.setItem('lang', '${lang}'); localStorage.setItem('deep', '0')`);
  await page.goto(url);
  await sleep(800);
  if (entry === 'previous') {
    await page.press('ArrowRight');
    await sleep(100);
  }
}

function checkRecord(combo, phase, state, name) {
  const has = (text) => state.visibleTexts.includes(text);
  const zh = combo.lang === 'zh';
  check(zh ? has('要回答什么') && has('训练 ≠ 服务') : has('QUESTION') && has('training ≠ serving'), `${name}: benchmark target missing`);
  check(has(zh ? '证据记录' : 'EVIDENCE RECORD') === (phase >= 1), `${name}: record card appears in the wrong phase`);
  check(state.recordFields.includes('load') === (phase >= 1), `${name}: reported load appears in the wrong phase`);
  check(state.recordFields.includes('result') === (phase >= 2), `${name}: reported result appears in the wrong phase`);
  check(state.recordFields.includes('missing') === (phase >= 3), `${name}: missing-evidence row appears in the wrong phase`);
  check(has(zh ? '能精确重跑吗' : 'EXACT RERUN?') === (phase >= 4), `${name}: rerun verdict appears in the wrong phase`);
  for (const label of (zh ? ['配置相同？', '输入相同？', '每次结果？'] : ['same setup ?', 'same inputs ?', 'every run ?'])) {
    check(state.faintTexts.includes(label) === (phase >= 4), `${name}: unfocused rerun question ${label} appears in the wrong phase`);
  }
  if (phase === 4) {
    check(has(zh ? '配置相同？' : 'same setup ?') && has(zh ? '输入相同？' : 'same inputs ?') && has(zh ? '每次结果？' : 'every run ?'), `${name}: rerun questions missing`);
    const missingFields = combo.width === 390 ? (zh ? '没记：commit' : 'missing: commit') : (zh ? '没记：run commit' : 'missing: run commit');
    check(state.visibleTexts.some((text) => text.includes(missingFields)), `${name}: missing fields not named`);
    const seam = combo.width === 390 ? (zh ? '下一章：reserved 为什么还涨？' : 'Next chapter: why does reserved keep growing?') : (zh ? '下一章：请求都结束了，reserved 为什么还一直涨？' : 'Next chapter: requests finish, so why does reserved memory keep growing?');
    check(state.visibleTexts.some((text) => text.includes(seam)), `${name}: chapter seam missing`);
  }
}

async function capture(page, combo, phase) {
  const name = `s7-${combo.lang}-${combo.width}-${combo.entry}-p${phase}`;
  let state;
  for (let i = 0; i < 200; i++) {
    state = await page.evaluate(inspect);
    const markerReady = phase === 0 || (phase === 1 ? state.recordFields?.includes('load') : phase === 2 ? state.recordFields?.includes('result') : phase === 3 ? state.recordFields?.includes('missing') : state.visibleTexts?.includes(combo.lang === 'zh' ? '能精确重跑吗' : 'EXACT RERUN?'));
    if (state.step === 7 && state.phase === phase && state.counter === '07 / 07' && markerReady) break;
    await sleep(40);
  }
  check(!state.missing, `${name}: viz missing`);
  if (state.missing) return null;
  check(state.step === 7 && state.phase === phase && state.finalPhase === 4 && state.counter === '07 / 07', `${name}: bad identity`);
  check(state.deepExpanded === 'false', `${name}: deep drawer covered the stage`);
  check(!state.loopBadge, `${name}: held reveal must not carry a loops badge`);
  check(state.minFont >= 10, `${name}: minimum font ${state.minFont} on ${state.minFontText}`);
  check(state.captionLines <= 3, `${name}: caption has ${state.captionLines} lines`);
  check(!state.overlaps.length && !state.overflow.length && !state.cardOverflow.length && !state.pageOverflow, `${name}: geometry failed ${JSON.stringify({ overlaps: state.overlaps, overflow: state.overflow, cardOverflow: state.cardOverflow, pageOverflow: state.pageOverflow })}`);
  checkRecord(combo, phase, state, name);
  const signature = hash(state.mechanism);
  const png = await page.screenshot();
  const filename = `${name}.png`;
  writeFileSync(join(out, filename), png);
  const record = { name, lang: combo.lang, width: combo.width, entry: combo.entry, phase, signature, ...state, mechanism: undefined, pngMd5: createHash('md5').update(png).digest('hex') };
  states.push(record);
  return record;
}

async function captureDeep(page, lang, width) {
  await openStep(page, lang, 'direct');
  for (let i = 0; i < 200; i++) {
    const current = await page.evaluate(`document.querySelector('.viz')?.getAttribute('data-animation-phase')`);
    if (current === '4') break;
    await sleep(40);
  }
  await page.evaluate(`(() => { const b = document.querySelector('button.deep'); if (b?.getAttribute('aria-expanded') !== 'true') b.click(); })()`);
  await sleep(450);
  const deep = await page.evaluate(`(() => {
    const body = document.querySelector('.deep-body');
    return {
      expanded: document.querySelector('button.deep')?.getAttribute('aria-expanded'),
      counter: document.querySelector('.counter')?.textContent.trim().replace(/\\s+/g, ' '),
      text: body?.textContent.replace(/\\s+/g, ' ').trim() || '',
      katexErrors: document.querySelectorAll('.deep-body .katex-error').length,
      rawMath: body?.textContent.includes('$$') || false,
      overflow: body ? body.scrollWidth - body.clientWidth : null,
      wide: body ? [...body.querySelectorAll('*')].filter((el) => {
        const style = getComputedStyle(el);
        return style.display !== 'none' && style.visibility !== 'hidden' && !el.closest('.katex-mathml');
      }).map((el) => ({
        tag: el.tagName, className: String(el.className), text: el.textContent?.replace(/\\s+/g, ' ').trim().slice(0, 120),
        scroll: el.scrollWidth - el.clientWidth,
        right: el.getBoundingClientRect().right - body.getBoundingClientRect().right,
      })).filter((item) => item.scroll > 1 || item.right > 1).slice(0, 20) : [],
      pageOverflow: document.documentElement.scrollWidth > document.documentElement.clientWidth + 1,
    };
  })()`);
  const stage = await page.evaluate(inspect);
  const name = `s7-${lang}-${width}-deep`;
  check(deep.expanded === 'true' && deep.counter === '07 / 07', `${name}: wrong open state`);
  check(stage.minFont >= 10, `${name}: drawer-open stage font ${stage.minFont} on ${stage.minFontText}`);
  check(stage.captionLines <= 3, `${name}: drawer-open caption has ${stage.captionLines} lines`);
  check(deep.text && !deep.katexErrors && !deep.rawMath && deep.overflow <= 1 && !deep.pageOverflow, `${name}: rendering failed ${JSON.stringify({ ...deep, text: undefined })}`);
  check(deep.text.includes('Goodput') && deep.text.includes('seed') && deep.text.includes(lang === 'en' ? 'per-run' : '逐次'), `${name}: record checklist incomplete`);
  check(deep.text.includes(lang === 'en' ? 'not zero' : '不是 0'), `${name}: blank-field boundary missing`);
  const png = await page.screenshot();
  const filename = `${name}.png`;
  writeFileSync(join(out, filename), png);
  deepStates.push({ name, lang, width, ...deep, text: undefined, stageMinFont: stage.minFont, stageMinFontText: stage.minFontText, pngMd5: createHash('md5').update(png).digest('hex') });
}

async function captureReusedRecord(page, slug, step, lang, width) {
  const url = `${base}/ml-sys/ch/${slug}/?step=${step}`;
  await page.goto(url);
  await page.evaluate(`localStorage.setItem('lang', '${lang}'); localStorage.setItem('deep', '0')`);
  await page.goto(url);
  await sleep(900);
  await page.evaluate(`(() => { const b = document.querySelector('button.deep'); if (b?.getAttribute('aria-expanded') !== 'true') b.click(); })()`);
  await sleep(450);
  const state = await page.evaluate(`(() => {
    const body = document.querySelector('.deep-body');
    return {
      expanded: document.querySelector('button.deep')?.getAttribute('aria-expanded'),
      counter: document.querySelector('.counter')?.textContent.trim().replace(/\\s+/g, ' '),
      text: body?.textContent.replace(/\\s+/g, ' ').trim() || '',
      overflow: body ? body.scrollWidth - body.clientWidth : null,
      pageOverflow: document.documentElement.scrollWidth > document.documentElement.clientWidth + 1,
    };
  })()`);
  const name = `${slug}-s${step}-${lang}-${width}-deep`;
  const expectedCounter = step === 8 ? '08 / 08' : '06 / 06';
  const reference = lang === 'en' ? (step === 8 ? 'Chapter 14 Step 7' : 'Ch. 14 Step 7') : '第 14 章第 7 步';
  check(state.expanded === 'true' && state.counter === expectedCounter, `${name}: wrong open state`);
  check(state.text.includes(reference) && state.text.includes('seed'), `${name}: reused record reference missing`);
  check(state.overflow <= 1 && !state.pageOverflow, `${name}: reused record overflows ${JSON.stringify({ ...state, text: undefined })}`);
  const png = await page.screenshot();
  writeFileSync(join(out, `${name}.png`), png);
  reusedStates.push({ name, slug, step, lang, width, ...state, text: undefined, pngMd5: createHash('md5').update(png).digest('hex') });
}

let browser;
try {
  browser = await launch({ width: 1440, height: 900 });
  for (const combo of [{ lang: 'en', width: 1440 }, { lang: 'zh', width: 1440 }, { lang: 'zh', width: 390 }]) {
    for (const entry of ['direct', 'previous']) {
      const page = await browser.tab({ width: combo.width, height: combo.width === 390 ? 1400 : 900, mobile: combo.width === 390 });
      await openStep(page, combo.lang, entry);
      let previous = null;
      for (let phase = 0; phase < 5; phase++) {
        const record = await capture(page, { ...combo, entry }, phase);
        if (record && previous) check(record.signature !== previous.signature, `${record.name}: mechanism did not change`);
        if (record) previous = record;
      }
      await page.close();
    }
  }
  for (const lang of ['en', 'zh']) for (const width of [1440, 360, 390, 430]) {
    const page = await browser.tab({ width, height: width === 1440 ? 900 : 1400, mobile: width !== 1440 });
    await captureDeep(page, lang, width);
    await page.close();
  }
  for (const [slug, step] of [['05-distributed-serving', 8], ['16-engineering-practice', 6]]) {
    for (const lang of ['en', 'zh']) for (const width of [360, 390, 430]) {
      const page = await browser.tab({ width, height: 1400, mobile: true });
      await captureReusedRecord(page, slug, step, lang, width);
      await page.close();
    }
  }
} finally {
  browser?.close();
}

const directFinal = states.filter((state) => state.entry === 'direct' && state.phase === 4);
for (const direct of directFinal) {
  const previous = states.find((state) => state.entry === 'previous' && state.phase === 4 && state.lang === direct.lang && state.width === direct.width);
  check(previous && JSON.stringify(previous.visibleTexts) === JSON.stringify(direct.visibleTexts), `${direct.name}: direct and previous final text differ`);
}
const transitions = states.filter((state) => state.phase > 0);
const changedTransitions = transitions.filter((state) => {
  const index = states.indexOf(state);
  const previous = states[index - 1];
  return previous && previous.lang === state.lang && previous.width === state.width && previous.entry === state.entry && previous.signature !== state.signature;
}).length;
const summary = {
  states: states.length,
  expectedStates: 30,
  transitions: transitions.length,
  changedTransitions,
  deepStates: deepStates.length,
  reusedStates: reusedStates.length,
  uniquePngHashes: new Set([...states, ...deepStates, ...reusedStates].map((state) => state.pngMd5)).size,
  minFont: states.length ? Math.min(...states.map((state) => state.minFont)) : 0,
  deepStageMinFont: deepStates.length ? Math.min(...deepStates.map((state) => state.stageMinFont)) : 0,
  overlaps: states.reduce((sum, state) => sum + state.overlaps.length, 0),
  overflow: states.reduce((sum, state) => sum + state.overflow.length, 0),
  cardOverflow: states.reduce((sum, state) => sum + state.cardOverflow.length, 0),
  failures,
};
writeFileSync(join(out, 'report.json'), JSON.stringify({ base, summary, states, deepStates, reusedStates }, null, 2) + '\n');
console.log(JSON.stringify({ summary, report: join(out, 'report.json') }, null, 2));
if (failures.length || states.length !== 30 || changedTransitions !== 24 || deepStates.length !== 8 || reusedStates.length !== 12) process.exit(1);
