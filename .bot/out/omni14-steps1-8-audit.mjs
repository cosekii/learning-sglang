// Omni-14: semantic mechanism, layout and deep-drawer matrix for Omni 10.
import { mkdirSync, writeFileSync } from 'node:fs';
import { launch, sleep } from '../../scripts/lib/browser.mjs';

const BASE = (process.env.BASE || 'http://localhost:4324/learning-sglang').replace(/\/$/, '');
const OUT = process.env.OUT || new URL('./omni14-steps1-8-audit/', import.meta.url).pathname;
const selected = (process.env.STEPS || '1,2,3,4,5,6,7,8').split(',').map(Number);
const FINALS = [7, 7, 5, 5, 4, 3, 6, 4];
mkdirSync(OUT, { recursive: true });

function stateInBrowser(phone) {
  const root = document.querySelector('[data-animation-step]');
  const svg = document.querySelector('.canvas svg');
  const sr = svg.getBoundingClientRect();
  const visible = (el) => {
    const r = el.getBoundingClientRect();
    if (!r.width || !r.height) return false;
    for (let n = el; n && n !== svg; n = n.parentElement) {
      const cs = getComputedStyle(n);
      if (Number(cs.opacity) <= 0.05 || cs.visibility === 'hidden' || cs.display === 'none') return false;
    }
    return true;
  };
  const texts = [...svg.querySelectorAll('text')].filter((el) => el.textContent.trim() && visible(el));
  const records = texts.map((el) => {
    const r = el.getBoundingClientRect();
    return { text: el.textContent.trim().replace(/\s+/g, ' '), x: Number(el.getAttribute('x') || 0), y: Number(el.getAttribute('y') || 0), x0: r.x, y0: r.y, x1: r.right, y1: r.bottom };
  });
  const overlaps = [];
  for (let i = 0; i < records.length; i++) for (let j = i + 1; j < records.length; j++) {
    const a = records[i], b = records[j];
    if (Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0) > 2 && Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0) > 2) overlaps.push(`${a.text} <> ${b.text}`);
  }
  const nodes = [...svg.querySelectorAll('text,rect,line,path,circle')].filter((el) => visible(el) && !el.closest('defs,marker,g[aria-hidden="true"]'));
  const signature = nodes.map((el) => [el.tagName, el.textContent.trim(), ...['x','y','x1','y1','x2','y2','cx','cy','width','height','fill','stroke','transform'].map((a) => el.getAttribute(a))].join(':')).join('|');
  const sharedKey = records.find((r) => /^\[B=\d+, T=10\]$/.test(r.text) && (phone ? r.y > 500 : r.x > 400))?.text || null;
  const sharedOutputs = records.filter((r) => /^→ [ABC]/.test(r.text) && (phone ? r.y > 500 : r.x > 400)).length;
  const deep = document.querySelector('.deep-body');
  const bodyRight = deep?.getBoundingClientRect().right || 0;
  const deepOffenders = deep ? [...deep.querySelectorAll('*')].filter((el) => {
    const r = el.getBoundingClientRect();
    return r.width > 0 && getComputedStyle(el).visibility !== 'hidden' && r.right > bodyRight + 1;
  }).slice(0, 10).map((el) => ({ tag: el.tagName, text: el.textContent.trim().slice(0, 120), right: Math.round(el.getBoundingClientRect().right), bodyRight: Math.round(bodyRight) })) : [];
  const caption = document.querySelector('.caption');
  const captionLineHeight = caption ? parseFloat(getComputedStyle(caption).lineHeight) : 1;
  return {
    step: root.getAttribute('data-animation-step'), phase: root.getAttribute('data-animation-phase'), final: root.getAttribute('data-animation-final-phase'),
    counter: document.querySelector('.counter')?.textContent.replace(/\s+/g, ' ').trim(),
    text: records.map((r) => r.text), signature, sharedKey, sharedOutputs,
    minFont: Math.round(Math.min(...texts.map((el) => parseFloat(getComputedStyle(el).fontSize) * sr.width / svg.viewBox.baseVal.width)) * 1000) / 1000,
    overlaps, outOfSvg: records.filter((r) => r.x0 < sr.x - 1 || r.x1 > sr.right + 1).map((r) => r.text),
    pageOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    deepExpanded: document.querySelector('button.deep')?.getAttribute('aria-expanded') === 'true',
    deepOverflow: deep ? deep.scrollWidth - deep.clientWidth : 0, deepOffenders,
    focusInside: !!document.querySelector('#deep-panel')?.contains(document.activeElement),
    captionLines: caption ? Math.round(caption.getBoundingClientRect().height / captionLineHeight) : 0,
    loops: !!svg.querySelector('.lp-fill'),
  };
}

const readState = (page, phone) => page.evaluate(`(${stateInBrowser})(${phone})`);
const waitFor = async (page, expression, timeout = 30000) => {
  const start = Date.now();
  while (Date.now() - start < timeout) {
    if (await page.evaluate(expression)) return true;
    await sleep(50);
  }
  return false;
};
const waitIdentity = (page, step) => waitFor(page, `document.querySelector('[data-animation-step]')?.getAttribute('data-animation-step') === '${step - 1}' && document.querySelector('.counter')?.textContent.replace(/\\s+/g, ' ').trim() === '0${step} / 08'`);
const setLang = (page, lang) => page.evaluate(`document.documentElement.dataset.lang = '${lang}'; window.dispatchEvent(new CustomEvent('langchange', { detail: '${lang}' }))`);
async function readWhen(page, step, target, phone) {
  const ok = await waitFor(page, `document.querySelector('[data-animation-step]')?.getAttribute('data-animation-step') === '${step - 1}' && document.querySelector('[data-animation-phase]')?.getAttribute('data-animation-phase') === '${target}'`);
  if (!ok) throw new Error(`step ${step} phase ${target} timeout`);
  await sleep(420);
  const state = await readState(page, phone);
  if (state.step !== String(step - 1) || state.phase !== String(target) || state.counter !== `0${step} / 08`) throw new Error(`step ${step} phase ${target} identity mismatch: ${state.counter} / ${state.phase}`);
  return state;
}

const rows = [];
const failures = [];
function fail(row, message) { failures.push(`${row.id} p${row.phase}: ${message}`); }
function has(state, pattern) { return state.text.some((text) => pattern.test(text)); }
function exact(state, ...values) { return values.some((value) => state.text.includes(value)); }
function count(state, pattern) { return state.text.filter((text) => pattern.test(text)).length; }
function checkState(row, state) {
  const { step, phase, phone } = row;
  if (state.final !== String(FINALS[step - 1])) fail(row, `final marker ${state.final}`);
  if (state.minFont < 10) fail(row, `minFont ${state.minFont}`);
  if (state.overlaps.length) fail(row, state.overlaps.slice(0, 4).join(' | '));
  if (state.outOfSvg.length) fail(row, `SVG overflow ${state.outOfSvg.join(' | ')}`);
  if (state.pageOverflow) fail(row, `pageOverflow ${state.pageOverflow}`);
  if (!phone && state.captionLines > 3) fail(row, `captionLines ${state.captionLines}`);
  const p = phase;
  if (step === 1) {
    if (p === 0 && !exact(state, 'decoded before', '之前解码过')) fail(row, 'old frames do not start decoded-before');
    if (p === 1 && !exact(state, 'decoded again', '再次解码')) fail(row, 'old frames were not decoded again');
    if (p === 2 && !exact(state, 'decoded', '已解码')) fail(row, 'new frames were not decoded');
    if (p === 3 && !exact(state, '35 in', 'vocoder · 35 in', '35 帧入', 'vocoder · 35 帧入')) fail(row, 'vocoder did not read 35');
    if (p >= 4 && (!exact(state, '10 out', 'vocoder · 10 out', '10 帧出', 'vocoder · 10 帧出') || !has(state, /800 ms/))) fail(row, 'vocoder did not emit 10 frames / 800 ms');
  }
  if (step === 2) {
    const expectedB = Math.max(0, Math.min(3, p - 3));
    if (state.sharedKey !== `[B=${expectedB}, T=10]`) fail(row, `shared key ${state.sharedKey}, expected B=${expectedB}`);
    if (state.sharedOutputs !== (p >= 7 ? 3 : 0)) fail(row, `shared outputs ${state.sharedOutputs}`);
  }
  if (step === 3) {
    if (p === 0 && !exact(state, 'empty slot', '空 slot')) fail(row, 'slot not initially empty');
    if (p === 1 && !exact(state, 'first window writes', '首窗口写入')) fail(row, 'first window did not write');
    if (p === 2 && !exact(state, 'saved in the slot', '已存入 slot')) fail(row, 'state not saved');
    if (p >= 3 && !exact(state, 'later window reads', '后续窗口读取')) fail(row, 'later window did not read');
    if (p === 3 && !exact(state, 'vocoder · 10 in', 'vocoder · 10 帧入')) fail(row, 'slot vocoder did not read 10 new frames');
    if (p >= 4 && count(state, /^(?:10 new frames out|10 帧新内容输出)$/) < (phone ? 1 : 2)) fail(row, 'new-frame output missing');
  }
  if (step === 4 && p === FINALS[3] && !has(state, /60\.5%|9\.2%/)) fail(row, 'measurement percentages missing');
  if (step === 5) {
    const waits = p < 2 ? 2 : p === 2 ? 1 : 0;
    if (count(state, /^WAIT$/) !== waits) fail(row, `WAIT count ${count(state, /^WAIT$/)} != ${waits}`);
    if (p === 2 && !exact(state, 'REPLAY')) fail(row, 'matching key did not replay');
    if (p >= 3 && !exact(state, 'EAGER')) fail(row, 'missing key did not run eagerly');
  }
  if (step === 6 && p === FINALS[5] && !has(state, /10\.4%/)) fail(row, 'derived QPS gain missing');
  if (step === 7) {
    if (p === 0 && count(state, /(?:^|· )B=0 · waiting$/) !== 3) fail(row, 'batches not initially empty');
    if (p === 1 && count(state, /(?:^|· )2 joined · B=2$/) !== 3) fail(row, 'batches did not join two items');
    if (p >= 2 && p < 6 && count(state, /(?:^|· )1 call · 2 outputs$/) !== 3) fail(row, 'batch call/output transition missing');
    if (p === 3 && count(state, /(?:^|· )write → saved$/) !== 3) fail(row, 'retained-state write missing');
    if (p >= 4 && p < 6 && count(state, /(?:^|· )read → next$/) !== 3) fail(row, 'retained-state read missing');
    if (p === 5 && (count(state, /(?:^|· )REPLAY$/) !== 2 || count(state, /(?:^|· )EAGER$/) !== 1)) fail(row, 'graph routes missing');
    if (p === 6 && !has(state, /Fish streaming windows|Fish 流式窗口/)) fail(row, 'Fish streaming scope missing');
    if (!state.loops) fail(row, 'mechanism loop badge missing');
  }
  if (step === 8) {
    const ready = p === 0 ? 0 : p === 1 ? 5 : 10;
    if (count(state, /^e\d+ /) !== ready) fail(row, `ready entries ${count(state, /^e\d+ /)} != ${ready}`);
    if (p === 2 && !exact(state, '10 in', 'vocoder · 10 in', '10 条入', 'vocoder · 10 条入')) fail(row, 'vocoder did not consume 10 entries');
    if (p >= 3 && !exact(state, '1 frame out', 'vocoder · 1 frame out', '1 帧出', 'vocoder · 1 帧出')) fail(row, 'vocoder did not emit one frame');
  }
}

const browser = await launch({});
try {
  if (!process.env.DEEP_ONLY) for (const step of selected) {
    const final = FINALS[step - 1];
    for (const combo of [
      { name: 'en-desktop', lang: 'en', phone: false, vp: { width: 1440, height: 900 } },
      { name: 'zh-desktop', lang: 'zh', phone: false, vp: { width: 1440, height: 900 } },
      { name: 'zh-390', lang: 'zh', phone: true, vp: { width: 390, height: 844, mobile: true } },
    ]) {
      for (const entry of ['direct', 'previous']) {
        const page = await browser.tab(combo.vp);
        const id = `s${step}-${combo.name}-${entry}`;
        const result = { id, step, combo: combo.name, entry, phone: combo.phone, states: [], failures: [] };
        rows.push(result);
        try {
          const chapter = `${BASE}/omni/ch/10-vocoder-optimization/`;
          if (entry === 'direct') await page.goto(`${chapter}?step=${step}`);
          else if (step === 1) {
            await page.goto(`${BASE}/omni/ch/09-ar-stage-optimization/?step=7`);
            await sleep(500);
            await page.evaluate(`document.querySelector('a[href*="/omni/ch/10-vocoder-optimization/"]').click()`);
          } else {
            await page.goto(`${chapter}?step=${step - 1}`);
            await sleep(400);
            await page.press('ArrowRight');
          }
          if (!(await waitIdentity(page, step))) throw new Error('identity timeout');
          await setLang(page, combo.lang);
          const phases = entry === 'direct' ? Array.from({ length: final + 1 }, (_, i) => i) : [0, final];
          let previousSignature = null;
          for (const phase of phases) {
            const state = await readWhen(page, step, phase, combo.phone);
            const row = { ...state, id, step, combo: combo.name, entry, phone: combo.phone, phase };
            checkState(row, state);
            if (combo.name === 'zh-390' && step === 3 && phase === 5) {
              // The last desktop-only recap is intentionally absent on phones.
            } else if (previousSignature === state.signature) fail(row, 'static adjacent phase');
            previousSignature = state.signature;
            result.states.push(state);
            if (phase === 0 || phase === final || (entry === 'direct' && phase > 0)) writeFileSync(`${OUT}/${id}-p${phase}.png`, await page.screenshot());
          }
        } catch (error) { fail(result, error.message); }
        result.failures = failures.filter((message) => message.startsWith(`${id} `));
        await page.close();
        console.log(`${id}: ${result.states.length} states, ${result.failures.length} failures`);
      }
    }
  }

  if (!process.env.SKIP_DEEP) for (const step of selected) for (const combo of [
    { name: 'en-deep', lang: 'en', phone: false, vp: { width: 1440, height: 900 } },
    { name: 'zh-deep', lang: 'zh', phone: false, vp: { width: 1440, height: 900 } },
    { name: 'zh-390-deep', lang: 'zh', phone: true, vp: { width: 390, height: 844, mobile: true } },
  ]) {
    const page = await browser.tab(combo.vp);
    const id = `s${step}-${combo.name}`;
    const result = { id, step, combo: combo.name, entry: 'deep', phone: combo.phone, states: [], failures: [] };
    rows.push(result);
    try {
      await page.goto(`${BASE}/omni/ch/10-vocoder-optimization/?step=${step}`);
      if (!(await waitIdentity(page, step))) throw new Error('deep identity timeout');
      await setLang(page, combo.lang);
      await page.evaluate(`localStorage.setItem('deep', '0')`);
      await sleep(500);
      await page.evaluate(`document.querySelector('button.deep')?.click()`);
      if (!(await waitFor(page, `document.querySelector('button.deep')?.getAttribute('aria-expanded') === 'true'`, 5000))) throw new Error('deep click did not expand');
      const state = await readWhen(page, step, FINALS[step - 1], combo.phone);
      result.states.push(state);
      const row = { ...state, id, step, combo: combo.name, entry: 'deep', phone: combo.phone, phase: FINALS[step - 1] };
      checkState(row, state);
      if (!state.deepExpanded) fail(row, 'deep drawer not expanded');
      if (state.deepOverflow > 0) fail(row, `deep overflow ${state.deepOverflow}: ${JSON.stringify(state.deepOffenders)}`);
      if (!state.focusInside) fail(row, 'focus did not enter deep panel');
      for (let i = 0; i < 8; i++) await page.press('Tab');
      if (!(await page.evaluate(`!!document.querySelector('#deep-panel')?.contains(document.activeElement)`))) fail(row, 'Tab escaped deep panel');
      writeFileSync(`${OUT}/${id}.png`, await page.screenshot());
      await page.press('Escape');
      await sleep(250);
      if (!(await page.evaluate(`document.querySelector('button.deep')?.getAttribute('aria-expanded') === 'false' && document.activeElement === document.querySelector('button.deep')`))) fail(row, 'Escape did not close and return focus');
    } catch (error) { fail(result, error.message); }
    result.failures = failures.filter((message) => message.startsWith(`${id} `));
    await page.close();
    console.log(`${id}: ${result.failures.length} failures`);
  }
} finally {
  await browser.close();
}

const summary = {
  entries: rows.length,
  stageStates: rows.reduce((n, r) => n + r.states.filter((s) => s.phase !== undefined).length, 0),
  deepStates: rows.filter((r) => r.entry === 'deep').length,
  failures,
  minFont: Math.min(...rows.flatMap((r) => r.states.map((s) => s.minFont)).filter(Number.isFinite)),
};
writeFileSync(`${OUT}/report.json`, JSON.stringify({ summary, results: rows }, null, 2));
console.log(JSON.stringify(summary, null, 2));
if (failures.length) process.exitCode = 1;
