// Scoped ML 16 stage and deep-drawer matrix for the current lane.
import { mkdirSync, writeFileSync } from 'node:fs';
import { launch, sleep } from '../../scripts/lib/browser.mjs';

const base = process.env.BASE ?? 'http://localhost:4542/learning-sglang/ml-sys/ch/16-engineering-practice/';
const steps = (process.env.STEPS ?? '9').split(',').map(Number);
const outDir = process.env.OUT ?? '.bot/out/ml83-after';
const expectedCaptions = {
  5: {
    en: 'On Hyperbolic, only the backend selection changes among the training inputs. The log keeps commands, not reward curves.',
    zh: 'Hyperbolic 上只有后端选择不同，其他训练输入相同。记录只有命令，没有 reward 曲线。',
  },
  9: {
    en: "Code is one contribution. Docs, translation, reproduction and finding a bug's cause count too.",
    zh: '代码只是一种贡献。文档、翻译、复现和找出 bug 原因也算。',
  },
};
mkdirSync(outDir, { recursive: true });

const STATE = `(() => {
  const root = document.querySelector('[data-animation-step]');
  const svg = document.querySelector('.canvas svg');
  const srect = svg.getBoundingClientRect();
  const texts = [...svg.querySelectorAll('text')].filter((t) => t.textContent.trim());
  const visible = texts.filter((t) => {
    const r = t.getBoundingClientRect();
    const cs = getComputedStyle(t);
    let node = t;
    while (node && node !== svg) {
      if (Number(getComputedStyle(node).opacity) <= 0.05) return false;
      node = node.parentElement;
    }
    return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && Number(cs.opacity) > 0.05;
  });
  let minFont = Infinity;
  const boxes = [];
  const small = [];
  for (const t of visible) {
    const r = t.getBoundingClientRect();
    const m = t.getScreenCTM();
    const font = parseFloat(getComputedStyle(t).fontSize) * Math.hypot(m.a, m.b);
    if (font < minFont) minFont = font;
    if (font < 10) small.push({ text: t.textContent, font });
    boxes.push({ x0: r.x, y0: r.y, x1: r.x + r.width, y1: r.y + r.height, text: t.textContent.slice(0, 60) });
  }
  const out = boxes.filter((b) => b.x0 < srect.x - 1 || b.x1 > srect.x + srect.width + 1);
  const overlaps = [];
  for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) {
    const a = boxes[i], b = boxes[j];
    const ix = Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0);
    const iy = Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0);
    if (ix > 2 && iy > 2) overlaps.push(a.text + ' <> ' + b.text);
  }
  return {
    step: root.getAttribute('data-animation-step'),
    phase: root.getAttribute('data-animation-phase'),
    final: root.getAttribute('data-animation-final-phase'),
    counter: document.querySelector('.counter')?.textContent.replace(/\\s+/g, ' ').trim(),
    caption: document.querySelector('.caption')?.textContent.replace(/\\s+/g, ' ').trim(),
    aria: svg.getAttribute('aria-label'),
    stageText: visible.map((t) => t.textContent),
    visibleTexts: visible.length,
    minFont, small, outOfSvg: out, overlaps,
    pageOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    cards: svg.parentElement.querySelectorAll('[data-card]').length,
    opaqueCards: [...svg.parentElement.querySelectorAll('[data-card]')].filter((g) => Number(getComputedStyle(g).opacity) > 0.95).length,
    redLegend: visible.some((t) => /red\\s*=|红\\s*=/.test(t.textContent)),
    redCards: [...svg.querySelectorAll('[data-card] rect')].filter((rect) => getComputedStyle(rect).stroke.replace(/\\s+/g, '') === 'rgb(220,38,38)').length,
  };
})()`;

const waitPhase = async (page, target, timeout = 30000) => {
  const start = Date.now();
  while (Date.now() - start < timeout) {
    const phase = await page.evaluate(`document.querySelector('[data-animation-step]')?.getAttribute('data-animation-phase')`);
    if (phase === String(target)) return true;
    await sleep(50);
  }
  return false;
};
const waitStep = async (page, target, timeout = 15000) => {
  const start = Date.now();
  while (Date.now() - start < timeout) {
    const step = await page.evaluate(`document.querySelector('[data-animation-step]')?.getAttribute('data-animation-step')`);
    if (step === String(target)) return true;
    await sleep(50);
  }
  return false;
};
const setLang = (page, lang) => page.evaluate(`document.documentElement.dataset.lang = '${lang}'; window.dispatchEvent(new CustomEvent('langchange', { detail: '${lang}' }))`);

const browser = await launch({ port: 9542 });
const stage = [];
const deep = [];
const failures = [];
try {
  for (const step of steps) {
    for (const combo of [
      { name: 'en-desktop', lang: 'en', vp: {} },
      { name: 'zh-desktop', lang: 'zh', vp: {} },
      { name: 'zh-390', lang: 'zh', vp: { width: 390, height: 844, mobile: true } },
    ]) {
      for (const entry of ['direct', 'previous']) {
        if (process.env.STAGE === '0') continue;
        const page = await browser.tab(combo.vp);
        await page.goto(`${base}?step=${entry === 'direct' ? step : step - 1}`);
        await setLang(page, combo.lang);
        if (entry === 'previous') {
          await waitStep(page, step - 2);
          await sleep(300);
          await page.press('ArrowRight');
        }
        const okStep = await waitStep(page, step - 1);
        const ok0 = await waitPhase(page, 0);
        const early = await page.evaluate(STATE);
        writeFileSync(`${outDir}/s${step}-${combo.name}-${entry}-p0.png`, await page.screenshot());
        const finalPhase = Number(early.final);
        const phaseStates = [early];
        let okFinal = true;
        for (let target = 1; target <= finalPhase; target++) {
          const reached = await waitPhase(page, target);
          if (target === finalPhase) {
            okFinal = reached;
            await sleep(600);
          } else {
            await sleep(80);
          }
          phaseStates.push(await page.evaluate(STATE));
        }
        const final = phaseStates[phaseStates.length - 1];
        writeFileSync(`${outDir}/s${step}-${combo.name}-${entry}-p${finalPhase}.png`, await page.screenshot());
        const local = [];
        if (!okStep || !ok0 || !okFinal) local.push('step or phase timeout');
        if (final.step !== String(step - 1)) local.push('wrong step');
        if (final.counter !== `0${step} / 09`) local.push(`counter ${final.counter}`);
        if (final.phase !== String(finalPhase)) local.push('not final phase');
        if (!(final.opaqueCards > early.opaqueCards)) local.push('no mechanism reveal');
        if (final.minFont < 10) local.push(`minFont ${final.minFont}`);
        if (final.outOfSvg.length || final.overlaps.length || final.pageOverflow > 1) local.push('layout');
        if (!final.aria.startsWith(expectedCaptions[step][combo.lang])) local.push('aria does not match caption');
        for (const frame of phaseStates) {
          if (frame.redLegend && frame.redCards === 0) local.push(`phase ${frame.phase}: red legend without rgb(220,38,38) card`);
        }
        if (step === 9 && combo.name !== 'zh-390') {
          const loop = final.small.find((item) => item.text.includes('loops') || item.text.includes('循环'));
          if (loop) local.push(`loop font ${loop.font}`);
        }
        if (step === 5) {
          const joined = final.stageText.join(' ');
          for (const required of ['Hyperbolic', 'train_batch_size 32', '100,000']) if (!joined.includes(required)) local.push(`missing ${required}`);
          if (!joined.includes('rlhf-sglang')) local.push('missing shared rlhf-sglang environment');
          if (joined.includes('no backend winner') || joined.includes('不评后端')) local.push('unsupported backend outcome');
          if (joined.includes('loops ·') || joined.includes('循环 ·')) local.push('held-reveal step has a loops badge');
          if (combo.lang === 'en' && !joined.includes('red = current')) local.push('missing red current-card legend');
          if (combo.lang === 'zh' && !joined.includes('红 = 当前卡')) local.push('missing red current-card legend');
          if (combo.lang === 'en' && !joined.includes(combo.name === 'zh-390' ? '32 / batch' : '32 prompts per training batch')) local.push('missing batch definition');
          if (combo.lang === 'zh' && !joined.includes(combo.name === 'zh-390' ? '每批 32 条' : '每个训练 batch 32 条 prompt')) local.push('missing batch definition');
        }
        stage.push({ step, combo: combo.name, entry, early: { phase: early.phase, opaqueCards: early.opaqueCards }, phases: phaseStates.map((frame) => ({ phase: frame.phase, redLegend: frame.redLegend, redCards: frame.redCards })), final, failures: local });
        failures.push(...local.map((failure) => `s${step} ${combo.name} ${entry}: ${failure}`));
        writeFileSync(`${outDir}/partial-stage.json`, JSON.stringify(stage, null, 2));
        console.log(`stage s${step} ${combo.name} ${entry}: ${local.length ? local.join(', ') : 'PASS'}`);
        await page.close();
      }
    }
    for (const lang of ['en', 'zh']) {
      for (const width of [1440, 360, 390, 430]) {
        if (process.env.DEEP === '0') continue;
        const page = await browser.tab(width === 1440 ? {} : { width, height: 844, mobile: true });
        await page.goto(`${base}?step=${step}`);
        await setLang(page, lang);
        await waitStep(page, step - 1);
        const finalPhase = Number(await page.evaluate(`document.querySelector('[data-animation-step]')?.getAttribute('data-animation-final-phase')`));
        await waitPhase(page, finalPhase);
        await page.evaluate(`document.querySelector('button.deep')?.click()`);
        await sleep(350);
        const state = await page.evaluate(`(() => {
          const panel = document.querySelector('#deep-panel');
          const body = document.querySelector('.deep-body');
          const launcher = document.querySelector('button.deep');
          return {
            expanded: launcher?.getAttribute('aria-expanded'), open: panel?.open,
            focusInside: panel?.contains(document.activeElement),
            bodyOverflow: body.scrollWidth - body.clientWidth,
            pageOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
            text: body.innerText,
            katexOverflow: [...body.querySelectorAll('.katex-display')].map((e) => Math.max(0, e.scrollWidth - e.clientWidth)),
            tableOverflow: [...body.querySelectorAll('table')].map((e) => { const r = e.getBoundingClientRect(), b = body.getBoundingClientRect(); return Math.max(0, r.right - b.right, b.left - r.left); }),
          };
        })()`);
        writeFileSync(`${outDir}/s${step}-${lang}-${width}-deep.png`, await page.screenshot());
        const local = [];
        if (state.expanded !== 'true' || !state.open || !state.focusInside) local.push('drawer or focus did not open');
        if (state.bodyOverflow > 1 || state.pageOverflow > 1) local.push('deep overflow');
        if (state.katexOverflow.some((value) => value > 1) || state.tableOverflow.some((value) => value > 1)) local.push('math or table overflow');
        if (step === 5) {
          for (const required of ['Hyperbolic', '1023–1142']) if (!state.text.includes(required)) local.push(`deep missing ${required}`);
          if (!state.text.includes('train_batch_size 32')) local.push('deep missing train_batch_size 32');
          if (!state.text.includes('172.27.13.23')) local.push('deep missing shared environment evidence');
          if (state.text.includes('no backend winner') || state.text.includes('不评后端')) local.push('deep has unsupported backend outcome');
          if (!state.text.includes('not drawn') && !state.text.includes('本步未画')) local.push('deep does not mark off-stage setup');
        }
        await page.press('Escape');
        await sleep(150);
        const closed = await page.evaluate(`({ open: document.querySelector('#deep-panel')?.open, focus: document.activeElement === document.querySelector('button.deep') })`);
        if (closed.open || !closed.focus) local.push('Escape or focus return failed');
        deep.push({ step, lang, width, state, closed, failures: local });
        failures.push(...local.map((failure) => `s${step} ${lang} ${width} deep: ${failure}`));
        writeFileSync(`${outDir}/partial-deep.json`, JSON.stringify(deep, null, 2));
        console.log(`deep s${step} ${lang} ${width}: ${local.length ? local.join(', ') : 'PASS'}`);
        await page.close();
      }
    }
  }
} finally {
  await browser.close();
}
const report = { stage, deep, failures };
writeFileSync(`${outDir}/report.json`, JSON.stringify(report, null, 2));
console.log(JSON.stringify({ stageEntries: stage.length, phaseStates: stage.reduce((sum, r) => sum + r.phases.length, 0), deepStates: deep.length, minFont: Math.min(...stage.map((r) => r.final.minFont)), failures }, null, 2));
process.exitCode = failures.length ? 1 : 0;
