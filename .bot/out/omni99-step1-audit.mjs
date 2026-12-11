// Verify Omni 06 Step 1's shipped-first collection, idle deadline, AR handoff and deep drawer.
// Stage: LANG=en|zh WIDTH=1440|360|390|430 ENTRY=direct|initial BASE=http://localhost:4922/learning-sglang node .bot/out/omni99-step1-audit.mjs
// Deep:  LANG=en|zh WIDTH=1440|360|390|430 MODE=deep BASE=http://localhost:4922/learning-sglang node .bot/out/omni99-step1-audit.mjs
import { createHash } from 'node:crypto';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { launch, sleep } from '../../scripts/lib/browser.mjs';

const base = (process.env.BASE || 'http://localhost:4922/learning-sglang').replace(/\/$/, '');
const chapter = `${base}/omni/ch/06-batching-backpressure/`;
const mode = process.env.MODE === 'deep' ? 'deep' : 'stage';
const lang = process.env.LANG === 'zh' ? 'zh' : 'en';
const entry = process.env.ENTRY === 'initial' ? 'initial' : 'direct';
const reduce = process.env.REDUCE === '1';
const width = Number(process.env.WIDTH) || 1440;
const height = width <= 900 ? 844 : 900;
const phone = width <= 900;
const out = process.env.OUT || `.bot/out/omni99-step1-audit/${mode}-${lang}-${width}-${entry}${reduce ? '-reduce' : ''}`;
mkdirSync(out, { recursive: true });
const failures = [];
const check = (condition, message) => { if (!condition) failures.push(message); };

const requiredMissing = (text, final = false) => {
  const missing = [];
  const bothPanels = !phone || final;
  if (!text.includes(lang === 'zh' ? '先演出厂路径' : 'shipped path plays first')) missing.push('shipped first');
  if (!text.includes(lang === 'zh' ? '首到' : (phone ? 'first @ 0 ms' : 'arrives first at 0 ms'))) missing.push('A first at zero');
  if (bothPanels && (!text.includes(lang === 'zh' ? '出厂' : 'SHIPPED') || !text.includes('max_batch_wait_ms = 0'))) missing.push('shipped zero wait');
  if (bothPanels && (!text.includes(lang === 'zh' ? '教学对照' : 'TEACHING') || !text.includes('max_batch_wait_ms = 5'))) missing.push('teaching comparison');
  if (bothPanels && !text.includes('batch_wait_when_idle = true')) missing.push('idle flag');
  if (lang === 'zh' ? !text.includes('AR = 自回归') && !text.includes('AR（自回归）') : !text.includes(phone ? 'AR = autoregressive' : 'AR (autoregressive)')) missing.push('AR definition');
  if (phone && !text.includes(lang === 'zh' ? '每个未完成请求各生成 1 个 token' : '+1 token to every unfinished request')) missing.push('AR per-round rule');
  if (!phone && !text.includes(lang === 'zh' ? '每轮给每个未完成请求生成下一个 token' : 'gives each unfinished request its next token, round by round')) missing.push('AR per-round rule');
  if (final && !text.includes('0 + 5 = 5 ms')) missing.push('deadline arithmetic');
  return missing;
};
const deepRequiredMissing = (text) => [
  !text.includes(lang === 'zh' ? '出厂路径' : 'shipped path') && 'shipped path',
  !text.includes('batch_wait_when_idle=true') && 'idle flag',
  !text.includes('0+5=5') && !text.includes('0 + 5 = 5') && 'deadline arithmetic',
  !text.includes(lang === 'zh' ? 'AR（自回归）' : 'AR (autoregressive)') && 'AR definition',
  text.indexOf('AR') !== text.indexOf(lang === 'zh' ? 'AR（自回归）' : 'AR (autoregressive)') && 'AR first-use order',
  !text.includes(lang === 'zh' ? '每轮给每个未完成请求生成下一个 token' : 'each round gives every unfinished request its next token') && 'AR per-round rule',
].filter(Boolean);

const browser = await launch({ width, height });
const states = [];
let negativeControlDetected = false;

try {
  const page = await browser.tab({ width, height, mobile: phone });
  await page.goto(chapter);
  await page.evaluate(`localStorage.setItem('lang', '${lang}'); localStorage.setItem('deep', '0')`);
  if (reduce) {
    await page.evaluate(`window.matchMedia = ((original) => (query) => query.includes('prefers-reduced-motion') ? { matches: true, media: query, addEventListener() {}, removeEventListener() {} } : original(query))(window.matchMedia)`);
  }
  await page.goto(entry === 'direct' || mode === 'deep' ? `${chapter}?step=1` : chapter);
  await sleep(900);
  check((await page.evaluate(`document.querySelector('.counter')?.textContent.trim()`)) === '01 / 08', 'step identity');

  if (mode === 'deep') {
    await page.evaluate(`document.querySelector('button.deep')?.click()`);
    await sleep(400);
    const state = await page.evaluate(`(() => {
      const body = document.querySelector('.deep-body');
      const panel = document.querySelector('#deep-panel');
      const button = document.querySelector('button.deep');
      const bounds = body?.getBoundingClientRect();
      const offenders = [...(body?.querySelectorAll('.katex, table, code') || [])].filter((el) => {
        const r = el.getBoundingClientRect();
        return bounds && (r.left < bounds.left - 1 || r.right > bounds.right + 1);
      }).map((el) => el.tagName + ':' + el.textContent.slice(0, 100));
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
    check(deepRequiredMissing(state.text).length === 0, `deep required content missing: ${deepRequiredMissing(state.text).join(', ')}`);
    check(state.minStageFont >= 10, `stage font with drawer open: ${state.minStageFont}`);
    writeFileSync(join(out, `s1-deep-${lang}-${width}.png`), await page.screenshot());
    await page.press('Tab');
    check(await page.evaluate(`document.querySelector('#deep-panel')?.contains(document.activeElement)`), 'Tab escaped drawer');
    await page.press('Escape');
    await sleep(200);
    check(await page.evaluate(`document.querySelector('button.deep')?.getAttribute('aria-expanded') === 'false' && document.activeElement === document.querySelector('button.deep')`), 'Escape did not return focus');
    const orderNegative = lang === 'zh'
      ? state.text.replace('AR（自回归）的持续运行 batch', 'AR 的持续运行 batch').replace('第 2 步应用这条 AR 规则。', '第 2 步换成 AR（自回归）生成。')
      : state.text.replace('an AR (autoregressive) running batch', 'an AR running batch').replace('Step 2 applies that AR rule.', 'Step 2 switches to AR (autoregressive) generation.');
    const negatives = [
      state.text.replaceAll(lang === 'zh' ? '出厂路径' : 'shipped path', ''),
      state.text.replaceAll('batch_wait_when_idle=true', ''),
      state.text.replaceAll(lang === 'zh' ? 'AR（自回归）' : 'AR (autoregressive)', ''),
    ];
    negativeControlDetected = negatives.every((text) => deepRequiredMissing(text).length > 0)
      && deepRequiredMissing(orderNegative).includes('AR first-use order');
    check(negativeControlDetected, 'deep omission negative controls were not all detected');
    states.push(state);
    await page.close();
  } else {
    const finalPhase = await page.evaluate(`Number(document.querySelector('.viz')?.getAttribute('data-animation-final-phase'))`);
    check(finalPhase === 4, `expected final phase 4, got ${finalPhase}`);
    let previousSignature = null;
    const targets = reduce ? [4] : [0, 1, 2, 3, 4];
    for (const target of targets) {
      await page.evaluate(`new Promise((resolve, reject) => {
        const root = document.querySelector('.viz');
        const deadline = Date.now() + 20000;
        const poll = () => {
          if (root?.getAttribute('data-animation-step') === '0' && root?.getAttribute('data-animation-phase') === '${target}') { resolve(true); return; }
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
        const texts = [...svg.querySelectorAll('text')].filter((el) => el.textContent.trim() && opacity(el) >= 0.95);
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
        const panels = [...svg.querySelectorAll('[data-batch-panel]')].map((group) => {
          const panelRect = group.querySelector('rect').getBoundingClientRect();
          const panelTexts = [...group.querySelectorAll('text')].filter((el) => opacity(el) >= 0.95);
          const panelOverflow = panelTexts.filter((el) => {
            const r = el.getBoundingClientRect();
            return r.left < panelRect.left - 1 || r.right > panelRect.right + 1 || r.top < panelRect.top - 1 || r.bottom > panelRect.bottom + 1;
          }).map((el) => el.textContent.trim());
          return {
            name: group.getAttribute('data-batch-panel'),
            text: panelTexts.map((el) => el.textContent.trim().replace(/\\s+/g, ' ')),
            result: group.querySelector('[data-batch-result]')?.textContent.trim(),
            cursorCx: Number(group.querySelector('[data-batch-cursor]')?.getAttribute('cx')),
            panelOverflow,
          };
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
          text: texts.map((el) => el.textContent.trim().replace(/\\s+/g, ' ')), panels,
          minFont: Math.min(...sizes), overlaps, overflow, unresolvedColors,
          pageOverflow: document.documentElement.scrollWidth > innerWidth + 1,
          svgHeight: svgRect.height, captionY: cap?.getBoundingClientRect().y,
          controlsBottom: controls?.bottom, documentHeight: document.documentElement.scrollHeight,
          mechanism: {
            text: texts.map((el) => el.textContent.trim()),
            panels: panels.map((panel) => ({ name: panel.name, result: panel.result, cursorCx: panel.cursorCx, text: panel.text })),
          },
        };
      } catch (error) { return { auditError: error.stack }; } })()`);
      if (state.auditError) throw new Error(state.auditError);
      check(state.step === 1 && state.phase === target && state.counter === '01 / 08', `identity at phase ${target}: ${state.counter}`);
      check(state.minFont >= 10, `font at phase ${target}: ${state.minFont}`);
      check(state.overlaps.length === 0, `overlaps at phase ${target}: ${JSON.stringify(state.overlaps)}`);
      check(state.overflow.length === 0, `SVG overflow at phase ${target}: ${state.overflow.join(', ')}`);
      check(state.panels.every((panel) => panel.panelOverflow.length === 0), `panel overflow at phase ${target}: ${JSON.stringify(state.panels.map((panel) => panel.panelOverflow))}`);
      check(state.unresolvedColors.length === 0, `unresolved colors at phase ${target}: ${state.unresolvedColors.join(', ')}`);
      check(!state.pageOverflow, `page overflow at phase ${target}`);
      check(state.capLines <= (phone ? 5 : 3), `caption lines at phase ${target}: ${state.capLines}`);
      check(state.aria === state.caption, `ARIA does not match caption at phase ${target}`);
      if (phone) check(state.controlsBottom <= 844 && state.captionY < 844, `phone reading context at phase ${target}: ${JSON.stringify({ controlsBottom: state.controlsBottom, captionY: state.captionY })}`);
      const text = state.text.join('\n');
      check(requiredMissing(text, target === 4).length === 0, `required content at phase ${target}: ${requiredMissing(text, target === 4).join(', ')}`);
      const shipped = state.panels.find((panel) => panel.name === 'shipped');
      const teaching = state.panels.find((panel) => panel.name === 'teaching');
      if (phone && target < 4) {
        const expected = target < 2 ? 'shipped' : 'teaching';
        check(state.panels.length === 1 && state.panels[0].name === expected, `phone active panel at phase ${target}: ${state.panels.map((panel) => panel.name).join(',')}`);
        const active = state.panels[0];
        if (active) {
          if (target === 0 || target === 2) check(active.result.includes(lang === 'zh' ? '尚未开始计算' : 'compute not started'), `active compute started early at phase ${target}`);
          if (target === 1) check(active.result.includes(lang === 'zh' ? '开始计算 0 ms' : 'compute starts at 0 ms'), `shipped zero-time result: ${active.result}`);
          if (target === 2) check(active.text.some((line) => line.includes('5 / 5 ms')), 'idle deadline wait was not shown');
          if (target === 3) check(active.result.includes('0 + 5 = 5 ms') && active.result.includes(lang === 'zh' ? '开始计算' : 'compute starts'), `teaching deadline result: ${active.result}`);
          check(!active.text.some((line) => line === 'C'), `C arrived early at phase ${target}`);
        }
      } else {
        check(Boolean(shipped && teaching), `panel identities at phase ${target}`);
        if (shipped && teaching) {
          if (target === 0) {
            check(shipped.result.includes(lang === 'zh' ? '尚未开始计算' : 'compute not started'), 'shipped compute started early');
            check(teaching.result.includes(lang === 'zh' ? '尚未开始计算' : 'compute not started'), 'teaching compute started early');
          }
          if (target >= 1) check(shipped.result.includes(lang === 'zh' ? '开始计算 0 ms' : 'compute starts at 0 ms'), `shipped zero-time result at phase ${target}: ${shipped.result}`);
          if (target < 3) check(teaching.result.includes(lang === 'zh' ? '尚未开始计算' : 'compute not started'), `teaching compute started early at phase ${target}`);
          if (target === 2) check(teaching.result.includes(lang === 'zh' ? '尚未开始计算' : 'compute not started') && teaching.text.some((line) => line.includes('5 / 5 ms')), 'idle deadline wait was not shown');
          if (target >= 3) check(teaching.result.includes('0 + 5 = 5 ms') && teaching.result.includes(lang === 'zh' ? '开始计算' : 'compute starts'), `teaching deadline result at phase ${target}: ${teaching.result}`);
          const cCount = (panel) => panel.text.filter((line) => line === 'C').length;
          if (target < 4) check(cCount(shipped) === 0 && cCount(teaching) === 0, `C arrived early at phase ${target}`);
          if (target === 4) check(cCount(shipped) === 1 && cCount(teaching) === 1, 'C did not arrive on both timelines');
        }
      }
      const signature = createHash('sha256').update(JSON.stringify(state.mechanism)).digest('hex');
      const changed = previousSignature === null ? null : signature !== previousSignature;
      check(changed !== false, `mechanism did not change at phase ${target}`);
      previousSignature = signature;
      states.push({ ...state, mechanism: undefined, signature, changed });
      writeFileSync(join(out, `s1-${lang}-${width}-${entry}-p${target}.png`), await page.screenshot());
    }
    const negatives = await page.evaluate(`(() => {
      const lines = [...document.querySelectorAll('.viz svg text')];
      const snapshot = () => lines.map((el) => el.textContent).join('\\n');
      const clearAll = (predicate) => {
        const matched = lines.filter(predicate);
        const originals = matched.map((el) => el.textContent);
        matched.forEach((el) => { el.textContent = ''; });
        const changed = snapshot();
        matched.forEach((el, index) => { el.textContent = originals[index]; });
        return changed;
      };
      return {
        idle: clearAll((el) => el.textContent.includes('batch_wait_when_idle = true')),
        shipped: clearAll((el) => el.textContent.includes('shipped path plays first') || el.textContent.includes('先演出厂路径')),
        ar: clearAll((el) => el.textContent.includes('AR = autoregressive') || el.textContent.includes('AR (autoregressive)') || el.textContent.includes('AR = 自回归') || el.textContent.includes('AR（自回归）')),
        deadline: clearAll((el) => el.textContent.includes('0 + 5 = 5 ms')),
      };
    })()`);
    negativeControlDetected = requiredMissing(negatives.idle, true).includes('idle flag')
      && requiredMissing(negatives.shipped).includes('shipped first')
      && requiredMissing(negatives.ar).includes('AR definition')
      && requiredMissing(negatives.deadline, true).includes('deadline arithmetic');
    check(negativeControlDetected, `stage omission negative controls were not all detected: ${JSON.stringify({ idle: requiredMissing(negatives.idle), shipped: requiredMissing(negatives.shipped), ar: requiredMissing(negatives.ar), deadline: requiredMissing(negatives.deadline, true) })}`);
    await page.close();
  }
} finally {
  browser.close();
}

const report = { base, mode, lang, entry, width, reduce, failures, negativeControlDetected, animationCensus: { M: mode === 'stage' ? 1 : 0, S: 0, F: 0, X: 0 }, states };
writeFileSync(join(out, 'report.json'), JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify({ mode, lang, entry, width, reduce, states: states.length, failures, negativeControlDetected, report: join(out, 'report.json') }, null, 2));
if (failures.length) throw new Error(`${failures.length} audit failure(s)`);
