// Screenshot the new "What this chapter leaves out" prose block on Voxt ch1, EN and ZH.
import { launch, sleep } from '../../../scripts/lib/browser.mjs';
import { writeFileSync, mkdirSync } from 'node:fs';

const out = new URL('./', import.meta.url).pathname;
mkdirSync(out, { recursive: true });
const base = process.argv[2] ?? 'http://localhost:4352/learning-sglang';

const browser = await launch({ port: 0, width: 1440, height: 1400 });
for (const [name, url, summary] of [
  ['ch1-leaves-out-en', `${base}/voxt/ch/one-dictation/`, 'What this chapter leaves out, and why'],
  ['ch1-leaves-out-zh', `${base}/voxt/ch/one-dictation/?lang=zh`, '本章少讲了什么，为什么'],
]) {
  const tab = await browser.tab();
  await tab.goto(url);
  await sleep(2500);
  const found = await tab.evaluate(`(() => {
    const sums = [...document.querySelectorAll('details summary')];
    const s = sums.find((x) => x.textContent.trim().startsWith(${JSON.stringify(summary)}));
    if (!s) return 'missing';
    s.parentElement.open = true;
    s.scrollIntoView({ block: 'start' });
    return 'ok';
  })()`);
  await sleep(600);
  const png = await tab.screenshot();
  writeFileSync(`${out}${name}.png`, png);
  console.log(name, found, png.length);
  await tab.close();
}
await browser.close();
