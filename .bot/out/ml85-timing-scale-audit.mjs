// Verify ML-85: cumulative ITL values may share fixed connector lengths only with a visible not-to-scale note.
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { launch, sleep } from '../../scripts/lib/browser.mjs';

const base = (process.env.BASE || 'http://localhost:4532/learning-sglang').replace(/\/$/, '');
const out = process.env.OUT || '.bot/out/ml85-timing-scale-audit';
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
      if (root?.getAttribute('data-animation-step') === '8' && root?.getAttribute('data-animation-phase') === '${phase}') return resolve(true);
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
      const start = entry === 'direct' ? 9 : 8;
      const url = `${base}/ml-sys/ch/05-distributed-serving/?step=${start}&deep=0`;
      await page.goto(url);
      await page.evaluate(`localStorage.setItem('lang', '${view.lang}'); localStorage.setItem('deep', '0')`);
      await page.goto(url);
      await sleep(700);
      if (entry === 'previous') await page.press('ArrowRight');
      let previousSignature = '';
      for (let phase = 0; phase < 6; phase++) {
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
            if (Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1) {
              overlaps.push([boxes[i].text, boxes[j].text]);
            }
          }
          const svgRect = svg.getBoundingClientRect();
          const sizes = texts.map((el) => {
            const ctm = el.getScreenCTM();
            return ctm ? parseFloat(getComputedStyle(el).fontSize) * Math.hypot(ctm.b, ctm.d) : 0;
          });
          const connectors = [...svg.querySelectorAll('line[marker-end="url(#serve-arrow-blue)"]')].filter(visible).map((line) => ({
            x1: Number(line.getAttribute('x1')), x2: Number(line.getAttribute('x2')),
            y1: Number(line.getAttribute('y1')), y2: Number(line.getAttribute('y2')),
          }));
          return {
            step: Number(root.getAttribute('data-animation-step')) + 1,
            phase: Number(root.getAttribute('data-animation-phase')),
            finalPhase: Number(root.getAttribute('data-animation-final-phase')),
            counter: document.querySelector('.counter')?.textContent.trim().replace(/\\s+/g, ' '),
            aria: svg.getAttribute('aria-label'),
            text: texts.map((el) => el.textContent.trim().replace(/\\s+/g, ' ')).join(' '),
            connectors,
            minFont: Math.min(...sizes),
            overlaps,
            svgOverflow: boxes.filter(({ rect }) => rect.left < svgRect.left - 1 || rect.right > svgRect.right + 1).map(({ text }) => text),
            pageOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
          };
        })()`);
        const name = `s9-${view.lang}-${view.width}-${entry}-p${phase}`;
        const desktop = view.width === 1440;
        const connector = state.connectors.find((line) => desktop ? line.x1 === 450 : line.y1 === 259);
        const length = connector ? Math.abs(desktop ? connector.x2 - connector.x1 : connector.y2 - connector.y1) : null;
        const arrivalIndex = Math.min(Math.max(phase - 1, 0), 3);
        const gaps = [0, 25, 45, 75][arrivalIndex];
        if (phase >= 2) {
          check(state.text.includes(`${arrivalIndex} ITL`) && state.text.includes(`+${gaps} ms`), `${name}: missing ${arrivalIndex} ITL +${gaps} ms`);
          check(length === (desktop ? 40 : 44), `${name}: connector length ${length}`);
        }
        check(state.text.includes('not to scale') || state.text.includes('不按比例'), `${name}: not-to-scale note missing`);
        check(state.step === 9 && state.phase === phase && state.finalPhase === 5 && state.counter === '09 / 10', `${name}: wrong identity ${JSON.stringify({ step: state.step, phase: state.phase, expectedPhase: phase, finalPhase: state.finalPhase, counter: state.counter })}`);
        check(state.aria?.includes('TTFT'), `${name}: stale accessible name`);
        check(state.minFont >= 10, `${name}: visible font ${state.minFont}`);
        check(state.overlaps.length === 0 && state.svgOverflow.length === 0 && state.pageOverflow <= 1, `${name}: layout ${JSON.stringify({ overlaps: state.overlaps, svgOverflow: state.svgOverflow, pageOverflow: state.pageOverflow })}`);
        const signature = JSON.stringify({ text: state.text, connectors: state.connectors });
        if (phase > 0) check(signature !== previousSignature, `${name}: mechanism state did not change`);
        previousSignature = signature;
        writeFileSync(join(out, `${name}.png`), await page.screenshot());
        states.push({ name, step: state.step, counter: state.counter, finalPhase: state.finalPhase, aria: state.aria, text: state.text, signature, phase: state.phase, arrivalIndex, cumulativeMs: phase >= 2 ? gaps : null, connectorLength: length, minFont: state.minFont, overlaps: state.overlaps, svgOverflow: state.svgOverflow, pageOverflow: state.pageOverflow });
      }
      await page.close();
    }
  }
} finally {
  browser?.close();
}

const report = { failures, stateCount: states.length, states };
writeFileSync(join(out, 'report.json'), JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify({ failures, stateCount: states.length, report: join(out, 'report.json') }, null, 2));
if (failures.length || states.length !== 36) process.exit(1);
