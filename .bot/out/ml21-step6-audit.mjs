// ML 21 Step 6 phase, entry, viewport, mask, and layout audit.
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { launch, sleep } from '../../scripts/lib/browser.mjs';

const base = (process.env.BASE || 'http://localhost:4862/learning-sglang').replace(/\/$/, '');
const out = process.env.OUT || '.bot/out/ml21-s6-audit';
const failures = [];
const states = [];
let changedTransitions = 0;
mkdirSync(out, { recursive: true });
const check = (condition, message) => { if (!condition) failures.push(message); };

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
  const visible = (selector) => [...svg.querySelectorAll(selector)].filter((el) => opacity(el) >= 0.9);
  const texts = visible('text').filter((el) => el.textContent.trim() && !el.closest('[aria-hidden="true"]'));
  const boxes = texts.map((el) => ({ el, rect: el.getBoundingClientRect() }));
  const sizes = texts.map((el) => {
    const ctm = el.getScreenCTM();
    return { text: el.textContent.trim(), size: ctm ? parseFloat(getComputedStyle(el).fontSize) * Math.hypot(ctm.b, ctm.d) : 0 };
  });
  const overlaps = [];
  for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) {
    const a = boxes[i].rect, b = boxes[j].rect;
    if (Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1) {
      overlaps.push([boxes[i].el.textContent.trim(), boxes[j].el.textContent.trim()]);
    }
  }
  const svgRect = svg.getBoundingClientRect();
  const overflow = boxes.filter(({ rect }) => rect.left < svgRect.left - 1 || rect.right > svgRect.right + 1)
    .map(({ el, rect }) => ({ text: el.textContent.trim(), by: Math.max(svgRect.left - rect.left, rect.right - svgRect.right) }));
  const values = (selector) => visible(selector).map((el) => el.textContent.trim());
  return {
    step: Number(root.getAttribute('data-animation-step')) + 1,
    phase: Number(root.getAttribute('data-animation-phase')),
    finalPhase: Number(root.getAttribute('data-animation-final-phase')),
    counter: document.querySelector('.counter')?.textContent.trim().replace(/\\s+/g, ' '),
    aria: svg.getAttribute('aria-label'),
    caption: document.querySelector('.caption')?.textContent.trim().replace(/\\s+/g, ' '),
    visibleTexts: texts.map((el) => el.textContent.trim().replace(/\\s+/g, ' ')),
    responses: visible('[data-response-cell]').length,
    attention: values('[data-attention-cell]'),
    raw: values('[data-raw-mask-cell]'),
    final: values('[data-final-mask-cell]'),
    minFont: sizes.length ? Math.min(...sizes.map((item) => item.size)) : 0,
    minFontText: sizes.sort((a, b) => a.size - b.size)[0]?.text || '',
    overlaps, overflow,
    pageOverflow: document.documentElement.scrollWidth > document.documentElement.clientWidth + 1,
  };
})()`;

async function waitFor(page, expression, timeout = 15000) {
  const start = Date.now();
  while (Date.now() - start < timeout) {
    if (await page.evaluate(expression)) return true;
    await sleep(50);
  }
  return false;
}

const browser = await launch({ width: 1440, height: 900 });
try {
  for (const combo of [
    { name: 'en-desktop', lang: 'en', vp: {} },
    { name: 'zh-desktop', lang: 'zh', vp: {} },
    { name: 'zh-390', lang: 'zh', vp: { width: 390, height: 844, mobile: true } },
  ]) {
    for (const entry of ['direct', 'previous']) {
      const page = await browser.tab(combo.vp);
      const url = `${base}/ml-sys/ch/21-agent-loop/?step=${entry === 'direct' ? 6 : 5}`;
      await page.goto(url);
      await page.evaluate(`localStorage.setItem('lang', '${combo.lang}'); localStorage.setItem('deep', '0')`);
      await page.goto(url);
      if (entry === 'previous') {
        check(await waitFor(page, `document.querySelector('.viz')?.getAttribute('data-animation-step') === '4'`), `${combo.name} previous: step 5 did not open`);
        await page.press('ArrowRight');
      }
      check(await waitFor(page, `document.querySelector('.viz')?.getAttribute('data-animation-step') === '5'`), `${combo.name} ${entry}: step 6 did not open`);
      let previousSignature = '';
      for (let phase = 0; phase <= 3; phase++) {
        const reached = await waitFor(page, `document.querySelector('.viz')?.getAttribute('data-animation-phase') === '${phase}'`);
        await sleep(450);
        const state = await page.evaluate(inspect);
        const name = `${combo.name}-${entry}-p${phase}`;
        check(reached && !state.missing, `${name}: phase or viz missing`);
        if (state.missing) continue;
        check(state.step === 6 && state.phase === phase && state.finalPhase === 3 && state.counter === '06 / 06', `${name}: bad identity ${JSON.stringify({ step: state.step, phase: state.phase, final: state.finalPhase, counter: state.counter })}`);
        check(state.aria === state.caption, `${name}: ARIA does not follow the caption`);
        check(state.minFont >= 10, `${name}: minimum font ${state.minFont} on ${state.minFontText}`);
        check(!state.overlaps.length && !state.overflow.length && !state.pageOverflow, `${name}: geometry failed ${JSON.stringify({ overlaps: state.overlaps, overflow: state.overflow, pageOverflow: state.pageOverflow })}`);
        check(state.responses === (phase === 0 ? 9 : 12), `${name}: expected ${phase === 0 ? 9 : 12} response cells, got ${state.responses}`);
        check(state.attention.length === (phase >= 2 ? 12 : 0), `${name}: attention count ${state.attention.length}`);
        check(state.raw.length === (phase >= 2 ? 12 : 0), `${name}: raw mask count ${state.raw.length}`);
        check(state.final.length === (phase === 3 ? 12 : 0), `${name}: final mask count ${state.final.length}`);
        if (phase >= 2) {
          check(state.attention.join(',') === '1,1,1,1,1,1,1,1,1,0,0,0', `${name}: wrong attention ${state.attention}`);
          check(state.raw.join(',') === '1,1,1,0,0,1,1,1,1,p,p,p', `${name}: wrong padded raw mask ${state.raw}`);
          check(state.visibleTexts.some((text) => text.includes('1 = real response') || text.includes('1 = 真实 response')), `${name}: response-attention gloss missing`);
        }
        if (phase === 3) {
          check(state.final.join(',') === '1,1,1,0,0,1,1,1,1,0,0,0', `${name}: wrong final mask ${state.final}`);
          check(state.visibleTexts.some((text) => text.includes('mask 1: 7') || text.includes('mask 1：7')), `${name}: final count summary missing`);
        }
        const signature = JSON.stringify({ responses: state.responses, attention: state.attention, raw: state.raw, final: state.final });
        if (phase > 0) {
          const changed = signature !== previousSignature;
          if (changed) changedTransitions++;
          check(changed, `${name}: mechanism did not change from the previous phase`);
        }
        previousSignature = signature;
        if (phase === 0 || phase === 3) writeFileSync(join(out, `${name}.png`), await page.screenshot());
        states.push({ name, combo: combo.name, entry, ...state });
      }
      await page.close();
    }
  }
} finally {
  browser.close();
}
writeFileSync(join(out, 'report.json'), JSON.stringify({ states, failures }, null, 2) + '\n');
console.log(JSON.stringify({ states: states.length, changedTransitions, minFont: Math.min(...states.map((state) => state.minFont)), failures }, null, 2));
process.exitCode = failures.length ? 1 : 0;
