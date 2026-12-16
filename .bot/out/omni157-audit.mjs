// Verify Omni-157 Step 2 across language, viewport, entry path, and animation phase.
// Usage: STEP=2 LANG=en WIDTH=1440 ENTRY=direct BASE=http://localhost:4969/learning-sglang node .bot/out/omni157-audit.mjs
import { createHash } from 'node:crypto';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { launch, sleep } from '../../scripts/lib/browser.mjs';

const base = (process.env.BASE || 'http://localhost:4969/learning-sglang').replace(/\/$/, '');
const step = Number(process.env.STEP) || 2;
if (![2, 3].includes(step)) throw new Error('STEP must be 2 or 3');
const lang = process.env.LANG === 'zh' ? 'zh' : 'en';
const entry = process.env.ENTRY === 'prev' ? 'prev' : 'direct';
const width = Number(process.env.WIDTH) || 1440;
const height = width <= 900 ? 844 : 900;
const phone = width <= 900;
const out = process.env.OUT || `.bot/out/omni157-s${step}-${lang}${phone ? width : 'desktop'}-${entry}`;
mkdirSync(out, { recursive: true });
const expectedFinal = step === 2 ? 4 : 12;
const required = step === 2 ? [
  [lang === 'zh' ? 'SHM = 共享内存' : 'Two'],
  ['object_id = A→talker_ar'],
  [lang === 'zh' ? '使用字段 · 尚未发布' : 'FIELDS IN USE · NOT SENT'],
  ['object_id = A→code2wav'],
  [lang === 'zh' ? '使用字段 · 尚未发布' : 'FIELDS IN USE · NOT SENT'],
] : [
  [lang === 'zh' ? '两次顺序发送' : 'two sequential sends'],
  ['DataRef', lang === 'zh' ? '写入操作未完成' : 'write still open'],
  ['ack = waiting'],
  [phone ? 'DataReady ✓' : (lang === 'zh' ? '发给这个 target' : 'sent to this target')],
  ['watch_pending'],
  ['job.ready ✓'],
  ['DataRef', lang === 'zh' ? '写入操作未完成' : 'write still open'],
  ['ack = waiting'],
  [phone ? 'DataReady ✓' : (lang === 'zh' ? '发给这个 target' : 'sent to this target')],
  ['watch_pending'],
  ['job.ready ✓'],
  ['ack = done ✓'],
  ['2/2 target ACKs'],
];
const laneRequired = step === 3 ? [
  null,
  ['talker_ar', 'DataRef'],
  ['talker_ar', 'ack = waiting'],
  ['talker_ar', phone ? 'DataReady ✓' : (lang === 'zh' ? '发给这个 target' : 'sent to this target')],
  ['talker_ar', 'watch_pending'],
  ['talker_ar', 'job.ready ✓'],
  ['code2wav', 'DataRef'],
  ['code2wav', 'ack = waiting'],
  ['code2wav', phone ? 'DataReady ✓' : (lang === 'zh' ? '发给这个 target' : 'sent to this target')],
  ['code2wav', 'watch_pending'],
  ['code2wav', 'job.ready ✓'],
  ['talker_ar', 'ack = done ✓'],
  ['code2wav', 'ack = done ✓'],
] : [];

const browser = await launch({ width, height });
const states = [];
try {
  const page = await browser.tab({ width, height, mobile: phone });
  await page.goto(`${base}/omni/ch/05-data-lifetime/?step=1`);
  await page.evaluate(`localStorage.setItem('lang', '${lang}'); localStorage.setItem('deep', '0')`);
  if (entry === 'prev') {
    await page.goto(`${base}/omni/ch/05-data-lifetime/?step=${step - 1}`);
    await sleep(900);
    await page.press('ArrowRight');
  } else {
    await page.goto(`${base}/omni/ch/05-data-lifetime/?step=${step}`);
  }
  await sleep(900);
  const finalPhase = await page.evaluate(`Number(document.querySelector('.viz')?.getAttribute('data-animation-final-phase'))`);
  if (finalPhase !== expectedFinal) throw new Error(`expected final phase ${expectedFinal}, got ${finalPhase}`);
  let previousSignature = null;
  for (let target = 0; target <= expectedFinal; target++) {
    await page.evaluate(`new Promise((resolve, reject) => {
      const root = document.querySelector('.viz');
      let departed = root?.getAttribute('data-animation-phase') !== '${target}';
      const deadline = Date.now() + 20000;
      const check = () => {
        const current = root?.getAttribute('data-animation-phase');
        if (current !== '${target}') departed = true;
        if (departed && root?.getAttribute('data-animation-step') === '${step - 1}' && current === '${target}') {
          resolve(true);
          return;
        }
        if (Date.now() > deadline) {
          reject(new Error('phase wait timed out'));
          return;
        }
        setTimeout(check, 30);
      };
      check();
    })`);
    await sleep(400);
    const state = await page.evaluate(`(() => {
      const root = document.querySelector('.viz');
      const svg = root.querySelector('svg');
      const opacity = (el) => {
        let value = 1;
        for (let node = el; node && node !== svg; node = node.parentElement) {
          const style = getComputedStyle(node);
          if (style.display === 'none' || style.visibility === 'hidden') return 0;
          value *= Number(style.opacity);
        }
        return value;
      };
      const texts = [...svg.querySelectorAll('text')].filter((el) => el.textContent.trim() && opacity(el) >= 0.05);
      const shapes = [...svg.querySelectorAll('rect,line,path')].filter((el) => !el.closest('defs,marker') && opacity(el) >= 0.05);
      const mechanism = {
        texts: texts.map((el) => [el.textContent.trim().replace(/\\s+/g, ' '), Math.round(opacity(el) * 100) / 100]),
        shapes: shapes.map((el) => [el.outerHTML, Math.round(opacity(el) * 100) / 100]),
      };
      const sizes = texts.map((el) => {
        const ctm = el.getScreenCTM();
        return ctm ? {
          size: parseFloat(getComputedStyle(el).fontSize) * Math.hypot(ctm.b, ctm.d),
          text: el.textContent.trim().replace(/\\s+/g, ' '),
        } : null;
      }).filter(Boolean);
      const smallest = sizes.sort((a, b) => a.size - b.size)[0];
      const boxes = texts.map((el) => ({ el, rect: el.getBoundingClientRect() }));
      const overlaps = [];
      for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) {
        const a = boxes[i].rect, b = boxes[j].rect;
        if (Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 &&
            Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1) {
          overlaps.push([boxes[i].el.textContent.trim(), boxes[j].el.textContent.trim()]);
        }
      }
      const svgRect = svg.getBoundingClientRect();
      const overflow = boxes.filter(({ rect }) => rect.left < svgRect.left - 1 || rect.right > svgRect.right + 1)
        .map(({ el }) => el.textContent.trim());
      const controls = document.querySelector('.controls')?.getBoundingClientRect();
      const caption = document.querySelector('.caption')?.getBoundingClientRect();
      return {
        step: Number(root.getAttribute('data-animation-step')) + 1,
        phase: Number(root.getAttribute('data-animation-phase')),
        finalPhase: Number(root.getAttribute('data-animation-final-phase')),
        counter: document.querySelector('.counter')?.textContent.trim().replace(/\\s+/g, ' '),
        aria: svg.getAttribute('aria-label'),
        text: texts.map((el) => el.textContent.trim().replace(/\\s+/g, ' ')),
        refs: [...svg.querySelectorAll('[data-fanout-ref]')].map((el) => el.getAttribute('data-fanout-ref')),
        lanes: Object.fromEntries([...svg.querySelectorAll('[data-fanout-lane]')].map((el) => [el.getAttribute('data-fanout-lane'), el.textContent.trim().replace(/\\s+/g, ' ')])),
        acks: Object.fromEntries([...svg.querySelectorAll('[data-fanout-ack]')].map((el) => [el.getAttribute('data-fanout-ack'), el.textContent.trim().replace(/\\s+/g, ' ')])),
        minFont: Math.round(smallest.size * 1000) / 1000,
        minFontText: smallest.text,
        overlaps,
        overflow,
        pageOverflow: document.documentElement.scrollWidth > window.innerWidth + 1,
        svgHeight: svgRect.height,
        captionY: caption?.y,
        controlsBottom: controls?.bottom,
        documentHeight: document.documentElement.scrollHeight,
        viewportHeight: window.innerHeight,
        mechanism,
      };
    })()`);
    const counter = state.counter?.match(/\d+/g)?.map(Number);
    if (state.step !== step || state.phase !== target || counter?.[0] !== step || counter?.[1] !== 7) {
      throw new Error(`phase ${target}: identity mismatch (counter: ${state.counter})`);
    }
    const missing = required[target].filter((text) => !state.text.some((line) => line.includes(text)));
    if (missing.length) throw new Error(`phase ${target}: missing ${missing.join(', ')}`);
    const forbidden = step === 2 ? [
      ...(target < 1 ? ['object_id = A→talker_ar'] : []),
      ...(target < 3 ? ['object_id = A→code2wav'] : []),
      'DataReady',
      'global ACK',
      'reader count = 2',
    ] : [
      ...(target < (phone ? 2 : 1) ? ['A→talker_ar'] : []),
      ...(target < 2 ? ['ack = waiting'] : []),
      ...(target < 4 ? ['watch_pending'] : []),
      ...(target < 5 ? ['job.ready ✓'] : []),
      ...(target < (phone ? 7 : 6) ? ['A→code2wav'] : []),
      ...(target < 11 ? ['ack = done ✓'] : []),
      'global ACK = true',
      'reader count = 2',
    ];
    const premature = forbidden.filter((text) => state.text.some((line) => line.includes(text)));
    if (premature.length) throw new Error(`phase ${target}: premature or false state ${premature.join(', ')}`);
    if (step === 2) {
      if (state.refs.length !== 2 || !state.refs.includes('talker_ar') || !state.refs.includes('code2wav')) {
        throw new Error(`phase ${target}: wrong target cards ${JSON.stringify(state.refs)}`);
      }
      const builtCount = state.text.filter((line) => line.includes('object_id = A→')).length;
      const fieldUseCount = state.text.filter((line) => line.includes(lang === 'zh' ? '使用字段 · 尚未发布' : 'FIELDS IN USE · NOT SENT')).length;
      const expectedBuilt = [0, 1, 1, 2, 2][target];
      const expectedFieldUse = [0, 0, 1, 1, 2][target];
      if (builtCount !== expectedBuilt || fieldUseCount !== expectedFieldUse) {
        throw new Error(`phase ${target}: expected ${expectedBuilt} built and ${expectedFieldUse} field-use cards, got ${builtCount} and ${fieldUseCount}`);
      }
    } else {
      const laneRule = laneRequired[target];
      if (laneRule && !state.lanes[laneRule[0]]?.includes(laneRule[1])) {
        throw new Error(`phase ${target}: ${laneRule[0]} lane missing ${laneRule[1]}: ${state.lanes[laneRule[0]]}`);
      }
      if (target === 11 && (!state.acks.talker_ar?.includes('done') || state.acks.code2wav?.includes('done'))) {
        throw new Error(`phase 11: ACK independence failed: ${JSON.stringify(state.acks)}`);
      }
      if (target === 12 && (!state.acks.talker_ar?.includes('done') || !state.acks.code2wav?.includes('done'))) {
        throw new Error(`phase 12: both target ACKs must be done: ${JSON.stringify(state.acks)}`);
      }
    }
    const signature = createHash('sha256').update(JSON.stringify(state.mechanism)).digest('hex');
    const changed = previousSignature === null ? null : signature !== previousSignature;
    if (changed === false) throw new Error(`phase ${target}: mechanism did not change`);
    previousSignature = signature;
    states.push({ phase: target, ...state, mechanism: undefined, signature, changed });
    writeFileSync(join(out, `s${step}-p${target}.png`), await page.screenshot());
  }
  await page.close();
} finally {
  browser.close();
}

const transitions = states.filter((state) => state.changed !== null);
const summary = {
  states: states.length,
  transitions: transitions.length,
  changedTransitions: transitions.filter((state) => state.changed).length,
  minFont: Math.min(...states.map((state) => state.minFont)),
  overlaps: states.reduce((sum, state) => sum + state.overlaps.length, 0),
  overflow: states.reduce((sum, state) => sum + state.overflow.length, 0),
  pageOverflow: states.some((state) => state.pageOverflow),
  maxControlsBottom: Math.max(...states.map((state) => state.controlsBottom || 0)),
  viewportHeight: height,
};
const report = { base, step, lang, entry, width, summary, states };
writeFileSync(join(out, 'report.json'), JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify({ summary, report: join(out, 'report.json') }, null, 2));
if (states.length !== expectedFinal + 1 || transitions.length !== expectedFinal || summary.changedTransitions !== expectedFinal ||
    summary.minFont < 10 || summary.overlaps || summary.overflow || summary.pageOverflow) {
  throw new Error(`audit failed: ${JSON.stringify(summary)}`);
}
