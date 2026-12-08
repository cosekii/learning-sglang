// Voxt-33 whole-step cold read. For each changed Ch.11 step at phone width:
//   - assert hydration: the .counter reads N / 6 and the viz exposes step N,
//   - shot A: the whole page (stage + caption + controls), drawer closed,
//   - shot B: the deep panel open, scrolled to the "In words" paragraph,
//   - recheck counter, aria-expanded and #deep-title == step N immediately before each shot,
// then ask a non-leading reader (Ollama qwen2.5vl:7b) and keep the raw answers.
// Scope is declared per EVAL 181. This is a 7B proxy reader, not a human/child.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { launch, sleep } from '../../scripts/lib/browser.mjs';

const base = (process.env.BASE || 'http://localhost:4832/learning-sglang').replace(/\/$/, '');
const dir = '.bot/out/voxt33-whole';
mkdirSync(dir, { recursive: true });
const langs = (process.env.LANGS || 'en,zh').split(',');
const steps = (process.env.STEPS || '1,2,3,4,5,6').split(',').map(Number);

const questions = {
  1: 'how many files make up the model, and about how many times bigger is the model than the app?',
  2: 'what does the long commit in the folder name fix, and what does each file hash check?',
  3: "how is a download job's total size worked out, and what share of it is the VAD?",
  4: 'when does an unused server get a stop request, and when is there no idle stop?',
  5: 'what has to happen for an in-app update to count as done? if only the bundle is replaced, is the update done?',
  6: 'what finishes each of these: a download, a delete, an unload, and an in-app update?',
};

const identity = (s, n) => `(() => {
  const want = String(${s}).padStart(2, '0');
  const counter = document.querySelector('.counter');
  const counterText = counter ? counter.textContent.replace(/\\s+/g, ' ').trim() : null;
  const counterOk = !!counterText && counterText.startsWith(want + ' /');
  const viz = document.querySelector('.viz');
  const vizStep = viz ? Number(viz.getAttribute('data-animation-step')) : null;
  const vizOk = vizStep === ${s} - 1;
  const btn = document.querySelector('button.deep');
  const panel = document.querySelector('#deep-panel');
  const title = document.querySelector('#deep-title');
  const deepOk = !!btn && btn.getAttribute('aria-expanded') === 'true' && !!panel && panel.hasAttribute('open') && panel.contains(document.activeElement);
  const titleOk = !!title && /${s} ?\\/ ?${n}|step ${s} of ${n}/i.test(title.textContent);
  return { counterText, counterOk, vizStep, vizOk, deepOk, titleText: title ? title.textContent.trim() : null, titleOk };
})()`;

const browser = await launch({ width: 390, height: 844 });
const captures = {};
const checks = {};
try {
  for (const lang of langs) {
    const page = await browser.tab({ width: 390, height: 844, mobile: true });
    await page.goto(`${base}/voxt/ch/models-and-app-updates/?step=1`);
    await page.evaluate(`localStorage.setItem('lang', ${JSON.stringify(lang)})`);
    for (const s of steps) {
      await page.goto(`${base}/voxt/ch/models-and-app-updates/?step=${s}`);
      await sleep(900);
      const a = await page.evaluate(identity(s, 6));
      if (!a.counterOk || !a.vizOk) throw new Error(`not hydrated ${lang} s${s}: ${JSON.stringify(a)}`);
      const pageH = await page.evaluate(`document.documentElement.scrollHeight`);
      const shotA = await page.screenshot({ x: 0, y: 0, width: 390, height: pageH, scale: 1 });
      const fileA = `${dir}/${lang}-s${s}-whole.png`;
      writeFileSync(fileA, shotA);

      await page.goto(`${base}/voxt/ch/models-and-app-updates/?step=${s}`);
      await sleep(900);
      await page.evaluate(`(() => { const b = document.querySelector('button.deep'); if (b && b.getAttribute('aria-expanded') !== 'true') b.click(); })()`);
      await sleep(700);
      const scrolled = await page.evaluate(`(() => {
        const p = [...document.querySelectorAll('.deep-body p')].find((e) => /In words|用大白话说/.test(e.textContent));
        if (!p) return false;
        p.scrollIntoView({ block: 'center' });
        return true;
      })()`);
      if (!scrolled) throw new Error(`no In words paragraph ${lang} s${s}`);
      const b = await page.evaluate(identity(s, 6));
      if (!b.counterOk || !b.vizOk || !b.deepOk || !b.titleOk) throw new Error(`deep identity ${lang} s${s}: ${JSON.stringify(b)}`);
      const fileB = `${dir}/${lang}-s${s}-deep.png`;
      writeFileSync(fileB, await page.screenshot());
      checks[`${lang}-s${s}`] = { counter: b.counterText, deepTitle: b.titleText, deepOk: b.deepOk };
      captures[`${lang}-s${s}`] = { whole: fileA, deep: fileB };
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

const out = {
  model: 'qwen2.5vl:7b',
  scope: 'newcomer: current transcript only',
  note: 'First image is the whole step page at 390 px with the drawer closed; second is the same step deep panel scrolled to the In-words summary. 7B proxy reader, not a human/child; it saw only this step, no previous chapters.',
  checks,
  captures: Object.fromEntries(Object.entries(captures).map(([k, v]) => [k, v])),
  answers: {},
};
for (const [key, imgs] of Object.entries(captures)) {
  const s = Number(key.split('s')[1]);
  const q = `These two images are one step of a tutorial. The first is the whole page; the second is the deep explanation for the same step. ` +
    `(1) In one sentence a 12-year-old would say, what is this step about? ` +
    `(2) From what the page shows, ${questions[s]} If it is not shown, say so. ` +
    `(3) Is any text cut off at the left or right edge? Only describe what you can see.`;
  out.answers[key] = await ask([b64(imgs.whole), b64(imgs.deep)], q);
}
writeFileSync(`${dir}/coldread.json`, JSON.stringify(out, null, 2));
console.log(JSON.stringify(out.answers, null, 2));
