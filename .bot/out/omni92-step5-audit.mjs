// Verify Omni 06 Step 5's three streaming rounds and deep drawer.
// Stage: LANG=en|zh WIDTH=1440|390 ENTRY=direct|prev BASE=http://localhost:4845/learning-sglang node .bot/out/omni92-step5-audit.mjs
// Deep:  LANG=en|zh WIDTH=1440|360|390|430 MODE=deep BASE=http://localhost:4845/learning-sglang node .bot/out/omni92-step5-audit.mjs
import { createHash } from 'node:crypto';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { launch, sleep } from '../../scripts/lib/browser.mjs';

const base = (process.env.BASE || 'http://localhost:4845/learning-sglang').replace(/\/$/, '');
const mode = process.env.MODE === 'deep' ? 'deep' : 'stage';
const lang = process.env.LANG === 'zh' ? 'zh' : 'en';
const entry = process.env.ENTRY === 'prev' ? 'prev' : 'direct';
const width = Number(process.env.WIDTH) || 1440;
const height = width <= 900 ? 844 : 900;
const phone = width <= 900;
const out = process.env.OUT || `.bot/out/omni92-step5-${mode}-${lang}-${width}-${entry}`;
mkdirSync(out, { recursive: true });
const failures = [];
const check = (condition, message) => { if (!condition) failures.push(message); };
const finalChainNeedles = [
  'R1 · +A[1] +B[10]', lang === 'zh' ? '不运行 run_step · 无输出' : 'no run_step · no output',
  'R2 · +A[2] +B[20]', 'run_step([A, B]) → A[1, 2] · B[10, 20]',
  'R3 · +A[3, 4] +B[30]', `run_step([A]) → A[3, 4] · ${lang === 'zh' ? 'B 留 1/2' : 'B keeps 1/2'}`,
];
const missingFinalChain = (text) => finalChainNeedles.filter((needle) => !text.includes(needle));
const browser = await launch({ width, height });
const states = [];
let negativeControlDetected = false;

try {
  const page = await browser.tab({ width, height, mobile: phone });
  await page.goto(`${base}/omni/ch/06-batching-backpressure/?step=1`);
  await page.evaluate(`localStorage.setItem('lang', '${lang}'); localStorage.setItem('deep', '0')`);
  if (mode === 'stage' && entry === 'prev') {
    await page.goto(`${base}/omni/ch/06-batching-backpressure/?step=4`);
    await sleep(900);
    check((await page.evaluate(`document.querySelector('.counter')?.textContent.trim()`)) === '04 / 08', 'previous step identity');
    await page.press('ArrowRight');
  } else {
    await page.goto(`${base}/omni/ch/06-batching-backpressure/?step=5`);
  }
  await sleep(900);

  if (mode === 'deep') {
    await page.evaluate(`document.querySelector('button.deep')?.click()`);
    await sleep(400);
    const state = await page.evaluate(`(() => {
      const body = document.querySelector('.deep-body');
      const panel = document.querySelector('#deep-panel');
      const button = document.querySelector('button.deep');
      const bounds = body?.getBoundingClientRect();
      const offenders = [...(body?.querySelectorAll('.katex-display, table, code') || [])].filter((el) => {
        const r = el.getBoundingClientRect();
        return bounds && (r.left < bounds.left - 1 || r.right > bounds.right + 1);
      }).map((el) => el.tagName + ':' + el.textContent.slice(0, 80));
      const svg = document.querySelector('.viz svg');
      const sizes = [...svg.querySelectorAll('text')].filter((el) => {
        for (let node = el, opacity = 1; node && node !== svg; node = node.parentElement) {
          const style = getComputedStyle(node);
          if (style.display === 'none' || style.visibility === 'hidden') return false;
          opacity *= Number(style.opacity);
          if (opacity < 0.05) return false;
        }
        return true;
      }).map((el) => {
        const ctm = el.getScreenCTM();
        return ctm ? parseFloat(getComputedStyle(el).fontSize) * Math.hypot(ctm.b, ctm.d) : 0;
      });
      return {
        expanded: button?.getAttribute('aria-expanded'), open: panel?.open,
        focusInside: panel?.contains(document.activeElement),
        bodyOverflow: body ? body.scrollWidth - body.clientWidth : null,
        pageOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        offenders, katexErrors: body?.querySelectorAll('.katex-error').length,
        text: body?.textContent.replace(/\\s+/g, ' ').trim(), minStageFont: Math.min(...sizes),
      };
    })()`);
    check(state.expanded === 'true' && state.open, `drawer not open: ${JSON.stringify(state)}`);
    check(state.focusInside, 'focus did not enter drawer');
    check(state.bodyOverflow <= 1 && state.pageOverflow <= 1, `drawer overflow: ${JSON.stringify(state)}`);
    check(state.offenders.length === 0, `drawer offenders: ${state.offenders.join(', ')}`);
    check(state.katexErrors === 0, `KaTeX errors: ${state.katexErrors}`);
    check(state.text.includes('run_step') && state.text.includes('pump_streams'), 'deep mechanism missing');
    check(state.text.includes(lang === 'zh' ? '第 3 轮' : 'Round 3'), 'deep round 3 missing');
    check(state.text.includes('2+2+2=6'), 'deep output arithmetic missing');
    check(state.minStageFont >= 10, `stage font with drawer open: ${state.minStageFont}`);
    writeFileSync(join(out, `s5-deep-${lang}-${width}.png`), await page.screenshot());
    await page.press('Tab');
    check(await page.evaluate(`document.querySelector('#deep-panel')?.contains(document.activeElement)`), 'Tab escaped drawer');
    await page.press('Escape');
    await sleep(200);
    check(await page.evaluate(`document.querySelector('button.deep')?.getAttribute('aria-expanded') === 'false' && document.activeElement === document.querySelector('button.deep')`), 'Escape did not return focus');
    states.push(state);
    await page.close();
  } else {
    const finalPhase = await page.evaluate(`Number(document.querySelector('.viz')?.getAttribute('data-animation-final-phase'))`);
    check(finalPhase === 10, `expected final phase 10, got ${finalPhase}`);
    let previousSignature = null;
    for (let target = 0; target <= 10; target++) {
      await page.evaluate(`new Promise((resolve, reject) => {
        const root = document.querySelector('.viz');
        const deadline = Date.now() + 20000;
        const poll = () => {
          if (root?.getAttribute('data-animation-step') === '4' && root?.getAttribute('data-animation-phase') === '${target}') { resolve(true); return; }
          if (Date.now() > deadline) { reject(new Error('phase wait timed out: ${target}')); return; }
          setTimeout(poll, 30);
        };
        poll();
      })`);
      await sleep(250);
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
        const sizes = texts.map((el) => {
          const ctm = el.getScreenCTM();
          return ctm ? parseFloat(getComputedStyle(el).fontSize) * Math.hypot(ctm.b, ctm.d) : 0;
        });
        const boxes = texts.map((el) => ({ el, rect: el.getBoundingClientRect() }));
        const overlaps = [];
        for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) {
          const a = boxes[i].rect, b = boxes[j].rect;
          if (Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1) overlaps.push([boxes[i].el.textContent, boxes[j].el.textContent]);
        }
        const svgRect = svg.getBoundingClientRect();
        const overflow = boxes.filter(({ rect }) => rect.left < svgRect.left - 1 || rect.right > svgRect.right + 1).map(({ el }) => el.textContent.trim());
        const panelOverflow = [...svg.querySelectorAll('[data-stream-round]')].flatMap((group) => {
          const panel = group.querySelector('rect').getBoundingClientRect();
          return [...group.querySelectorAll('text')].filter((el) => {
            const r = el.getBoundingClientRect();
            return r.left < panel.left - 1 || r.right > panel.right + 1 || r.top < panel.top - 1 || r.bottom > panel.bottom + 1;
          }).map((el) => group.getAttribute('data-stream-round') + ':' + el.textContent.trim());
        });
        const unresolvedColors = [...svg.querySelectorAll('[fill],[stroke]')].flatMap((el) => ['fill', 'stroke'].flatMap((attr) => {
          const value = el.getAttribute(attr) || '';
          const match = value.match(/^var\\((--[^,)]+)/);
          if (!match) return [];
          return getComputedStyle(document.documentElement).getPropertyValue(match[1]).trim() ? [] : [match[1]];
        }));
        const idleBlack = [...svg.querySelectorAll('[data-stream-round]')].some((group) => {
          const rect = group.querySelector('rect');
          return group.querySelector('text').textContent.includes('waiting') && getComputedStyle(rect).stroke === 'rgb(0, 0, 0)';
        });
        const cap = document.querySelector('.caption'), span = cap?.querySelector('span');
        const capLines = span ? Math.round(span.getBoundingClientRect().height / parseFloat(getComputedStyle(cap).lineHeight)) : 0;
        const controls = document.querySelector('.controls')?.getBoundingClientRect();
        return {
          step: Number(root.getAttribute('data-animation-step')) + 1,
          phase: Number(root.getAttribute('data-animation-phase')),
          counter: document.querySelector('.counter')?.textContent.trim(),
          aria: svg.getAttribute('aria-label') || '', caption: cap?.textContent.replace(/\\s+/g, ' ').trim() || '', capLines,
          text: texts.map((el) => el.textContent.trim().replace(/\\s+/g, ' ')),
          rounds: Object.fromEntries([...svg.querySelectorAll('[data-stream-round]')].map((group) => [group.getAttribute('data-stream-round'), [...group.querySelectorAll('text')].map((el) => el.textContent.trim().replace(/\\s+/g, ' '))])),
          minFont: Math.min(...sizes), overlaps, overflow, panelOverflow, unresolvedColors, idleBlack,
          pageOverflow: document.documentElement.scrollWidth > innerWidth + 1,
          svgHeight: svgRect.height, captionY: cap?.getBoundingClientRect().y,
          controlsBottom: controls?.bottom, documentHeight: document.documentElement.scrollHeight,
          mechanism: { texts: texts.map((el) => [el.textContent.trim(), Math.round(opacity(el) * 100) / 100]), shapes: shapes.map((el) => [el.outerHTML, Math.round(opacity(el) * 100) / 100]) },
        };
      })()`);
      check(state.step === 5 && state.phase === target && state.counter === '05 / 08', `identity at phase ${target}: ${state.counter}`);
      check(state.minFont >= 10, `font at phase ${target}: ${state.minFont}`);
      check(state.overlaps.length === 0, `overlaps at phase ${target}: ${JSON.stringify(state.overlaps)}`);
      check(state.overflow.length === 0, `SVG overflow at phase ${target}: ${state.overflow.join(', ')}`);
      check(state.panelOverflow.length === 0, `panel overflow at phase ${target}: ${state.panelOverflow.join(', ')}`);
      check(state.unresolvedColors.length === 0 && !state.idleBlack, `color failure at phase ${target}`);
      check(!state.pageOverflow, `page overflow at phase ${target}`);
      check(state.capLines <= (phone ? 5 : 3), `caption lines at phase ${target}: ${state.capLines}`);
      check(state.aria === state.caption, `ARIA does not match caption at phase ${target}`);

      const required = [
        [phone ? (lang === 'zh' ? 'MiniCPM-o：完整请求' : 'MiniCPM-o: whole requests') : lang === 'zh' ? 'collect_batch · 等待' : 'collect_batch · waiting'],
        [phone ? (lang === 'zh' ? 'MiniCPM-o：收集 A + B' : 'MiniCPM-o: collect A + B') : 'collect_batch([A, B])'],
        [phone ? (lang === 'zh' ? '2 条完整请求 → 1 次批量调用' : '2 whole requests → 1 batch call') : lang === 'zh' ? '一次调用 → A.result + B.result' : 'one call → A.result + B.result'],
        ['R1 · +A[1] +B[10]', 'fresh A 1/2 · B 1/2'],
        ['→ select []', lang === 'zh' ? '不运行 run_step · 无输出' : 'no run_step · no output'],
        ['R2 · +A[2] +B[20]', 'fresh A 2/2 · B 2/2'],
        ['→ select [A, B]', `run_step([A, B]) · ${lang === 'zh' ? '待执行' : 'next'}`],
        ['run_step([A, B]) → A[1, 2] · B[10, 20]'],
        ['R3 · +A[3, 4] +B[30]', 'fresh A 2/2 · B 1/2'],
        ['→ select [A]', `run_step([A]) · ${lang === 'zh' ? '待执行' : 'next'}`],
        [`run_step([A]) → A[3, 4] · ${lang === 'zh' ? 'B 留 1/2' : 'B keeps 1/2'}`],
      ][target];
      for (const needle of required) check(state.text.some((line) => line.includes(needle)), `phase ${target}: missing ${needle}`);
      if (target < 4) check(!state.text.some((line) => line.includes(lang === 'zh' ? '不运行 run_step · 无输出' : 'no run_step · no output')), `phase ${target}: premature empty selection`);
      if (target < 7) check(!state.text.some((line) => line.includes('run_step([A, B]) →')), `phase ${target}: premature shared output`);
      if (target < 10) check(!state.text.some((line) => line.includes(lang === 'zh' ? 'B 留 1/2' : 'B keeps 1/2')), `phase ${target}: premature singleton output`);

      const signature = createHash('sha256').update(JSON.stringify(state.mechanism)).digest('hex');
      const changed = previousSignature === null ? null : signature !== previousSignature;
      check(changed !== false, `mechanism did not change at phase ${target}`);
      previousSignature = signature;
      states.push({ ...state, mechanism: undefined, signature, changed });
      writeFileSync(join(out, `s5-${lang}-${width}-${entry}-p${target}.png`), await page.screenshot());
    }
    const final = states.at(-1);
    for (const needle of missingFinalChain(final.text.join('\n'))) check(false, `final chain missing ${needle}`);
    if (phone) check(final.controlsBottom <= 844, `controls below first screen: ${JSON.stringify({ controlsBottom: final.controlsBottom, captionY: final.captionY, documentHeight: final.documentHeight })}`);
    const negativeText = await page.evaluate(`(() => {
      const group = document.querySelector('[data-stream-round="3"]');
      const text = group.querySelectorAll('text')[2];
      const original = text.textContent;
      text.textContent = 'run_step([A, B])';
      const changed = [...document.querySelectorAll('.viz svg text')].map((el) => el.textContent).join('\\n');
      text.textContent = original;
      return changed;
    })()`);
    negativeControlDetected = missingFinalChain(negativeText).includes(finalChainNeedles.at(-1));
    check(negativeControlDetected, 'negative singleton-output control was not detected by the final-chain assertion');
    await page.close();
  }
} finally {
  browser.close();
}

const report = { base, mode, lang, entry, width, failures, negativeControlDetected, states };
writeFileSync(join(out, 'report.json'), JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify({ mode, lang, entry, width, states: states.length, failures, negativeControlDetected, report: join(out, 'report.json') }, null, 2));
if (failures.length) throw new Error(`${failures.length} audit failure(s)`);
