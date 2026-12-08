// Verify Omni 06 Step 2's row identities, ordered phone rounds, token outputs, dual-budget admission and deep drawer.
// Stage: LANG=en|zh WIDTH=1440|360|390|430 ENTRY=direct|prev BASE=http://localhost:4856/learning-sglang node .bot/out/omni96-step2-audit.mjs
// Deep:  LANG=en|zh WIDTH=1440|360|390|430 MODE=deep BASE=http://localhost:4856/learning-sglang node .bot/out/omni96-step2-audit.mjs
import { createHash } from 'node:crypto';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { launch, sleep } from '../../scripts/lib/browser.mjs';

const base = (process.env.BASE || 'http://localhost:4856/learning-sglang').replace(/\/$/, '');
const mode = process.env.MODE === 'deep' ? 'deep' : 'stage';
const lang = process.env.LANG === 'zh' ? 'zh' : 'en';
const entry = process.env.ENTRY === 'prev' ? 'prev' : 'direct';
const reduce = process.env.REDUCE === '1';
const width = Number(process.env.WIDTH) || 1440;
const height = width <= 900 ? 844 : 900;
const phone = width <= 900;
const out = process.env.OUT || `.bot/out/omni113-step2-${mode}-${lang}-${width}-${entry}${reduce ? '-reduce' : ''}`;
mkdirSync(out, { recursive: true });
const failures = [];
const check = (condition, message) => { if (!condition) failures.push(message); };
const finalChainNeedles = [
  '5 → 6', '7 → 8', '15 > 14',
  '3 → 4', '4 → 5 tokens', '8 → 9 tokens', '9 + 5 = 14 ≤ 14',
  phone ? '8+3 = 11 ≤ 14' : '8 + 3 = 11 ≤ 14', 'C · row 0', 'B · row 1',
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
    await page.goto(`${base}/omni/ch/06-batching-backpressure/?step=1`);
    await sleep(900);
    check((await page.evaluate(`document.querySelector('.counter')?.textContent.trim()`)) === '01 / 08', 'previous step identity');
    if (reduce) await page.evaluate(`window.matchMedia = ((original) => (query) => query.includes('prefers-reduced-motion') ? { matches: true, media: query, addEventListener() {}, removeEventListener() {} } : original(query))(window.matchMedia)`);
    await page.press('ArrowRight');
  } else {
    await page.goto(`${base}/omni/ch/06-batching-backpressure/?step=2`);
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
    check(state.text.includes('prefill') && state.text.includes('14'), 'deep prefill or token budget missing');
    check(state.text.includes('15') && state.text.includes('11'), 'deep admission arithmetic missing');
    check(state.text.includes(lang === 'zh' ? '严格' : 'strict'), 'deep source-comparison boundary missing');
    check(state.minStageFont >= 10, `stage font with drawer open: ${state.minStageFont}`);
    writeFileSync(join(out, `s2-deep-${lang}-${width}.png`), await page.screenshot());
    await page.press('Tab');
    check(await page.evaluate(`document.querySelector('#deep-panel')?.contains(document.activeElement)`), 'Tab escaped drawer');
    await page.press('Escape');
    await sleep(200);
    check(await page.evaluate(`document.querySelector('button.deep')?.getAttribute('aria-expanded') === 'false' && document.activeElement === document.querySelector('button.deep')`), 'Escape did not return focus');
    states.push(state);
    await page.close();
  } else {
    const finalPhase = await page.evaluate(`Number(document.querySelector('.viz')?.getAttribute('data-animation-final-phase'))`);
    check(finalPhase === 3, `expected final phase 3, got ${finalPhase}`);
    let previousSignature = null;
    const targets = reduce ? [3] : [0, 1, 2, 3];
    for (const target of targets) {
      await page.evaluate(`new Promise((resolve, reject) => {
        const root = document.querySelector('.viz');
        const deadline = Date.now() + 20000;
        const poll = () => {
          if (root?.getAttribute('data-animation-step') === '1' && root?.getAttribute('data-animation-phase') === '${target}') { resolve(true); return; }
          if (Date.now() > deadline) { reject(new Error('phase wait timed out: ${target}')); return; }
          setTimeout(poll, 30);
        };
        poll();
      })`);
      await sleep(250);
      const state = await page.evaluate(`(() => { try {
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
        const panelOverflow = [...svg.querySelectorAll('[data-ar-panel]')].flatMap((group) => {
          const panel = group.querySelector('rect').getBoundingClientRect();
          return [...group.querySelectorAll('text')].filter((el) => opacity(el) >= 0.05).filter((el) => {
            const r = el.getBoundingClientRect();
            return r.left < panel.left - 1 || r.right > panel.right + 1 || r.top < panel.top - 1 || r.bottom > panel.bottom + 1;
          }).map((el) => group.getAttribute('data-ar-panel') + ':' + el.textContent.trim());
        });
        const unresolvedColors = [...svg.querySelectorAll('[fill],[stroke]')].flatMap((el) => ['fill', 'stroke'].flatMap((attr) => {
          const value = el.getAttribute(attr) || '';
          const match = value.match(/^var\\((--[^,)]+)/);
          if (!match) return [];
          return getComputedStyle(document.documentElement).getPropertyValue(match[1]).trim() ? [] : [match[1]];
        }));
        const cap = document.querySelector('.caption'), span = cap?.querySelector('span');
        const capLines = span ? Math.round(span.getBoundingClientRect().height / parseFloat(getComputedStyle(cap).lineHeight)) : 0;
        const controls = document.querySelector('.controls')?.getBoundingClientRect();
        return {
          step: Number(root.getAttribute('data-animation-step')) + 1,
          phase: Number(root.getAttribute('data-animation-phase')),
          counter: document.querySelector('.counter')?.textContent.trim(),
          aria: svg.getAttribute('aria-label') || '', caption: cap?.textContent.replace(/\\s+/g, ' ').trim() || '', capLines,
          text: texts.map((el) => el.textContent.trim().replace(/\\s+/g, ' ')),
          legends: [...svg.querySelectorAll('[data-legend]')].filter((el) => opacity(el) >= 0.05).map((el) => el.getAttribute('data-legend')),
          summaries: [...svg.querySelectorAll('[data-ar-summary]')].filter((el) => opacity(el) >= 0.05).map((el) => ({ kind: el.getAttribute('data-ar-summary'), text: el.textContent.trim().replace(/\\s+/g, ' '), y: el.getBoundingClientRect().y })),
          minFont: Math.min(...sizes), overlaps, overflow, panelOverflow, unresolvedColors,
          pageOverflow: document.documentElement.scrollWidth > innerWidth + 1,
          svgHeight: svgRect.height, captionY: cap?.getBoundingClientRect().y,
          controlsBottom: controls?.bottom, documentHeight: document.documentElement.scrollHeight,
          mechanism: { texts: texts.map((el) => [el.textContent.trim(), Math.round(opacity(el) * 100) / 100]), shapes: shapes.map((el) => [el.outerHTML, Math.round(opacity(el) * 100) / 100]) },
        };
      } catch (error) { return { debugError: error.stack || String(error) }; } })()`);
      if (state.debugError) throw new Error(state.debugError);
      check(state.step === 2 && state.phase === target && state.counter === '02 / 08', `identity at phase ${target}: ${state.counter}`);
      check(state.minFont >= 10, `font at phase ${target}: ${state.minFont}`);
      check(state.overlaps.length === 0, `overlaps at phase ${target}: ${JSON.stringify(state.overlaps)}`);
      check(state.overflow.length === 0, `SVG overflow at phase ${target}: ${state.overflow.join(', ')}`);
      check(state.panelOverflow.length === 0, `panel overflow at phase ${target}: ${state.panelOverflow.join(', ')}`);
      check(state.unresolvedColors.length === 0, `color failure at phase ${target}`);
      check(!state.pageOverflow, `page overflow at phase ${target}`);
      check(state.capLines <= (phone ? 5 : 3), `caption lines at phase ${target}: ${state.capLines}`);
      check(state.aria === state.caption, `ARIA does not match caption at phase ${target}`);

      const required = [
        ['A · row 0', '5 tokens', 'B · row 1', '7 tokens', lang === 'zh' ? '3 个 prompt token' : '3 prompt tokens', '= 15 > 14'],
        ['5 → 6 tokens', '7 → 8 tokens', '= 11 ≤ 14', 'B · row 1'],
        ['C · row 0', '3 → 4 tokens', 'B · row 1', '8 tokens', phone ? '8 + 4 = 12 ≤ 14' : '8 + C 4 = 12 ≤ 14'],
        ['C · row 0', '4 → 5 tokens', 'B · row 1', '8 → 9 tokens', '9 + 5 = 14 ≤ 14', '3 → 4', phone ? '8+3 = 11 ≤ 14' : '8 + 3 = 11 ≤ 14'],
      ][target];
      for (const needle of required) check(state.text.some((line) => line.includes(needle)), `phase ${target}: missing ${needle}`);
      check(state.legends.includes('running'), `phase ${target}: running legend missing`);
      check(state.legends.includes('waiting') === (target < 2), `phase ${target}: waiting legend has no matching object rule`);
      check(state.legends.includes('finished') === (target === 1 || (!phone && target >= 1)), `phase ${target}: finished legend has no matching object rule`);
      if (target === 3) check(state.text.some((line) => line.includes(lang === 'zh' ? '实际' : 'real') && line.includes('<')), 'final teaching/real comparison boundary missing');
      if (target < 1) check(!state.text.some((line) => line.includes('5 → 6 tokens')), 'premature round-1 output');
      if (target < 2) check(!state.text.some((line) => line.includes('3 → 4 tokens')), 'premature prefill output');
      if (target < 3) check(!state.text.some((line) => line.includes('4 → 5 tokens') || line.includes('8 → 9 tokens')), 'premature round-2 output');
      if (target === 2) check(state.text.some((line) => line.includes(lang === 'zh' ? 'B 等待' : 'B waits')), 'B did not wait during C prefill');
      if (phone && target === 3) {
        const [roundOne, next] = state.summaries;
        check(state.summaries.length === 2 && roundOne?.kind === 'round-1' && next?.kind === 'next', `final phone summary count/order: ${JSON.stringify(state.summaries)}`);
        check(roundOne && next && roundOne.y < next.y, `final phone summary is not in reading order: ${JSON.stringify(state.summaries)}`);
        for (const needle of lang === 'zh' ? ['第 1 轮 decode', 'A 5 → 6 结束', 'B 7 → 8'] : ['R1 decode', 'A 5 → 6 done', 'B 7 → 8']) {
          check(roundOne?.text.includes(needle), `final round-1 summary missing ${needle}`);
        }
        for (const needle of lang === 'zh' ? ['随后 C 首次 3 → 4', '第 2 轮 decode', 'B 8 → 9', 'C 4 → 5'] : ["then C's first pass 3 → 4", 'R2 decode', 'B 8 → 9', 'C 4 → 5']) {
          check(next?.text.includes(needle), `final follow-up summary missing ${needle}`);
        }
        check(roundOne && !roundOne.text.includes('3 → 4') && !roundOne.text.includes('C '), `C's first pass is still merged into round 1: ${roundOne?.text}`);
      } else {
        check(state.summaries.length === 0, `unexpected phone summary at phase ${target}: ${JSON.stringify(state.summaries)}`);
      }

      const signature = createHash('sha256').update(JSON.stringify(state.mechanism)).digest('hex');
      const changed = previousSignature === null ? null : signature !== previousSignature;
      check(changed !== false, `mechanism did not change at phase ${target}`);
      previousSignature = signature;
      states.push({ ...state, mechanism: undefined, signature, changed });
      writeFileSync(join(out, `s2-${lang}-${width}-${entry}-p${target}.png`), await page.screenshot());
    }
    const final = states.at(-1);
    for (const needle of missingFinalChain(final.text.join('\n'))) check(false, `final chain missing ${needle}`);
    if (phone) check(final.controlsBottom <= 844 && final.captionY < 844, `phone reading context broken: ${JSON.stringify({ controlsBottom: final.controlsBottom, captionY: final.captionY, documentHeight: final.documentHeight })}`);
    const negativeText = await page.evaluate(`(() => {
      const text = [...document.querySelectorAll('.viz svg text')].find((el) => el.textContent.includes('4 → 5 tokens'));
      const original = text.textContent;
      text.textContent = '5 tokens';
      const changed = [...document.querySelectorAll('.viz svg text')].map((el) => el.textContent).join('\\n');
      text.textContent = original;
      return changed;
    })()`);
    negativeControlDetected = missingFinalChain(negativeText).includes('4 → 5 tokens');
    check(negativeControlDetected, 'negative round-2 output control was not detected');
    await page.close();
  }
} finally {
  browser.close();
}

const report = { base, mode, lang, entry, width, reduce, failures, negativeControlDetected, animationCensus: { M: mode === 'stage' ? 1 : 0, S: 0, F: 0, X: 0 }, states };
writeFileSync(join(out, 'report.json'), JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify({ mode, lang, entry, width, states: states.length, failures, negativeControlDetected, report: join(out, 'report.json') }, null, 2));
if (failures.length) throw new Error(`${failures.length} audit failure(s)`);
