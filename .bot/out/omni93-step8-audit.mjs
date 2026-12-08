// Verify Omni 06 Step 8's direct-body pause/resume and hypothetical pump comparison.
// Stage: LANG=en|zh WIDTH=1440|360|390|430 ENTRY=direct|prev BASE=http://localhost:4851/learning-sglang node .bot/out/omni93-step8-audit.mjs
// Deep:  LANG=en|zh WIDTH=1440|360|390|430 MODE=deep BASE=http://localhost:4851/learning-sglang node .bot/out/omni93-step8-audit.mjs
import { createHash } from 'node:crypto';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { launch, sleep } from '../../scripts/lib/browser.mjs';

const base = (process.env.BASE || 'http://localhost:4851/learning-sglang').replace(/\/$/, '');
const mode = process.env.MODE === 'deep' ? 'deep' : 'stage';
const lang = process.env.LANG === 'zh' ? 'zh' : 'en';
const entry = process.env.ENTRY === 'prev' ? 'prev' : 'direct';
const width = Number(process.env.WIDTH) || 1440;
const height = width <= 900 ? 844 : 900;
const phone = width <= 900;
const out = process.env.OUT || `.bot/out/omni93-step8-${mode}-${lang}-${width}-${entry}`;
mkdirSync(out, { recursive: true });
const failures = [];
const check = (condition, message) => { if (!condition) failures.push(message); };
const finalDirect = lang === 'zh' ? '暂停 → 还没数据 → 第 2 帧 → 第 3 帧 → EOF' : 'pause → not ready → frame 2 → frame 3 → EOF';
const finalPump = lang === 'zh' ? '暂停 → 还没数据 → Q[2] → Q[2, 3] → 取走 → EOF' : 'pause → not ready → Q[2] → Q[2, 3] → drain → EOF';
const finalChainNeedles = [finalDirect, finalPump, 'PAUSE · direct 0 polls / Q0 · pump 3 polls / Q2'];
const missingFinalChain = (text) => finalChainNeedles.filter((needle) => !text.includes(needle));
const expectedDirectPolls = [0, 1, 1, 2, 2, 3, 3, 4, 4, 4, 4];
const expectedDirectDelivered = [1, 1, 1, 2, 2, 3, 3, 3, 3, 3, 3];
const expectedPumpPolls = [0, 0, 1, 1, 2, 2, 3, 3, 3, 3, 4];
const expectedPumpDelivered = [1, 1, 1, 1, 1, 1, 1, 1, 2, 3, 3];
const expectedPumpQueue = ['[]', '[]', '[]', '[]', '[2]', '[2]', '[2, 3]', '[2, 3]', '[3]', '[]', '[]'];
const expectedDirectUpstream = [2, 2, 2, 1, 1, 0, 0, 0, 0, 0, 0];
const expectedPumpUpstream = [2, 2, 2, 2, 1, 1, 0, 0, 0, 0, 0];
const expectedChangedPanel = ['direct', 'pump', 'direct', 'pump', 'direct', 'pump', 'direct', 'pump', 'pump', 'pump'];
const browser = await launch({ width, height });
const states = [];
let negativeControlDetected = false;

try {
  const page = await browser.tab({ width, height, mobile: phone });
  await page.goto(`${base}/omni/ch/06-batching-backpressure/?step=1`);
  await page.evaluate(`localStorage.setItem('lang', '${lang}'); localStorage.setItem('deep', '0')`);
  if (mode === 'stage' && entry === 'prev') {
    await page.goto(`${base}/omni/ch/06-batching-backpressure/?step=7`);
    await sleep(900);
    const previous = await page.evaluate(`({ counter: document.querySelector('.counter')?.textContent, footnote: [...document.querySelectorAll('svg .footnote')].map((el) => el.textContent).join(' '), text: [...document.querySelectorAll('.viz svg text')].map((el) => el.textContent).join(' ') })`);
    check(previous.counter?.trim() === '07 / 08', `previous identity: ${previous.counter}`);
    check(previous.footnote.includes('HTTP body frame'), `Step 7 does not define the HTTP body frame handoff: ${previous.footnote}`);
    check(previous.footnote.includes('poll =') && previous.footnote.includes('Q =') && (previous.footnote.includes('adapter queue') || previous.footnote.includes('adapter 队列')), `Step 7 does not define poll and Q before Step 8: ${previous.footnote}`);
    check(previous.text.includes('response end (EOF)') || previous.text.includes('EOF = response end') || previous.text.includes('响应结束（EOF）') || previous.text.includes('EOF = 响应结束'), `Step 7 does not define EOF before Step 8: ${previous.text}`);
    await page.press('ArrowRight');
  } else {
    await page.goto(`${base}/omni/ch/06-batching-backpressure/?step=8`);
  }
  await sleep(900);
  await page.evaluate(`(() => { const style = document.createElement('style'); style.textContent = '.viz *:not(.lp-fill){transition:none!important;}'; document.head.append(style); })()`);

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
    check(state.text.includes('DirectResponseBody') && state.text.includes('Pending') && state.text.includes('EOF'), 'deep direct-body definitions missing');
    check(state.text.includes('body pump') && state.text.includes('response_body.rs'), 'deep pump comparison or source missing');
    check(state.minStageFont >= 10, `stage font with drawer open: ${state.minStageFont}`);
    writeFileSync(join(out, `s8-deep-${lang}-${width}.png`), await page.screenshot());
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
    let previousGroups = null;
    let previousPanelFills = null;
    for (let target = 0; target <= 10; target++) {
      await page.evaluate(`new Promise((resolve, reject) => {
        const root = document.querySelector('.viz');
        const deadline = Date.now() + 20000;
        const poll = () => {
          if (root?.getAttribute('data-animation-step') === '7' && root?.getAttribute('data-animation-phase') === '${target}') { resolve(true); return; }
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
        const texts = [...svg.querySelectorAll('text')].filter((el) => el.textContent.trim() && opacity(el) >= 0.95);
        const shapes = [...svg.querySelectorAll('rect,line,path')].filter((el) => !el.closest('defs,marker') && opacity(el) >= 0.95);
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
        const panelOverflow = [...svg.querySelectorAll('[data-relay-panel]')].filter((group) => opacity(group) >= 0.95).flatMap((group) => {
          const panel = group.querySelector('rect').getBoundingClientRect();
          return [...group.querySelectorAll('text')].filter((el) => opacity(el) >= 0.95).filter((el) => {
            const r = el.getBoundingClientRect();
            return r.left < panel.left - 1 || r.right > panel.right + 1 || r.top < panel.top - 1 || r.bottom > panel.bottom + 1;
          }).map((el) => group.getAttribute('data-relay-panel') + ':' + el.textContent.trim());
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
          groups: Object.fromEntries([...svg.querySelectorAll('[data-relay-panel]')].filter((group) => opacity(group) >= 0.95).map((group) => [group.getAttribute('data-relay-panel'), [...group.querySelectorAll('text')].filter((el) => opacity(el) >= 0.95).map((el) => el.textContent.trim().replace(/\\s+/g, ' '))])),
          panelShapes: Object.fromEntries([...svg.querySelectorAll('[data-relay-panel]')].filter((group) => opacity(group) >= 0.95).map((group) => [group.getAttribute('data-relay-panel'), group.querySelector('rect').outerHTML])),
          panelBorders: Object.fromEntries([...svg.querySelectorAll('[data-relay-panel]')].filter((group) => opacity(group) >= 0.95).map((group) => { const style = getComputedStyle(group.querySelector('rect')); return [group.getAttribute('data-relay-panel'), { stroke: style.stroke, strokeWidth: style.strokeWidth }]; })),
          panelFills: Object.fromEntries([...svg.querySelectorAll('[data-relay-panel]')].filter((group) => opacity(group) >= 0.95).map((group) => [group.getAttribute('data-relay-panel'), getComputedStyle(group.querySelector('rect')).fill])),
          minFont: Math.min(...sizes), overlaps, overflow, panelOverflow, unresolvedColors,
          pageOverflow: document.documentElement.scrollWidth > innerWidth + 1,
          svgHeight: svgRect.height, captionY: cap?.getBoundingClientRect().y,
          controlsBottom: controls?.bottom, documentHeight: document.documentElement.scrollHeight,
          mechanism: { texts: texts.map((el) => [el.textContent.trim(), Math.round(opacity(el) * 100) / 100]), shapes: shapes.map((el) => [el.outerHTML, Math.round(opacity(el) * 100) / 100]) },
        };
      })()`);
      check(state.step === 8 && state.phase === target && state.counter === '08 / 08', `identity at phase ${target}: ${state.counter}`);
      check(state.minFont >= 10, `font at phase ${target}: ${state.minFont}`);
      check(state.overlaps.length === 0, `overlaps at phase ${target}: ${JSON.stringify(state.overlaps)}`);
      check(state.overflow.length === 0, `SVG overflow at phase ${target}: ${state.overflow.join(', ')}`);
      check(state.panelOverflow.length === 0, `panel overflow at phase ${target}: ${state.panelOverflow.join(', ')}`);
      check(state.unresolvedColors.length === 0, `unresolved colors at phase ${target}: ${state.unresolvedColors.join(', ')}`);
      check(!state.pageOverflow, `page overflow at phase ${target}`);
      check(state.capLines <= (phone ? 5 : 3), `caption lines at phase ${target}: ${state.capLines}`);
      check(state.aria === state.caption, `ARIA does not match caption at phase ${target}`);
      if (phone) check(state.controlsBottom <= 844, `controls below first screen at phase ${target}: ${JSON.stringify({ controlsBottom: state.controlsBottom, captionY: state.captionY, documentHeight: state.documentHeight })}`);

      const direct = state.groups.direct || [];
      const pump = state.groups.pump || [];
      const visiblePanel = target === 0 ? 'direct' : expectedChangedPanel[target - 1];
      const checkDirect = !phone || target === 10 || visiblePanel === 'direct';
      const checkPump = !phone || target === 10 || visiblePanel === 'pump';
      if (phone) check(Object.keys(state.groups).length === (target === 10 ? 2 : 1) && state.groups[visiblePanel], `phase ${target}: wrong phone panels ${Object.keys(state.groups)}`);
      if (!phone) {
        const otherPanel = visiblePanel === 'direct' ? 'pump' : 'direct';
        check(state.panelBorders[visiblePanel]?.strokeWidth === '3px', `phase ${target}: changing panel lacks thick border: ${JSON.stringify(state.panelBorders)}`);
        check(state.panelBorders[otherPanel]?.strokeWidth === '1px', `phase ${target}: inactive panel lacks thin border: ${JSON.stringify(state.panelBorders)}`);
        check(state.panelBorders[visiblePanel]?.stroke !== state.panelBorders[otherPanel]?.stroke, `phase ${target}: changing panel border is not distinct`);
      }
      if (checkDirect) {
        check(direct.some((line) => line.includes(`client polls = ${expectedDirectPolls[target]} · upstream polls = ${expectedDirectPolls[target]}`) || line.includes(`客户端 poll = ${expectedDirectPolls[target]} · 上游 poll = ${expectedDirectPolls[target]}`) || line.includes(`polls = ${expectedDirectPolls[target]} · delivered = ${expectedDirectDelivered[target]} / 3 · Q = []`)), `phase ${target}: direct poll count`);
        check(direct.some((line) => line.includes(`delivered = ${expectedDirectDelivered[target]} / 3 · upstream = ${expectedDirectUpstream[target]} · Q = []`) || line.includes(`polls = ${expectedDirectPolls[target]} · delivered = ${expectedDirectDelivered[target]} / 3 · Q = []`)), `phase ${target}: direct delivery, upstream or queue`);
      }
      if (checkPump) {
        check(pump.some((line) => line.includes(`background polls = ${expectedPumpPolls[target]}`) || line.includes(`后台 poll = ${expectedPumpPolls[target]}`) || line.includes(`polls = ${expectedPumpPolls[target]} · delivered = ${expectedPumpDelivered[target]} / 3 · Q = ${expectedPumpQueue[target]}`)), `phase ${target}: pump poll count`);
        check(pump.some((line) => line.includes(`delivered = ${expectedPumpDelivered[target]} / 3 · upstream = ${expectedPumpUpstream[target]} · Q = ${expectedPumpQueue[target]}`) || line.includes(`polls = ${expectedPumpPolls[target]} · delivered = ${expectedPumpDelivered[target]} / 3 · Q = ${expectedPumpQueue[target]}`)), `phase ${target}: pump delivery, upstream or queue`);
      }
      check(state.text.some((line) => line.includes('poll =') && line.includes('Q =') && (line.includes('adapter queue') || line.includes('adapter 队列'))), `phase ${target}: poll or Q definition`);
      if (checkDirect) check(state.text.some((line) => line.includes('adapter forwards client polls') || line.includes('ADAPTER · forwards polls') || line.includes('adapter 把客户端 poll 转给 worker') || line.includes('ADAPTER · 转发 poll')), `phase ${target}: adapter role definition`);
      if (!phone) check(state.text.some((line) => line.includes('thick border = changing panel') || line.includes('粗边框 = 正在变化的面板')), `phase ${target}: changing-panel legend missing`);
      if (target === 0) check(direct.some((line) => line.includes('CLIENT PAUSED') || line.includes('客户端暂停')), 'initial direct pause missing');
      if (target === 1) check(direct.some((line) => line.includes('RESUME') || line.includes('恢复')) && direct.some((line) => line.includes('not ready yet') || line.includes('还没数据')), 'direct resume not-ready result missing');
      if (target === 2) check(pump.some((line) => line.includes('not ready yet') || line.includes('还没数据')), 'pump not-ready result missing');
      if (target === 3) check(direct.some((line) => line.includes('pause → not ready → frame 2') || line.includes('暂停 → 还没数据 → 第 2 帧')), 'direct frame 2 history missing');
      if (target === 4) check(pump.some((line) => line.includes('Q[2]')), 'pump first queued frame missing');
      if (target === 5) check(direct.some((line) => line.includes('frame 3') || line.includes('第 3 帧')), 'direct frame 3 missing');
      if (target === 6) check(pump.some((line) => line.includes('Q[2, 3]')), 'pump two-frame queue missing');
      if (target === 7) check(direct.some((line) => line.includes('EOF') && (line.includes('lease released') || line.includes('租约释放'))), 'direct EOF cleanup missing');
      if (target === 8) check(pump.some((line) => line.includes('RESUME') || line.includes('恢复')), 'pump client resume missing');
      if (target === 9) check(pump.some((line) => line.includes('takes frame 3') || line.includes('取走第 3 帧')), 'pump second drain missing');
      if (target === 10) check(pump.some((line) => line.includes('EOF')), 'pump EOF missing');

      if (previousGroups && !phone) {
        const expected = expectedChangedPanel[target - 1];
        const other = expected === 'direct' ? 'pump' : 'direct';
        check(JSON.stringify(state.groups[expected]) !== JSON.stringify(previousGroups[expected]), `phase ${target}: expected ${expected} to change`);
        check(JSON.stringify(state.groups[other]) === JSON.stringify(previousGroups[other]), `phase ${target}: ${other} text changed out of turn`);
        check(state.panelFills[other] === previousPanelFills[other], `phase ${target}: ${other} fill changed out of turn`);
      }
      previousGroups = state.groups;
      previousPanelFills = state.panelFills;
      const signature = createHash('sha256').update(JSON.stringify(state.mechanism)).digest('hex');
      const changed = previousSignature === null ? null : signature !== previousSignature;
      check(changed !== false, `mechanism did not change at phase ${target}`);
      previousSignature = signature;
      states.push({ ...state, mechanism: undefined, signature, changed });
      writeFileSync(join(out, `s8-${lang}-${width}-${entry}-p${target}.png`), await page.screenshot());
    }
    const final = states.at(-1);
    for (const needle of missingFinalChain(final.text.join('\n'))) check(false, `final chain missing ${needle}`);
    check(final.text.some((line) => line.includes('how much of one card do weights and KV take?') || line.includes('权重和 KV 各占一张卡的多少？')), 'Chapter 7 weights/KV question missing');
    const negativeText = await page.evaluate(`(() => {
      const group = document.querySelector('[data-relay-panel="direct"]');
      const texts = group.querySelectorAll('text');
      const history = texts[texts.length - 1];
      const original = history.textContent;
      history.textContent = 'pause → EOF';
      const changed = [...document.querySelectorAll('.viz svg text')].map((el) => el.textContent).join('\\n');
      history.textContent = original;
      return changed;
    })()`);
    negativeControlDetected = missingFinalChain(negativeText).includes(finalDirect);
    check(negativeControlDetected, 'negative direct-chain control was not detected');
    await page.close();
  }
} finally {
  browser.close();
}

const report = { base, mode, lang, entry, width, failures, negativeControlDetected, states };
writeFileSync(join(out, 'report.json'), JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify({ mode, lang, entry, width, states: states.length, failures, negativeControlDetected, report: join(out, 'report.json') }, null, 2));
if (failures.length) throw new Error(`${failures.length} audit failure(s)`);
