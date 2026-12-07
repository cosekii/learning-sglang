import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { launch, sleep } from '../../scripts/lib/browser.mjs';

const BASE = (process.env.BASE || 'http://localhost:4784/learning-sglang').replace(/\/$/, '');
const OUT = process.env.OUT || new URL('./omni73-column-local-audit/', import.meta.url).pathname;
const PAGE = `${BASE}/omni/ch/02-spg-topology/`;
const outputs = [17, 23];
const full = `[${outputs.join(', ')}]`;
const failures = [];
const states = [];
let assertionCount = 0;

mkdirSync(OUT, { recursive: true });
const check = (value, message, detail) => {
  assertionCount++;
  if (!value) failures.push({ message, detail });
};
const holder = (rank, phase, gather) => {
  if (phase < rank + 1) return '[]';
  if (gather && phase >= (rank === 0 ? 4 : 3)) return full;
  return `[${outputs[rank]}]`;
};
const signature = (state) => JSON.stringify({ local: state.local, result: state.result });

async function waitFor(tab, step, phase) {
  for (let i = 0; i < 240; i++) {
    const current = await tab.evaluate(`(() => {
      const viz = document.querySelector('.viz');
      return viz ? { step: Number(viz.dataset.animationStep), phase: Number(viz.dataset.animationPhase), counter: document.querySelector('.counter')?.textContent?.trim() } : null;
    })()`);
    const counter = `${String(step + 1).padStart(2, '0')} / 07`;
    if (current?.step === step && current.phase === phase && current.counter === counter) return;
    await sleep(50);
  }
  throw new Error(`timed out waiting for step ${step}, phase ${phase}`);
}

async function readStage(tab) {
  return tab.evaluate(`(() => {
    const viz = document.querySelector('.viz');
    const svg = viz.querySelector('svg');
    const shown = (el) => {
      let node = el;
      let opacity = 1;
      while (node) {
        const style = getComputedStyle(node);
        if (style.display === 'none' || style.visibility === 'hidden') return false;
        opacity *= Number(style.opacity);
        if (node.tagName.toLowerCase() === 'svg') break;
        node = node.parentElement;
      }
      return opacity >= 0.05;
    };
    const local = [...viz.querySelectorAll('[data-column-comparison="local"]')].map((el) => ({
      setting: el.dataset.setting,
      rank: Number(el.dataset.rank),
      state: el.dataset.state,
      output: Number(el.dataset.output),
    })).sort((a, b) => a.setting.localeCompare(b.setting) || a.rank - b.rank);
    const result = [...viz.querySelectorAll('[data-column-comparison="result"]')].map((el) => ({
      setting: el.dataset.setting,
      holder0: el.dataset.holder0,
      holder1: el.dataset.holder1,
      state: el.dataset.state,
    })).sort((a, b) => a.setting.localeCompare(b.setting));
    const texts = [...svg.querySelectorAll('text')].filter(shown).map((el) => {
      const box = el.getBoundingClientRect();
      const ctm = el.getScreenCTM();
      const scale = ctm ? Math.hypot(ctm.b, ctm.d) : 1;
      return { text: el.textContent, left: box.left, right: box.right, top: box.top, bottom: box.bottom, font: Number(getComputedStyle(el).fontSize.replace('px', '')) * scale };
    });
    const root = svg.getBoundingClientRect();
    const overflow = texts.filter((box) => box.left < root.left - 1 || box.right > root.right + 1).map((box) => box.text);
    const collisions = [];
    for (let i = 0; i < texts.length; i++) for (let j = i + 1; j < texts.length; j++) {
      const a = texts[i], b = texts[j];
      const x = Math.min(a.right, b.right) - Math.max(a.left, b.left);
      const y = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
      if (x > 1 && y > 1) collisions.push([a.text, b.text, x, y]);
    }
    const caption = document.querySelector('.caption');
    return {
      phase: Number(viz.dataset.animationPhase),
      counter: document.querySelector('.counter')?.textContent?.trim(),
      aria: svg.getAttribute('aria-label'),
      local,
      result,
      overflow,
      collisions,
      minFont: Math.min(...texts.map((box) => box.font)),
      pageOverflow: document.documentElement.scrollWidth - window.innerWidth,
      captionOverflow: caption ? caption.scrollHeight - caption.clientHeight : null,
      unresolvedColours: [...svg.querySelectorAll('[fill], [stroke]')].filter(shown).flatMap((el) => {
        const style = getComputedStyle(el);
        const values = [];
        if (el.getAttribute('fill')?.includes('var(') && (!style.fill || style.fill === 'rgb(0, 0, 0)')) values.push('fill');
        if (el.getAttribute('stroke')?.includes('var(') && (!style.stroke || style.stroke === 'rgb(0, 0, 0)')) values.push('stroke');
        return values.length ? [{ tag: el.tagName, values }] : [];
      }),
    };
  })()`);
}

function verifyStage(state, combo, phase) {
  const id = `${combo.lang}-${combo.width}-${combo.entry}-p${phase}`;
  check(state.counter === '06 / 07', 'wrong step counter', { id, counter: state.counter });
  check(state.phase === phase, 'wrong animation phase', { id, phase: state.phase });
  check(state.aria?.includes('gather_output = true') && state.aria?.includes('false'), 'ARIA does not describe this step', { id, aria: state.aria });
  for (const setting of ['true', 'false']) for (let rank = 0; rank < 2; rank++) {
    const local = state.local.find((item) => item.setting === setting && item.rank === rank);
    const expected = phase >= rank + 1 ? 'computed' : 'waiting';
    check(local?.state === expected && local.output === outputs[rank], 'wrong local computation state', { id, setting, rank, local });
    const result = state.result.find((item) => item.setting === setting);
    check(result?.[`holder${rank}`] === holder(rank, phase, setting === 'true'), 'wrong returned holder list', { id, setting, rank, result });
  }
  check(state.overflow.length === 0, 'SVG text outside the stage', { id, overflow: state.overflow });
  check(state.collisions.length === 0, 'SVG text collision', { id, collisions: state.collisions });
  check(state.pageOverflow <= 1, 'page horizontal overflow', { id, overflow: state.pageOverflow });
  check(state.captionOverflow <= 1, 'caption clipped', { id, overflow: state.captionOverflow });
  check(state.unresolvedColours.length === 0, 'unresolved or black variable colour', { id, colours: state.unresolvedColours });
  if (combo.width === 1440) check(state.minFont >= 10, 'desktop SVG text below 10 CSS px', { id, minFont: state.minFont });
  return signature(state);
}

const browser = await launch({ port: 0 });
try {
  for (const lang of ['en', 'zh']) for (const width of [1440, 390]) for (const entry of ['direct', 'previous']) {
    const combo = { lang, width, entry };
    const tab = await browser.tab({ width, height: width === 1440 ? 900 : 844, mobile: width !== 1440 });
    try {
      const target = entry === 'direct' ? 6 : 5;
      await tab.goto(`${PAGE}?step=${target}&lang=${lang}`);
      if (entry === 'previous') {
        await waitFor(tab, 4, 0);
        await tab.press('ArrowRight');
      }
      const signatures = [];
      for (let phase = 0; phase < 5; phase++) {
        await waitFor(tab, 5, phase);
        await sleep(340);
        const state = await readStage(tab);
        signatures.push(verifyStage(state, combo, phase));
        states.push({ ...combo, phase, local: state.local, result: state.result, minFont: state.minFont, overflow: state.overflow, collisions: state.collisions });
        if ([0, 2, 4].includes(phase)) {
          writeFileSync(join(OUT, `s6-${lang}-${width}-${entry}-p${phase}.png`), await tab.screenshot());
        }
      }
      check(new Set(signatures).size === 5, 'mechanism did not change at every phase', { ...combo, signatures });
    } catch (error) {
      failures.push({ message: 'stage harness error', detail: { ...combo, error: String(error) } });
    } finally {
      await tab.close();
    }
  }

  for (const lang of ['en', 'zh']) for (const width of [1440, 360, 390, 430]) {
    const tab = await browser.tab({ width, height: width === 1440 ? 900 : 844, mobile: width !== 1440 });
    try {
      await tab.goto(`${PAGE}?step=6&lang=${lang}`);
      await waitFor(tab, 5, 4);
      await tab.evaluate(`document.querySelector('button.deep').click()`);
      await sleep(400);
      const open = await tab.evaluate(`(() => {
        const panel = document.querySelector('.deep-panel');
        const body = document.querySelector('.deep-body');
        const bodyRect = body.getBoundingClientRect();
        const formulaOverflow = [...body.querySelectorAll('.katex-display, table')].filter((el) => {
          const rect = el.getBoundingClientRect();
          return rect.left < bodyRect.left - 1 || rect.right > bodyRect.right + 1;
        }).map((el) => el.tagName);
        return {
          expanded: document.querySelector('button.deep').getAttribute('aria-expanded'),
          open: panel.open,
          focusInside: panel.contains(document.activeElement),
          bodyOverflow: body.scrollWidth - body.clientWidth,
          pageOverflow: document.documentElement.scrollWidth - window.innerWidth,
          formulaOverflow,
          hasContract: body.textContent.includes('output_parallel') && body.textContent.includes('[17, 23]'),
          rawMath: body.querySelectorAll('.katex-error').length,
          title: document.querySelector('#deep-title')?.textContent,
        };
      })()`);
      const id = `${lang}-${width}-deep`;
      check(open.expanded === 'true' && open.open, 'deep drawer did not open', { id, open });
      check(open.focusInside, 'deep drawer did not receive focus', { id, open });
      check(open.bodyOverflow <= 1 && open.pageOverflow <= 1, 'deep or page horizontal overflow', { id, open });
      check(open.formulaOverflow.length === 0, 'formula or table outside deep body', { id, open });
      check(open.hasContract && open.title?.includes('6'), 'wrong deep content', { id, open });
      check(open.rawMath === 0, 'KaTeX parse error', { id, open });
      if ((lang === 'en' && width === 1440) || (lang === 'zh' && width === 390)) {
        writeFileSync(join(OUT, `s6-${lang}-${width}-deep.png`), await tab.screenshot());
      }
      for (let i = 0; i < 6; i++) await tab.press('Tab');
      check(await tab.evaluate(`document.querySelector('.deep-panel').contains(document.activeElement)`), 'focus escaped deep drawer', { id });
      await tab.press('Escape');
      let focusRestored = false;
      for (let i = 0; i < 20 && !focusRestored; i++) {
        await sleep(50);
        focusRestored = await tab.evaluate(`!document.querySelector('.deep-panel').open && document.activeElement === document.querySelector('button.deep')`);
      }
      check(focusRestored, 'deep close did not restore focus', { id });
      states.push({ lang, width, entry: 'deep', phase: 4, open });
    } catch (error) {
      failures.push({ message: 'deep harness error', detail: { lang, width, error: String(error) } });
    } finally {
      await tab.close();
    }
  }
} finally {
  browser.close();
}

const report = {
  base: BASE,
  stageEntries: 8,
  stageStates: states.filter((state) => state.entry !== 'deep').length,
  deepStates: states.filter((state) => state.entry === 'deep').length,
  mechanismTransitionsPerEntry: 4,
  animationCensus: { M: 1, S: 0, F: 0, X: 0 },
  assertions: assertionCount,
  failures,
  states,
};
writeFileSync(join(OUT, 'report.json'), JSON.stringify(report, null, 2));
console.log(JSON.stringify({ stageStates: report.stageStates, deepStates: report.deepStates, assertions: assertionCount, failures }, null, 2));
if (failures.length) process.exitCode = 1;
