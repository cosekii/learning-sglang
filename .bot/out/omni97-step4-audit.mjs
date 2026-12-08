// Verify Omni 06 Step 4's mel conversion, deferred C, shared scale, phone layout and deep drawer.
// Stage: LANG=en|zh WIDTH=1440|360|390|430 ENTRY=direct|prev BASE=http://localhost:4870/learning-sglang node .bot/out/omni97-step4-audit.mjs
// Deep:  LANG=en|zh WIDTH=1440|360|390|430 MODE=deep BASE=http://localhost:4870/learning-sglang node .bot/out/omni97-step4-audit.mjs
import { createHash } from 'node:crypto';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { launch, sleep } from '../../scripts/lib/browser.mjs';

const base = (process.env.BASE || 'http://localhost:4870/learning-sglang').replace(/\/$/, '');
const mode = process.env.MODE === 'deep' ? 'deep' : 'stage';
const lang = process.env.LANG === 'zh' ? 'zh' : 'en';
const entry = process.env.ENTRY === 'prev' ? 'prev' : 'direct';
const reduce = process.env.REDUCE === '1';
const width = Number(process.env.WIDTH) || 1440;
const height = width <= 900 ? 844 : 900;
const phone = width <= 900;
const out = process.env.OUT || `.bot/out/omni97-step4-${mode}-${lang}-${width}-${entry}${reduce ? '-reduce' : ''}`;
mkdirSync(out, { recursive: true });
const failures = [];
const check = (condition, message) => { if (!condition) failures.push(message); };
const forbidden = (text) => text.includes('REJECTED') || text.includes('reject C') || text.includes('被拒绝') || text.includes('拒绝 C');
const browser = await launch({ width, height });
const states = [];
let negativeControlDetected = false;

try {
  const page = await browser.tab({ width, height, mobile: phone });
  await page.goto(`${base}/omni/ch/06-batching-backpressure/?step=1`);
  await page.evaluate(`localStorage.setItem('lang', '${lang}'); localStorage.setItem('deep', '0')`);
  if (reduce) await page.evaluate(`window.matchMedia = ((original) => (query) => query.includes('prefers-reduced-motion') ? { matches: true, media: query, addEventListener() {}, removeEventListener() {} } : original(query))(window.matchMedia)`);
  if (mode === 'stage' && entry === 'prev') {
    await page.goto(`${base}/omni/ch/06-batching-backpressure/?step=3`);
    await sleep(900);
    check((await page.evaluate(`document.querySelector('.counter')?.textContent.trim()`)) === '03 / 08', 'previous step identity');
    await page.press('ArrowRight');
  } else {
    await page.goto(`${base}/omni/ch/06-batching-backpressure/?step=4`);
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
    check(state.text.includes('3000') && state.text.includes('100') && state.text.includes('10'), 'deep mel conversion missing');
    check(state.text.includes(lang === 'zh' ? '留到下一批' : 'deferred'), 'deep deferral missing');
    check(state.text.includes('simple_scheduler.py'), 'deep scheduler source missing');
    check(state.minStageFont >= 10, `stage font with drawer open: ${state.minStageFont}`);
    writeFileSync(join(out, `s4-deep-${lang}-${width}.png`), await page.screenshot());
    await page.press('Tab');
    check(await page.evaluate(`document.querySelector('#deep-panel')?.contains(document.activeElement)`), 'Tab escaped drawer');
    await page.press('Escape');
    await sleep(200);
    check(await page.evaluate(`document.querySelector('button.deep')?.getAttribute('aria-expanded') === 'false' && document.activeElement === document.querySelector('button.deep')`), 'Escape did not return focus');
    states.push(state);
    await page.close();
  } else {
    const finalPhase = await page.evaluate(`Number(document.querySelector('.viz')?.getAttribute('data-animation-final-phase'))`);
    check(finalPhase === 2, `expected final phase 2, got ${finalPhase}`);
    let previousSignature = null;
    const targets = reduce ? [2] : [0, 1, 2];
    for (const target of targets) {
      await page.evaluate(`new Promise((resolve, reject) => {
        const root = document.querySelector('.viz');
        const deadline = Date.now() + 20000;
        const poll = () => {
          if (root?.getAttribute('data-animation-step') === '3' && root?.getAttribute('data-animation-phase') === '${target}') { resolve(true); return; }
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
        const panels = [...svg.querySelectorAll('[data-cost-panel]')].filter((group) => opacity(group) >= 0.95);
        const panelOverflow = panels.flatMap((group) => {
          const panel = group.querySelector('rect').getBoundingClientRect();
          return [...group.querySelectorAll('text')].filter((el) => opacity(el) >= 0.95).filter((el) => {
            const r = el.getBoundingClientRect();
            return r.left < panel.left - 1 || r.right > panel.right + 1 || r.top < panel.top - 1 || r.bottom > panel.bottom + 1;
          }).map((el) => group.getAttribute('data-cost-panel') + ':' + el.textContent.trim());
        });
        const panelData = Object.fromEntries(panels.map((group) => {
          const rects = [...group.querySelectorAll('rect')];
          const limit = [...group.querySelectorAll('path')].find((el) => el.getAttribute('stroke-dasharray'));
          return [group.getAttribute('data-cost-panel'), {
            action: group.getAttribute('data-cost-action'),
            text: [...group.querySelectorAll('text')].filter((el) => opacity(el) >= 0.95).map((el) => el.textContent.trim().replace(/\\s+/g, ' ')),
            panelX: Number(rects[0].getAttribute('x')),
            barWidths: rects.slice(1, 4).map((el) => Number(el.getAttribute('width'))),
            limitD: limit?.getAttribute('d') || '',
          }];
        }));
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
          text: texts.map((el) => el.textContent.trim().replace(/\\s+/g, ' ')), panels: panelData,
          minFont: Math.min(...sizes), overlaps, overflow, panelOverflow, unresolvedColors,
          pageOverflow: document.documentElement.scrollWidth > innerWidth + 1,
          svgHeight: svgRect.height, captionY: cap?.getBoundingClientRect().y,
          controlsBottom: controls?.bottom, documentHeight: document.documentElement.scrollHeight,
          mechanism: { texts: texts.map((el) => [el.textContent.trim(), Math.round(opacity(el) * 100) / 100]), shapes: shapes.map((el) => [el.outerHTML, Math.round(opacity(el) * 100) / 100]) },
        };
      } catch (error) { return { auditError: error.stack }; } })()`);
      if (state.auditError) throw new Error(state.auditError);
      check(state.step === 4 && state.phase === target && state.counter === '04 / 08', `identity at phase ${target}: ${state.counter}`);
      check(state.minFont >= 10, `font at phase ${target}: ${state.minFont}`);
      check(state.overlaps.length === 0, `overlaps at phase ${target}: ${JSON.stringify(state.overlaps)}`);
      check(state.overflow.length === 0, `SVG overflow at phase ${target}: ${state.overflow.join(', ')}`);
      check(state.panelOverflow.length === 0, `panel overflow at phase ${target}: ${state.panelOverflow.join(', ')}`);
      check(state.unresolvedColors.length === 0, `unresolved colors at phase ${target}: ${state.unresolvedColors.join(', ')}`);
      check(!state.pageOverflow, `page overflow at phase ${target}`);
      check(state.capLines <= (phone ? 5 : 3), `caption lines at phase ${target}: ${state.capLines}`);
      check(state.aria === state.caption, `ARIA does not match caption at phase ${target}`);
      if (phone) check(state.controlsBottom <= 844, `controls below first screen at phase ${target}: ${JSON.stringify({ controlsBottom: state.controlsBottom, captionY: state.captionY, documentHeight: state.documentHeight })}`);
      const text = state.text.join('\\n');
      check(!forbidden(text), `rejected wording at phase ${target}`);
      check(text.includes('30 s × 100 columns/s = 3000'), `mel rate conversion missing at phase ${target}`);
      check(text.includes('1 column = 10 ms') || text.includes('1 列 = 10 ms'), `mel column definition missing at phase ${target}`);
      if (phone) check(text.includes('1 mel frame = 1 column') || text.includes('1 mel 帧 = 1 列'), `phone frame/column equivalence missing at phase ${target}`);
      check(text.includes('8 × 3000 = 24000'), `full-chunk arithmetic missing at phase ${target}`);
      const names = Object.keys(state.panels);
      if (phone) check(names.length === (target === 2 ? 2 : 1), `wrong phone panel count at phase ${target}: ${names}`);
      else check(names.length === 2 && names.includes('fit') && names.includes('defer'), `desktop panels missing at phase ${target}`);
      if (target === 0) {
        check(state.panels.fit?.text.some((line) => line.includes('15000 + 6000 = 21000')), 'initial A+B arithmetic missing');
        check(state.panels.fit?.text.some((line) => line.includes('collect A + B') || line.includes('收集 A + B')), 'initial A+B outcome missing');
      }
      if (target === 1) {
        check(state.panels.defer?.action === 'trial', 'C trial action missing');
        check(state.panels.defer?.text.some((line) => line.includes('21000 + 6000 = 27000')), 'C trial arithmetic missing');
        check(state.panels.defer?.text.some((line) => line.includes('defer C') || line.includes('留到下一批')), 'C trial defer wording missing');
      }
      if (target === 2) {
        check(state.panels.defer?.action === 'deferred', 'C deferred action missing');
        check(state.panels.defer?.text.some((line) => line.includes('C DEFERRED') || line.includes('C 留到下一批')), 'C deferred title missing');
        check(state.panels.defer?.text.some((line) => line.includes('no client error') || line.includes('不给客户端报错')), 'deferred/client boundary missing');
        check(state.panels.fit?.text.some((line) => line.includes('15000 + 6000 = 21000') || line.includes('15000 + 6000 = 21000'.replace(/ /g, ''))), 'final A+B record missing');
      }
      if (state.panels.fit && state.panels.defer && state.panels.fit.barWidths.length >= 2 && state.panels.defer.barWidths.length >= 2) {
        check(state.panels.fit.barWidths[0] === state.panels.defer.barWidths[0] && state.panels.fit.barWidths[1] === state.panels.defer.barWidths[1], `shared A/B scale failed at phase ${target}`);
        const limitFit = Number(state.panels.fit.limitD.match(/M([\d.]+)/)?.[1]);
        const limitDefer = Number(state.panels.defer.limitD.match(/M([\d.]+)/)?.[1]);
        check(limitFit - state.panels.fit.panelX === limitDefer - state.panels.defer.panelX, `shared limit position failed at phase ${target}`);
      }
      const signature = createHash('sha256').update(JSON.stringify(state.mechanism)).digest('hex');
      check(previousSignature === null || signature !== previousSignature, `mechanism did not change at phase ${target}`);
      previousSignature = signature;
      states.push({ ...state, mechanism: undefined, signature });
      writeFileSync(join(out, `s4-${lang}-${width}-${entry}-p${target}.png`), await page.screenshot());
    }
    const negativeText = await page.evaluate(`(() => {
      const group = document.querySelector('[data-cost-panel="defer"]');
      const title = group.querySelector('text');
      const original = title.textContent;
      title.textContent = 'C REJECTED · back to pending';
      const changed = [...document.querySelectorAll('.viz svg text')].map((el) => el.textContent).join('\\n');
      title.textContent = original;
      return changed;
    })()`);
    negativeControlDetected = forbidden(negativeText);
    check(negativeControlDetected, 'negative rejected-wording control was not detected');
    await page.close();
  }
} finally {
  browser.close();
}

const report = { base, mode, lang, entry, reduce, width, failures, negativeControlDetected, states };
writeFileSync(join(out, 'report.json'), JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify({ mode, lang, entry, reduce, width, states: states.length, failures, negativeControlDetected, report: join(out, 'report.json') }, null, 2));
if (failures.length) throw new Error(`${failures.length} audit failure(s)`);
