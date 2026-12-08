// Voxt-33 review: capture the six changed Ch.11 deep-dive steps at phone width,
// then a local image cold read with Ollama qwen2.5vl:7b. Raw answers are saved.
// The author's readability notes come from these answers plus the deep text;
// this is a 7B proxy reader, not a child or human cold read.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { launch, sleep } from '../../scripts/lib/browser.mjs';

const base = (process.env.BASE || 'http://localhost:4832/learning-sglang').replace(/\/$/, '');
const dir = '.bot/out/voxt33-deep-vlm';
mkdirSync(dir, { recursive: true });

const browser = await launch({ width: 390, height: 844 });
const captures = {};
const langs = (process.env.LANGS || 'en,zh').split(',');
const steps = (process.env.STEPS || '1,2,3,4,5,6').split(',').map(Number);
try {
  for (const lang of langs) {
    const page = await browser.tab({ width: 390, height: 844, mobile: true });
    await page.goto(`${base}/voxt/ch/models-and-app-updates/?step=1`);
    await page.evaluate(`localStorage.setItem('lang', ${JSON.stringify(lang)})`);
    for (const s of steps) {
      await page.goto(`${base}/voxt/ch/models-and-app-updates/?step=${s}`);
      await sleep(900);
      const ready = await page.evaluate(`(() => {
        const btn = document.querySelector('button.deep');
        if (!btn) return false;
        if (btn.getAttribute('aria-expanded') !== 'true') btn.click();
        return true;
      })()`);
      if (!ready) throw new Error(`no deep button s${s}`);
      await sleep(700);
      const scrolled = await page.evaluate(`(() => {
        const h = [...document.querySelectorAll('.deep-body h3')].find((e) => /Formula|公式/.test(e.textContent));
        if (!h) return false;
        h.scrollIntoView({ block: 'start' });
        const panel = document.querySelector('#deep-panel');
        return panel && panel.hasAttribute('open') && panel.contains(document.activeElement);
      })()`);
      if (!scrolled) throw new Error(`no formula section or drawer focus s${s} ${lang}`);
      await sleep(400);
      const name = `${dir}/ch11-${lang}-s${s}.png`;
      writeFileSync(name, await page.screenshot());
      captures[`${lang}-s${s}`] = name;
    }
    await page.close();
  }
} finally {
  await browser.close();
}

const b64 = (p) => readFileSync(p).toString('base64');
const ask = async (images, prompt) => {
  const res = await fetch('http://127.0.0.1:11434/api/generate', {
    method: 'POST',
    body: JSON.stringify({ model: 'qwen2.5vl:7b', prompt, images, stream: false, options: { temperature: 0 } }),
  });
  if (!res.ok) throw new Error(`ollama ${res.status}`);
  return (await res.json()).response.trim();
};

const out = { captures, model: 'qwen2.5vl:7b', note: '390 px phone, deep panel open, scrolled to the Formula section; 7B proxy reader, not a human/child cold read.', answers: {} };
for (const key of Object.keys(captures)) {
  out.answers[key] = await ask([b64(captures[key])],
    'This is a phone screenshot of a tutorial deep-dive panel. The visible section is a formula or a table. ' +
    '(1) In one sentence a 12-year-old would say, what does it tell you? ' +
    '(2) Is any line, symbol or number cut off at the left or right edge, or does a horizontal scrollbar appear? ' +
    'Only describe what you can actually see.');
}
writeFileSync(`${dir}/coldread.json`, JSON.stringify(out, null, 2));
console.log(JSON.stringify(out.answers, null, 2));
