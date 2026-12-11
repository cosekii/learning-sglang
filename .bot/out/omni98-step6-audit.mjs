// Verify Omni 06 Step 6's batch-cost explanation, historical boundaries, animation and deep drawer.
// Stage: LANG=en|zh WIDTH=1440|390 ENTRY=direct|prev BASE=http://localhost:4921/learning-sglang node .bot/out/omni98-step6-audit.mjs
// Deep:  LANG=en|zh WIDTH=1440|360|390|430 MODE=deep BASE=http://localhost:4921/learning-sglang node .bot/out/omni98-step6-audit.mjs
import { createHash } from 'node:crypto';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { launch, sleep } from '../../scripts/lib/browser.mjs';

const base = (process.env.BASE || 'http://localhost:4921/learning-sglang').replace(/\/$/, '');
const mode = process.env.MODE === 'deep' ? 'deep' : 'stage';
const lang = process.env.LANG === 'zh' ? 'zh' : 'en';
const entry = process.env.ENTRY === 'prev' ? 'prev' : 'direct';
const width = Number(process.env.WIDTH) || 1440;
const height = width <= 900 ? 844 : 900;
const phone = width <= 900;
const out = process.env.OUT || `.bot/out/omni98-step6-audit/${mode}-${lang}-${width}-${entry}`;
mkdirSync(out, { recursive: true });
const failures = [];
const check = (condition, message) => { if (!condition) failures.push(message); };
const mechanismMissing = (text) => phone
  ? !text.includes(lang === 'zh' ? '可分摊调用启动成本' : 'call/setup work can be shared') || !text.includes(lang === 'zh' ? 'B1=1 条/次 · B8≤8 条/次' : 'B1=1 request/call · B8≤8 requests/call') || !text.includes(lang === 'zh' ? '上限 8 ≠ 1 kernel' : 'cap 8 ≠ 1 GPU kernel')
  : lang === 'zh'
    ? !text.includes('可分摊调用和启动成本') || !text.includes('上限 8 ≠ 一个 8 请求 GPU kernel') || !text.includes('B1 = 1 条/次') || !text.includes('B8 = 最多 8 条/次')
    : !text.includes('can share call/setup work') || !text.includes('cap 8 ≠ one 8-request GPU kernel') || !text.includes('B1 = 1 request/call') || !text.includes('B8 = up to 8/call');
const warmupMissing = (text) => lang === 'zh'
  ? !text.includes('50 条预热先运行，不计入计时')
  : !text.includes(phone ? '50 warmups before timing, not counted' : '50 warmups run before timing, not counted');
const mixedRepeatMissing = (text) => lang === 'zh'
  ? !text.includes(phone ? '混合参考音频：同一组跑 3 次，看逐次差异' : '同一组混合参考音频跑 3 次，看逐次差异')
  : !text.includes(phone ? 'mixed-reference: same setup ×3 = run-to-run variance' : 'same mixed-reference setup ×3 = run-to-run variance');
const referenceVoiceCountMissing = (text) => !text.includes('131');
const referenceVoiceGlossMissing = (text) => lang === 'zh'
  ? !text.includes('参考声音 = 用来定输出音色的声音样本')
  : !text.includes(phone ? 'reference voice = a sample that sets the output voice' : 'reference voice = a sample that sets how the output voice sounds');
const wrongMixedWording = (text) => text.includes('mixed-reference ×3 = different reference voices') || text.includes('混合参考音频 ×3 = 使用不同参考声音') || text.includes('Three mixed-reference repeats used different reference voices');
const kernelGlossMissing = (text) => lang === 'zh'
  ? !text.includes('GPU kernel = 一次 GPU 任务')
  : !text.includes(phone ? 'GPU kernel = one GPU job' : 'GPU KERNEL = ONE GPU JOB');
const fifoMissing = (text) => !text.includes(lang === 'zh' ? 'FIFO = 先到先处理' : 'FIFO = first in, first out');
const currentCapMissing = (text) => lang === 'zh'
  ? !text.includes(phone ? '当前上限 16' : '不是当前主线的上限 16')
  : !text.includes(phone ? 'current cap 16' : 'not the current cap of 16');
const deltaMissing = (text) => !text.includes(lang === 'zh' ? '每秒多完成约 1.55 条请求' : 'About 1.55 more completed requests each second');
const deepRequiredMissing = (text) => lang === 'zh'
  ? !text.includes('131') || !text.includes('参考声音是用来定输出音色的声音样本') || !text.includes('同一组混合参考音频配置跑三次，展示逐次差异') || !text.includes('不展开每次运行的数值') || !text.includes('FIFO 表示先到先处理') || !text.includes('GPU kernel 是一批 GPU 工作') || !text.includes('先运行 50 条预热请求') || !text.includes('计时时不计入它们') || !text.includes('配置为 16') || !text.includes('1.552')
  : !text.includes('131') || !text.includes('A reference voice is a sample that sets how the output voice sounds') || !text.includes('same mixed-reference setup ran three times to show run-to-run variance') || !text.includes('individual run values are not expanded') || !text.includes('FIFO means first in, first out') || !text.includes('A GPU kernel is one batch of GPU work') || !text.includes('50 warmup requests before timing') || !text.includes('did not count them') || !text.includes('cap of 16') || !text.includes('1.552');
const browser = await launch({ width, height });
const states = [];
let negativeControlDetected = false;

try {
  const page = await browser.tab({ width, height, mobile: phone });
  await page.goto(`${base}/omni/ch/06-batching-backpressure/?step=1`);
  await page.evaluate(`localStorage.setItem('lang', '${lang}'); localStorage.setItem('deep', '0')`);
  if (mode === 'stage' && entry === 'prev') {
    await page.goto(`${base}/omni/ch/06-batching-backpressure/?step=5`);
    await sleep(900);
    check((await page.evaluate(`document.querySelector('.counter')?.textContent.trim()`)) === '05 / 08', 'previous step identity');
    await page.press('ArrowRight');
  } else {
    await page.goto(`${base}/omni/ch/06-batching-backpressure/?step=6`);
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
      const offenders = [...(body?.querySelectorAll('.katex, table, code') || [])].filter((el) => {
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
    check(state.text.includes(lang === 'zh' ? '分摊调用和启动成本' : 'call and setup work'), 'deep call/setup explanation missing');
    check(state.text.includes(lang === 'zh' ? '没有单独验证' : 'does not isolate'), 'deep causal boundary missing');
    check(state.text.includes('37.9%'), 'deep result missing');
    check(!deepRequiredMissing(state.text), 'deep warmup, repeats, current cap or absolute delta missing');
    check(!wrongMixedWording(state.text), 'deep contains the incorrect mixed-repeat claim');
    check(state.minStageFont >= 10, `stage font with drawer open: ${state.minStageFont}`);
    writeFileSync(join(out, `s6-deep-${lang}-${width}.png`), await page.screenshot());
    await page.press('Tab');
    check(await page.evaluate(`document.querySelector('#deep-panel')?.contains(document.activeElement)`), 'Tab escaped drawer');
    await page.press('Escape');
    await sleep(200);
    check(await page.evaluate(`document.querySelector('button.deep')?.getAttribute('aria-expanded') === 'false' && document.activeElement === document.querySelector('button.deep')`), 'Escape did not return focus');
    const negatives = lang === 'zh' ? [
      state.text.replaceAll('先运行 50 条预热请求', ''),
      state.text.replaceAll('131', ''),
      state.text.replaceAll('参考声音是用来定输出音色的声音样本', ''),
      state.text.replaceAll('同一组混合参考音频配置跑三次，展示逐次差异', ''),
      state.text.replaceAll('不展开每次运行的数值', ''),
      state.text.replaceAll('FIFO 表示先到先处理', ''),
      state.text.replaceAll('GPU kernel 是一批 GPU 工作', ''),
      state.text.replaceAll('配置为 16', ''),
      state.text.replaceAll('1.552', ''),
    ] : [
      state.text.replaceAll('50 warmup requests before timing', ''),
      state.text.replaceAll('131', ''),
      state.text.replaceAll('A reference voice is a sample that sets how the output voice sounds', ''),
      state.text.replaceAll('same mixed-reference setup ran three times to show run-to-run variance', ''),
      state.text.replaceAll('individual run values are not expanded', ''),
      state.text.replaceAll('FIFO means first in, first out', ''),
      state.text.replaceAll('A GPU kernel is one batch of GPU work', ''),
      state.text.replaceAll('cap of 16', ''),
      state.text.replaceAll('1.552', ''),
    ];
    const negativeControls = negatives.map(deepRequiredMissing);
    negativeControlDetected = negativeControls.every(Boolean);
    check(negativeControlDetected, 'deep omission negative controls were not all detected');
    states.push(state);
    await page.close();
  } else {
    const finalPhase = await page.evaluate(`Number(document.querySelector('.viz')?.getAttribute('data-animation-final-phase'))`);
    check(finalPhase === 3, `expected final phase 3, got ${finalPhase}`);
    let previousSignature = null;
    for (let target = 0; target <= 3; target++) {
      await page.evaluate(`new Promise((resolve, reject) => {
        const root = document.querySelector('.viz');
        const deadline = Date.now() + 20000;
        const poll = () => {
          if (root?.getAttribute('data-animation-step') === '5' && root?.getAttribute('data-animation-phase') === '${target}') { resolve(true); return; }
          if (Date.now() > deadline) { reject(new Error('phase wait timed out: ${target}')); return; }
          setTimeout(poll, 30);
        };
        poll();
      })`);
      await sleep(250);
      const expression = `(() => { try {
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
        const bars = Object.fromEntries([...svg.querySelectorAll('[data-h200-bar]')].map((el) => [el.getAttribute('data-h200-bar'), Number(el.getAttribute('height'))]));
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
          text: texts.map((el) => el.textContent.trim().replace(/\\s+/g, ' ')), bars,
          minFont: Math.min(...sizes), overlaps, overflow, unresolvedColors,
          pageOverflow: document.documentElement.scrollWidth > innerWidth + 1,
          svgHeight: svgRect.height, captionY: cap?.getBoundingClientRect().y,
          controlsBottom: controls?.bottom, documentHeight: document.documentElement.scrollHeight,
          mechanism: { text: texts.map((el) => el.textContent.trim()), bars },
        };
      } catch (error) { return { auditError: error.stack }; } })()`;
      new Function(expression);
      const state = await page.evaluate(expression);
      if (state.auditError) { console.error(state.auditError); throw new Error(state.auditError); }
      check(state.step === 6 && state.phase === target && state.counter === '06 / 08', `identity at phase ${target}: ${state.counter}`);
      check(state.minFont >= 10, `font at phase ${target}: ${state.minFont}`);
      check(state.overlaps.length === 0, `overlaps at phase ${target}: ${JSON.stringify(state.overlaps)}`);
      check(state.overflow.length === 0, `SVG overflow at phase ${target}: ${state.overflow.join(', ')}`);
      check(state.unresolvedColors.length === 0, `unresolved colors at phase ${target}: ${state.unresolvedColors.join(', ')}`);
      check(!state.pageOverflow, `page overflow at phase ${target}`);
      check(state.capLines <= (phone ? 5 : 3), `caption lines at phase ${target}: ${state.capLines}`);
      check(state.aria === state.caption, `ARIA does not match caption at phase ${target}`);
      if (phone) check(state.controlsBottom <= 844, `controls below first screen at phase ${target}: ${state.controlsBottom}`);
      const text = state.text.join('\\n');
      check(!mechanismMissing(text), `batch mechanism missing at phase ${target}`);
      check(!warmupMissing(text), `warmup exclusion missing at phase ${target}`);
      check(!mixedRepeatMissing(text), `mixed-reference repeats missing at phase ${target}`);
      check(!referenceVoiceCountMissing(text), `reference voice count missing at phase ${target}`);
      check(!referenceVoiceGlossMissing(text), `reference voice gloss missing at phase ${target}`);
      check(!wrongMixedWording(text), `incorrect mixed-repeat claim at phase ${target}`);
      check(!kernelGlossMissing(text), `GPU kernel gloss missing at phase ${target}`);
      check(!fifoMissing(text), `FIFO gloss missing at phase ${target}`);
      check(text.includes('batch.md / PR #2271') || text.includes('batch.md and PR #2271') || text.includes('batch.md 与 PR #2271'), `source attribution missing at phase ${target}`);
      check(text.includes('0') && text.includes('6'), `shared axis labels missing at phase ${target}`);
      check(text.includes(phone ? (lang === 'zh' ? '不普遍' : 'not universal') : (lang === 'zh' ? '不是所有 GPU 和负载' : 'not every GPU or workload')), `scope boundary missing at phase ${target}`);
      check(!currentCapMissing(text), `current-main boundary missing at phase ${target}`);
      if (target === 0) check(state.bars.B1 === 0 && state.bars.B8 === 0, `bars started early: ${JSON.stringify(state.bars)}`);
      if (target === 1) check(state.bars.B1 > 0 && state.bars.B8 === 0, `B1 did not grow alone: ${JSON.stringify(state.bars)}`);
      if (target >= 2) check(state.bars.B1 > 0 && state.bars.B8 > state.bars.B1, `B8 did not exceed B1 on one scale: ${JSON.stringify(state.bars)}`);
      if (target === 3) {
        check(text.includes('(5.652 − 4.1) ÷ 4.1 = 37.9%'), 'derived percentage missing');
        check(!deltaMissing(text), 'absolute throughput delta missing');
      }
      const signature = createHash('sha256').update(JSON.stringify(state.mechanism)).digest('hex');
      check(previousSignature === null || signature !== previousSignature, `mechanism did not change at phase ${target}`);
      previousSignature = signature;
      states.push({ ...state, mechanism: undefined, signature });
      writeFileSync(join(out, `s6-${lang}-${width}-${entry}-p${target}.png`), await page.screenshot());
    }
    const negatives = await page.evaluate(`(() => {
      const lines = [...document.querySelectorAll('.viz svg text')];
      const snapshot = () => [...document.querySelectorAll('.viz svg text')].map((el) => el.textContent).join('\\n');
      const clearAll = (predicate) => {
        const matched = lines.filter(predicate);
        const originals = matched.map((el) => el.textContent);
        matched.forEach((el) => { el.textContent = ''; });
        const changed = snapshot();
        matched.forEach((el, index) => { el.textContent = originals[index]; });
        return changed;
      };
      return {
        mechanism: clearAll((el) => el.closest('[data-batch-mechanism="true"]')),
        warmup: clearAll((el) => el.textContent.includes('warmup') || el.textContent.includes('预热')),
        mixed: clearAll((el) => el.textContent.includes('mixed-reference') || el.textContent.includes('混合参考')),
        voices: clearAll((el) => el.textContent.includes('131')),
        gloss: clearAll((el) => el.textContent.includes('reference voice =') || el.textContent.includes('参考声音 =')),
        kernel: clearAll((el) => el.textContent.includes('GPU kernel =') || el.textContent.includes('GPU KERNEL =')),
        fifo: clearAll((el) => el.textContent.includes('FIFO =')),
        current: clearAll((el) => el.textContent.includes('current cap 16') || el.textContent.includes('not the current cap of 16') || el.textContent.includes('当前上限 16') || el.textContent.includes('不是当前主线的上限 16')),
        delta: clearAll((el) => el.textContent.includes('more completed requests each second') || el.textContent.includes('每秒多完成约')),
      };
    })()`);
    negativeControlDetected = mechanismMissing(negatives.mechanism) && warmupMissing(negatives.warmup) && mixedRepeatMissing(negatives.mixed) && referenceVoiceCountMissing(negatives.voices) && referenceVoiceGlossMissing(negatives.gloss) && kernelGlossMissing(negatives.kernel) && fifoMissing(negatives.fifo) && currentCapMissing(negatives.current) && deltaMissing(negatives.delta);
    check(negativeControlDetected, 'stage omission negative controls were not all detected');
    await page.close();
  }
} finally {
  browser.close();
}

const report = { base, mode, lang, entry, width, failures, negativeControlDetected, states };
writeFileSync(join(out, 'report.json'), JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify({ mode, lang, entry, width, states: states.length, failures, negativeControlDetected, report: join(out, 'report.json') }, null, 2));
if (failures.length) throw new Error(`${failures.length} audit failure(s)`);
