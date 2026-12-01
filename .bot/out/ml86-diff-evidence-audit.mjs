// Verify ML-86: the stage must show the real/fake Diff evidence behind its rounding-loss claim.
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { launch, sleep } from '../../scripts/lib/browser.mjs';

const base = (process.env.BASE || 'http://localhost:4532/learning-sglang').replace(/\/$/, '');
const out = process.env.OUT || '.bot/out/ml86-after';
mkdirSync(out, { recursive: true });
const states = [];
const failures = [];
const check = (condition, message) => { if (!condition) failures.push(message); };
let browser;

async function waitPhase(page, phase) {
  await page.evaluate(`new Promise((resolve, reject) => {
    const deadline = Date.now() + 15000;
    const poll = () => {
      const root = document.querySelector('.viz');
      if (root?.getAttribute('data-animation-step') === '6' && root?.getAttribute('data-animation-phase') === '${phase}') return resolve(true);
      if (Date.now() > deadline) return reject(new Error('phase ${phase} wait timed out'));
      setTimeout(poll, 30);
    };
    poll();
  })`);
}

try {
  browser = await launch({ width: 1440, height: 900 });
  for (const view of [
    { lang: 'en', width: 1440, height: 900, mobile: false },
    { lang: 'zh', width: 1440, height: 900, mobile: false },
    { lang: 'zh', width: 390, height: 844, mobile: true },
  ]) {
    for (const entry of ['direct', 'previous']) {
      const page = await browser.tab({ width: view.width, height: view.height, mobile: view.mobile });
      const start = entry === 'direct' ? 7 : 6;
      const url = `${base}/ml-sys/ch/09-fp8-rollout-training/?step=${start}&deep=0`;
      await page.goto(url);
      await page.evaluate(`localStorage.setItem('lang', '${view.lang}'); localStorage.setItem('deep', '0')`);
      await page.goto(url);
      await sleep(700);
      if (entry === 'previous') await page.press('ArrowRight');
      let previousSignature = '';
      for (let phase = 0; phase < 4; phase++) {
        await waitPhase(page, phase);
        const state = await page.evaluate(`(() => {
          const root = document.querySelector('.viz');
          const svg = root.querySelector('svg');
          const visible = (el) => {
            let opacity = 1;
            for (let node = el; node && node !== svg; node = node.parentElement) {
              const style = getComputedStyle(node);
              if (style.display === 'none' || style.visibility === 'hidden') return false;
              opacity *= Number(style.opacity);
            }
            return opacity >= 0.9;
          };
          const texts = [...svg.querySelectorAll('text')].filter((el) => el.textContent.trim() && visible(el));
          const boxes = texts.map((el) => ({ text: el.textContent.trim().replace(/\\s+/g, ' '), rect: el.getBoundingClientRect() }));
          const overlaps = [];
          for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) {
            const a = boxes[i].rect, b = boxes[j].rect;
            if (Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1) overlaps.push([boxes[i].text, boxes[j].text]);
          }
          const svgRect = svg.getBoundingClientRect();
          const sizes = texts.map((el) => {
            const ctm = el.getScreenCTM();
            return ctm ? parseFloat(getComputedStyle(el).fontSize) * Math.hypot(ctm.b, ctm.d) : 0;
          });
          const shapes = [...svg.querySelectorAll('rect,line,path')].filter((el) => !el.closest('defs,marker,[aria-hidden="true"]') && visible(el));
          return {
            step: Number(root.getAttribute('data-animation-step')) + 1,
            phase: Number(root.getAttribute('data-animation-phase')),
            finalPhase: Number(root.getAttribute('data-animation-final-phase')),
            counter: document.querySelector('.counter')?.textContent.trim().replace(/\\s+/g, ' '),
            aria: svg.getAttribute('aria-label'),
            text: texts.map((el) => el.textContent.trim().replace(/\\s+/g, ' ')).join(' '),
            shapeCount: shapes.length,
            minFont: Math.min(...sizes),
            overlaps,
            svgOverflow: boxes.filter(({ rect }) => rect.left < svgRect.left - 1 || rect.right > svgRect.right + 1).map(({ text }) => text),
            pageOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
          };
        })()`);
        const name = `s7-${view.lang}-${view.width}-${entry}-p${phase}`;
        check(state.step === 7 && state.phase === phase && state.finalPhase === 3 && state.counter === '07 / 08', `${name}: wrong identity ${JSON.stringify({ step: state.step, phase: state.phase, finalPhase: state.finalPhase, counter: state.counter })}`);
        check(state.aria?.includes(view.lang === 'zh' ? '真实与模拟' : 'Real and fake'), `${name}: stale accessible name`);
        check(state.minFont >= 10, `${name}: visible font ${state.minFont}`);
        check(state.overlaps.length === 0 && state.svgOverflow.length === 0 && state.pageOverflow <= 1, `${name}: layout ${JSON.stringify({ overlaps: state.overlaps, svgOverflow: state.svgOverflow, pageOverflow: state.pageOverflow })}`);
        if (phase === 3) {
          check(state.text.includes('Diff =') && (state.text.includes('unit not specified') || state.text.includes('单位未说明')), `${name}: Diff boundary missing`);
          if (view.lang === 'en') {
            check(/BASELINE ↔ FAKE[^]*high Diff/.test(state.text), `${name}: high baseline/fake series missing`);
            check(/REAL ↔ FAKE[^]*low Diff/.test(state.text), `${name}: low real/fake series missing`);
            check(!state.text.includes('reported: rounding loss dominates'), `${name}: unsupported standalone dominance remains`);
          } else {
            check(/BASELINE ↔ FAKE[^]*高 Diff/.test(state.text), `${name}: high baseline/fake series missing`);
            check(/REAL ↔ FAKE[^]*低 Diff/.test(state.text), `${name}: low real/fake series missing`);
            check(!state.text.includes('文章结果：舍入损失为主'), `${name}: unsupported standalone dominance remains`);
          }
          check(state.text.includes('100×'), `${name}: two-orders comparison missing`);
        }
        const signature = JSON.stringify({ text: state.text, shapeCount: state.shapeCount });
        if (phase > 0) check(signature !== previousSignature, `${name}: mechanism state did not change`);
        previousSignature = signature;
        writeFileSync(join(out, `${name}.png`), await page.screenshot());
        states.push({ name, phase: state.phase, minFont: state.minFont, text: state.text, overlaps: state.overlaps, svgOverflow: state.svgOverflow, pageOverflow: state.pageOverflow });
      }
      await page.close();
    }
  }
} finally {
  browser?.close();
}

writeFileSync(join(out, 'report.json'), JSON.stringify({ failures, stateCount: states.length, states }, null, 2) + '\n');
console.log(JSON.stringify({ failures, stateCount: states.length, report: join(out, 'report.json') }, null, 2));
if (failures.length || states.length !== 24) process.exit(1);
