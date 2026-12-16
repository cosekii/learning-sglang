import { launch, sleep } from '../../scripts/lib/browser.mjs';
const base = process.env.BASE || 'http://localhost:4325/learning-sglang';
const b = await launch({ port: 0, width: 1440, height: 900 });
const tab = await b.tab();
await tab.goto(`${base}/voxt/ch/microphone-to-voice-frames/?step=1`);
await sleep(2500);
const r = await tab.evaluate(`JSON.stringify({
  counter: document.querySelector('.counter')?.textContent ?? null,
  step: document.querySelector('figure.viz')?.dataset.animationStep ?? null,
  phase: document.querySelector('figure.viz')?.dataset.animationPhase ?? null,
  title: document.querySelector('svg .title')?.textContent ?? null,
  err: window.__lastError ?? null
})`);
console.log('state', r);
await tab.close();
await b.close();
