// ML-103: every ML 21 phase, entry, footnote CTM, and drawer layout audit.
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { launch, sleep } from '../../scripts/lib/browser.mjs';

const base = (process.env.BASE || 'http://localhost:4863/learning-sglang').replace(/\/$/, '');
const out = process.env.OUT || '.bot/out/ml103-footnote-audit';
const steps = (process.env.STEPS || '1,2,3,4,5,6').split(',').map(Number);
const phaseCounts = [7, 5, 6, 7, 6, 5];
const finalOnly = process.env.FINAL_ONLY === '1';
const screenshots = process.env.SCREENSHOTS !== '0';
const allText = process.env.ALL_TEXT === '1';
const desktop = { width: Number(process.env.DESKTOP_WIDTH) || 1440, height: Number(process.env.DESKTOP_HEIGHT) || 900 };
const states = [];
const deepStates = [];
const failures = [];
let changedTransitions = 0;
mkdirSync(out, { recursive: true });
const check = (condition, message) => { if (!condition) failures.push(message); };
const chapterUrl = `${base}/ml-sys/ch/21-agent-loop/`;

const inspect = `(() => {
  const root = document.querySelector('.viz');
  const svg = root?.querySelector('svg');
  if (!root || !svg) return { missing: true };
  const opacity = (el) => {
    let value = 1;
    for (let node = el; node && node !== svg; node = node.parentElement) {
      const style = getComputedStyle(node);
      if (style.display === 'none' || style.visibility === 'hidden') return 0;
      value *= Number(style.opacity);
    }
    return value;
  };
  const texts = [...svg.querySelectorAll('text')].filter((el) => el.textContent.trim() && opacity(el) >= 0.9 && !el.closest('[aria-hidden="true"]'));
  const boxes = texts.map((el) => ({ el, rect: el.getBoundingClientRect() }));
  const sizes = texts.map((el) => {
    const ctm = el.getScreenCTM();
    return { text: el.textContent.trim(), size: ctm ? parseFloat(getComputedStyle(el).fontSize) * Math.hypot(ctm.b, ctm.d) : 0 };
  });
  const footnote = svg.querySelector('.footnote');
  const footCtm = footnote?.getScreenCTM();
  const overlaps = [];
  for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) {
    const a = boxes[i].rect, b = boxes[j].rect;
    if (Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1) overlaps.push([boxes[i].el.textContent.trim(), boxes[j].el.textContent.trim()]);
  }
  const svgRect = svg.getBoundingClientRect();
  const overflow = boxes.filter(({ rect }) => rect.left < svgRect.left - 1 || rect.right > svgRect.right + 1).map(({ el, rect }) => ({ text: el.textContent.trim(), by: Math.max(svgRect.left - rect.left, rect.right - svgRect.right) }));
  const caption = document.querySelector('.caption');
  return {
    step: Number(root.getAttribute('data-animation-step')) + 1,
    viewport: [window.innerWidth, window.innerHeight],
    phase: Number(root.getAttribute('data-animation-phase')),
    finalPhase: Number(root.getAttribute('data-animation-final-phase')),
    counter: document.querySelector('.counter')?.textContent.trim().replace(/\\s+/g, ' '),
    aria: svg.getAttribute('aria-label') || '',
    caption: caption?.textContent.trim().replace(/\\s+/g, ' ') || '',
    captionClipped: caption ? caption.scrollHeight > caption.clientHeight + 1 : true,
    texts: texts.map((el) => el.textContent.trim().replace(/\\s+/g, ' ')),
    minFont: sizes.length ? Math.min(...sizes.map((item) => item.size)) : 0,
    minFontText: sizes.sort((a, b) => a.size - b.size)[0]?.text || '',
    footnoteSize: footCtm ? parseFloat(getComputedStyle(footnote).fontSize) * Math.hypot(footCtm.b, footCtm.d) : 0,
    footnoteText: footnote?.textContent.trim() || '',
    overlaps, overflow,
    pageOverflow: document.documentElement.scrollWidth > document.documentElement.clientWidth + 1,
  };
})()`;

async function waitFor(page, expression, timeout = 20000) {
  const start = Date.now();
  while (Date.now() - start < timeout) {
    if (await page.evaluate(expression)) return true;
    await sleep(50);
  }
  return false;
}

async function openStep(page, step, lang, entry) {
  const previousChapter = entry === 'previous' && step === 1;
  const target = previousChapter ? `${base}/ml-sys/ch/20-variable-length-gae/?step=8` : `${chapterUrl}?step=${entry === 'direct' ? step : step - 1}`;
  await page.goto(target);
  await page.evaluate(`localStorage.setItem('lang', '${lang}'); localStorage.setItem('deep', '0')`);
  await page.goto(target);
  if (previousChapter) {
    await waitFor(page, `document.querySelector('a.chapter.next')`);
    await page.evaluate(`document.querySelector('a.chapter.next')?.click()`);
  } else if (entry === 'previous') {
    await waitFor(page, `document.querySelector('.viz')?.getAttribute('data-animation-step') === '${step - 2}'`);
    await sleep(500);
    await page.press('ArrowRight');
  }
  return waitFor(page, `document.querySelector('.viz')?.getAttribute('data-animation-step') === '${step - 1}'`);
}

const browser = await launch({ width: 1440, height: 900 });
try {
  for (const step of steps) {
    const finalPhase = phaseCounts[step - 1] - 1;
    for (const combo of [
      { name: 'en-desktop', lang: 'en', vp: desktop },
      { name: 'zh-desktop', lang: 'zh', vp: desktop },
      { name: 'zh-390', lang: 'zh', vp: { width: 390, height: 844, mobile: true } },
    ]) for (const entry of ['direct', 'previous']) {
      const page = await browser.tab(combo.vp);
      check(await openStep(page, step, combo.lang, entry), `s${step} ${combo.name} ${entry}: step did not open`);
      let previous = '';
      for (let phase = finalOnly ? finalPhase : 0; phase <= finalPhase; phase++) {
        const reached = await waitFor(page, `document.querySelector('.viz')?.getAttribute('data-animation-phase') === '${phase}'`);
        await sleep(450);
        const state = await page.evaluate(inspect);
        const name = `s${step}-${combo.name}-${entry}-p${phase}`;
        check(reached && !state.missing, `${name}: phase or viz missing`);
        if (state.missing) continue;
        check(state.step === step && state.phase === phase && state.finalPhase === finalPhase && state.counter === `${String(step).padStart(2, '0')} / 06`, `${name}: wrong identity ${JSON.stringify({ step: state.step, phase: state.phase, final: state.finalPhase, counter: state.counter })}`);
        check(state.aria === state.caption && !state.captionClipped, `${name}: ARIA or caption failed`);
        check(state.footnoteSize >= 10, `${name}: footnote ${state.footnoteSize} on ${state.footnoteText}`);
        if (allText) check(state.minFont >= 10, `${name}: text ${state.minFont} on ${state.minFontText}`);
        check(!state.overlaps.length && !state.overflow.length && !state.pageOverflow, `${name}: geometry failed ${JSON.stringify({ overlaps: state.overlaps, overflow: state.overflow, pageOverflow: state.pageOverflow })}`);
        const signature = JSON.stringify(state.texts);
        if (phase > 0) {
          const changed = signature !== previous;
          if (changed) changedTransitions++;
          check(changed, `${name}: mechanism did not change`);
        }
        previous = signature;
        if (screenshots && (phase === 0 || phase === finalPhase)) writeFileSync(join(out, `${name}.png`), await page.screenshot());
        states.push({ name, combo: combo.name, entry, ...state });
      }
      await page.close();
    }

    if (process.env.DEEP !== '0') for (const lang of ['en', 'zh']) for (const width of [1440, 360, 390, 430]) {
      const page = await browser.tab(width === 1440 ? {} : { width, height: 844, mobile: true });
      check(await openStep(page, step, lang, 'direct'), `s${step} ${lang}-${width}-deep: step did not open`);
      await waitFor(page, `document.querySelector('.viz')?.getAttribute('data-animation-phase') === '${finalPhase}'`);
      await sleep(450);
      await page.evaluate(`document.querySelector('button.deep')?.click()`);
      await sleep(500);
      const state = await page.evaluate(`(() => {
        const body = document.querySelector('.deep-body');
        const panel = document.querySelector('#deep-panel');
        const stage = ${inspect};
        return {
          expanded: document.querySelector('button.deep')?.getAttribute('aria-expanded'),
          open: panel?.open,
          focusInside: panel?.contains(document.activeElement),
          text: body?.innerText || '',
          bodyOverflow: body ? body.scrollWidth - body.clientWidth : null,
          pageOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
          katexOverflow: body ? [...body.querySelectorAll('.katex-display')].map((el) => Math.max(0, el.scrollWidth - el.clientWidth)) : [],
          tableOverflow: body ? [...body.querySelectorAll('table')].map((el) => { const r = el.getBoundingClientRect(), b = body.getBoundingClientRect(); return Math.max(0, r.right - b.right, b.left - r.left); }) : [],
          stageMinFont: stage.minFont,
          stageMinFontText: stage.minFontText,
          stageFootnoteSize: stage.footnoteSize,
          stageFootnoteText: stage.footnoteText,
        };
      })()`);
      const name = `s${step}-${lang}-${width}-deep`;
      check(state.expanded === 'true' && state.open && state.focusInside, `${name}: drawer or focus did not open`);
      check(state.bodyOverflow <= 1 && state.pageOverflow <= 1, `${name}: body/page overflow ${state.bodyOverflow}/${state.pageOverflow}`);
      check(state.katexOverflow.every((value) => value <= 1) && state.tableOverflow.every((value) => value <= 1), `${name}: KaTeX or table overflow`);
      check(state.stageFootnoteSize >= 10, `${name}: drawer-open footnote ${state.stageFootnoteSize} on ${state.stageFootnoteText}`);
      if (allText && width === 1440) check(state.stageMinFont >= 10, `${name}: drawer-open text ${state.stageMinFont} on ${state.stageMinFontText}`);
      if (screenshots) writeFileSync(join(out, `${name}.png`), await page.screenshot());
      await page.press('Escape');
      await sleep(150);
      const closed = await page.evaluate(`({ open: document.querySelector('#deep-panel')?.open, focus: document.activeElement === document.querySelector('button.deep') })`);
      check(!closed.open && closed.focus, `${name}: Escape or focus return failed`);
      deepStates.push({ name, ...state, closed });
      await page.close();
    }
  }
} finally {
  browser.close();
}
writeFileSync(join(out, 'report.json'), JSON.stringify({ states, deepStates, changedTransitions, failures }, null, 2) + '\n');
console.log(JSON.stringify({ stageStates: states.length, changedTransitions, deepStates: deepStates.length, minStageFont: Math.min(...states.map((state) => state.minFont)), minFootnote: Math.min(...states.map((state) => state.footnoteSize)), minDrawerOpenFootnote: Math.min(...deepStates.map((state) => state.stageFootnoteSize)), failures }, null, 2));
process.exitCode = failures.length ? 1 : 0;
