// Lane k1: Omni-28 Step 9 mechanism and drawer matrix.
import { mkdirSync, writeFileSync } from 'node:fs';
import { launch, sleep } from '../../scripts/lib/browser.mjs';

const base = process.env.BASE ?? 'http://localhost:4361/learning-sglang/omni/ch/12-full-duplex-strategies/';
const outDir = process.env.OUT ?? new URL('./omni28-step9-audit/', import.meta.url).pathname;
mkdirSync(outDir, { recursive: true });

function stateInBrowser() {
  const root = document.querySelector('[data-animation-step]');
  const svg = document.querySelector('.canvas svg');
  const srect = svg.getBoundingClientRect();
  const shown = (el) => {
    for (let node = el; node && node !== svg; node = node.parentElement) {
      if (Number(getComputedStyle(node).opacity) <= 0.05) return false;
    }
    return true;
  };
  const visible = [...svg.querySelectorAll('text')].filter((el) => {
    const r = el.getBoundingClientRect();
    return el.textContent.trim() && shown(el) && r.width > 0 && r.height > 0;
  });
  const boxes = visible.map((el) => {
    const r = el.getBoundingClientRect();
    return { x0: r.x, y0: r.y, x1: r.right, y1: r.bottom, text: el.textContent.trim().slice(0, 70) };
  });
  const outOfSvg = boxes.filter((b) => b.x0 < srect.x - 1 || b.x1 > srect.right + 1);
  const overlaps = [];
  for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) {
    const a = boxes[i], b = boxes[j];
    if (Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0) > 2 && Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0) > 2) overlaps.push(`${a.text} <> ${b.text}`);
  }
  const text = visible.map((el) => el.textContent.replace(/\s+/g, ' ').trim());
  const value = (name) => svg.querySelector(`[data-realtime="${name}"]`)?.textContent.replace(/\s+/g, ' ').trim() ?? null;
  const shape = [...svg.querySelectorAll('rect,path')].filter(shown).map((el) => `${el.tagName}:${el.getAttribute('fill')}:${el.getAttribute('stroke')}:${el.getAttribute('stroke-dasharray')}`).join('|');
  return {
    step: root.getAttribute('data-animation-step'), phase: root.getAttribute('data-animation-phase'), final: root.getAttribute('data-animation-final-phase'),
    counter: document.querySelector('.counter')?.textContent.replace(/\s+/g, ' ').trim(), minFont: Math.min(...visible.map((el) => parseFloat(getComputedStyle(el).fontSize) * srect.width / svg.viewBox.baseVal.width)),
    outOfSvg, overlaps, pageOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    intent: value('intent'), socket: value('socket-state'), built: value('built'), close: value('close'), list: value('registry-list'), count: value('count'), operation: value('operation'),
    deployment: value('deployment-gloss'), capacity: value('capacity'), text,
    signature: `${text.join('|')}::${shape}`,
  };
}

const state = (page) => page.evaluate(`(${stateInBrowser})()`);
const waitFor = async (page, expression, timeout = 30000) => {
  const start = Date.now();
  while (Date.now() - start < timeout) {
    if (await page.evaluate(expression)) return true;
    await sleep(50);
  }
  return false;
};
const waitIdentity = (page, step) => waitFor(page, `document.querySelector('[data-animation-step]')?.getAttribute('data-animation-step') === '${step - 1}' && document.querySelector('.counter')?.textContent.trim().startsWith('0${step}')`);
const waitPhase = (page, phase) => waitFor(page, `document.querySelector('[data-animation-phase]')?.getAttribute('data-animation-phase') === '${phase}'`);
const setLang = (page, lang) => page.evaluate(`document.documentElement.dataset.lang = '${lang}'; localStorage.setItem('lang', '${lang}'); window.dispatchEvent(new CustomEvent('langchange', { detail: '${lang}' }))`);

const browser = await launch({});
const results = [], failures = [];
const fail = (entry, message) => { entry.failures.push(message); failures.push(`${entry.id}: ${message}`); console.error(`${entry.id}: ${message}`); };
const checkState = (entry, s, requested) => {
  if (s.step !== '8' || s.final !== '6' || !s.counter?.startsWith('09')) fail(entry, `wrong identity ${s.step}/${s.final}/${s.counter}`);
  if (s.phase !== String(requested)) fail(entry, `sampled phase ${s.phase} != ${requested}`);
  if (s.minFont < 10) fail(entry, `font ${s.minFont}`);
  if (s.outOfSvg.length) fail(entry, `SVG overflow ${s.outOfSvg.map((b) => b.text).join('|')}`);
  if (s.overlaps.length) fail(entry, `text overlap ${s.overlaps.slice(0, 4).join('|')}`);
  if (s.pageOverflow > 0) fail(entry, `page overflow ${s.pageOverflow}`);
  const p = Number(s.phase);
  if (s.intent !== (p >= 1 ? 'intent=conversation' : 'intent = …')) fail(entry, `intent ${s.intent}`);
  const expectedList = p >= 3 && p < 6 ? '[sess_A]' : '[]';
  const registry = `${s.list} ${s.count}`;
  if (!registry.includes(`active_sessions() = ${expectedList}`)) fail(entry, `registry ${registry}`);
  if (!registry.includes(`count = ${p >= 3 && p < 6 ? 1 : 0}`)) fail(entry, `count ${registry}`);
  if (!s.deployment?.startsWith('deployment =')) fail(entry, `deployment gloss ${s.deployment}`);
  if (p <= 3 && !/intent = requested job|intent = 请求的任务/.test(s.socket)) fail(entry, `intent gloss ${s.socket}`);
  if (p === 2 && !s.operation?.includes('SharedRealtimeSession(websocket, runtime)')) fail(entry, `constructor ${s.operation}`);
  if (p === 2 && !/inside open · before store|open 内 · 存入前/.test(s.built)) fail(entry, `pre-store label ${s.built}`);
  if (!/503 refused before open|503 在 open 前拒绝/.test(s.capacity)) fail(entry, `plain refusal ${s.capacity}`);
  if (s.text.includes('One socket, one session, then gone')) fail(entry, 'punchline title remains');
  if (p >= 5 && !/run\(\) returned|run\(\) 已返回/.test(s.socket)) fail(entry, `close socket ${s.socket}`);
  if (p === 5 && !/finally: close/.test(s.close ?? s.built ?? '')) fail(entry, 'close not shown');
};

try {
  if (!process.env.DEEP_ONLY) for (const combo of [
    { name: 'en-desktop', lang: 'en', vp: {} },
    { name: 'zh-desktop', lang: 'zh', vp: {} },
    { name: 'zh-390', lang: 'zh', vp: { width: 390, height: 844, mobile: true } },
  ]) for (const entry of ['direct', 'previous']) {
    const page = await browser.tab(combo.vp);
    const result = { id: `s9-${combo.name}-${entry}`, states: [], failures: [] };
    results.push(result);
    try {
      await page.goto(`${base}?step=${entry === 'direct' ? 9 : 8}`);
      if (!(await waitIdentity(page, entry === 'direct' ? 9 : 8))) throw new Error('initial identity timeout');
      await setLang(page, combo.lang);
      if (!(await waitIdentity(page, entry === 'direct' ? 9 : 8))) throw new Error('language identity timeout');
      if (entry === 'previous') {
        await page.press('ArrowRight');
        if (!(await waitIdentity(page, 9))) throw new Error('previous-entry identity timeout');
      }
      const phases = entry === 'direct' ? [0, 1, 2, 3, 4, 5, 6] : [0, 6];
      for (const phase of phases) {
        if (!(await waitPhase(page, phase))) { fail(result, `phase ${phase} timeout`); continue; }
        await sleep(1000);
        const s = await state(page);
        result.states.push(s);
        checkState(result, s, phase);
      }
      const signatures = new Set(result.states.map((s) => s.signature));
      if (signatures.size !== result.states.length) fail(result, `only ${signatures.size}/${result.states.length} distinct states`);
      writeFileSync(`${outDir}/${result.id}-final.png`, await page.screenshot());
    } catch (error) { fail(result, error.message); }
    await page.close();
    console.log(`${result.id}: ${result.states.length} states, ${result.failures.length} failures`);
  }

  for (const lang of (process.env.LANGS?.split(',') ?? ['en', 'zh'])) for (const width of (process.env.WIDTHS?.split(',').map(Number) ?? [1440, 360, 390, 430])) {
    const page = await browser.tab({ width, height: width === 1440 ? 900 : 844, mobile: width !== 1440 });
    const result = { id: `deep-${lang}-${width}`, states: [], failures: [] };
    results.push(result);
    try {
      await page.goto(`${base}?step=9`);
      if (!(await waitIdentity(page, 9))) throw new Error('deep identity timeout');
      await setLang(page, lang);
      if (!(await waitIdentity(page, 9) && await waitPhase(page, 6))) throw new Error('deep final-phase timeout');
      await sleep(1000);
      await page.evaluate(`document.querySelector('button.deep')?.click()`);
      await sleep(500);
      const deep = await page.evaluate(`(() => {
        const body = document.querySelector('.deep-body'), button = document.querySelector('button.deep');
        const bodyRight = body ? body.getBoundingClientRect().right - (parseFloat(getComputedStyle(body).paddingRight) || 0) : 0;
        const offenders = body ? [...body.querySelectorAll('*')].filter((el) => {
          const r = el.getBoundingClientRect();
          return r.width > 0 && r.right > bodyRight + 1;
        }).map((el) => ({ tag: el.tagName, text: el.textContent.trim().slice(0, 100), right: Math.round(el.getBoundingClientRect().right), bodyRight: Math.round(bodyRight) })).slice(0, 8) : [];
        return { expanded: button?.getAttribute('aria-expanded'), bodyOverflow: body ? body.scrollWidth - body.clientWidth : null,
          pageOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
          focusInside: !!document.querySelector('#deep-panel')?.contains(document.activeElement), offenders,
          rawMath: body?.innerText.includes('$$') || false, katexErrors: document.querySelectorAll('.katex-error').length,
          text: body?.innerText.slice(0, 240) };
      })()`);
      result.states.push(deep);
      if (deep.expanded !== 'true' || deep.bodyOverflow > 0 || deep.pageOverflow > 0 || !deep.focusInside || deep.rawMath || deep.katexErrors || deep.offenders.length) fail(result, `deep ${JSON.stringify(deep)}`);
      for (let i = 0; i < 6; i++) await page.press('Tab');
      if (!(await page.evaluate(`document.querySelector('#deep-panel')?.contains(document.activeElement)`))) fail(result, 'Tab escaped drawer');
      await page.press('Escape');
      await sleep(250);
      if (!(await page.evaluate(`document.querySelector('button.deep')?.getAttribute('aria-expanded') === 'false' && document.activeElement === document.querySelector('button.deep')`))) fail(result, 'Escape did not close and return focus');
      if ((lang === 'en' && width === 1440) || (lang === 'zh' && width === 390)) writeFileSync(`${outDir}/${result.id}.png`, await page.screenshot());
    } catch (error) { fail(result, error.message); }
    await page.close();
    console.log(`${result.id}: ${result.failures.length} failures`);
  }
} finally {
  writeFileSync(`${outDir}/report.json`, JSON.stringify({ results, failures }, null, 2));
  browser.close();
}
console.log(`${results.length} entries, ${failures.length} failures`);
if (failures.length) process.exitCode = 1;
