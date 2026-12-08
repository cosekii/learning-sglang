// Phase-verified captures of Voxt Ch.4 Step 4 (English desktop), then a local
// image-capable cold read with Ollama qwen2.5vl:7b. Saves raw answers; the
// author's R6/#4 score comes from these answers, not from the writing model.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { launch, sleep } from '../../scripts/lib/browser.mjs';

const base = (process.env.BASE || 'http://localhost:4831/learning-sglang').replace(/\/$/, '');
const dir = '.bot/out/voxt04-s4-exact';
mkdirSync(dir, { recursive: true });

const read = `(() => {
  const root = document.querySelector('.viz');
  if (!root) return { missing: true };
  return { step: Number(root.getAttribute('data-animation-step')), phase: Number(root.getAttribute('data-animation-phase')) };
})()`;
async function waitPhase(page, idx, k, ms = 15000) {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    const s = await page.evaluate(read);
    if (s && !s.missing && s.step === idx && s.phase === k) { await sleep(500); const t = await page.evaluate(read); if (t && t.step === idx && t.phase === k) return true; }
    await sleep(50);
  }
  return false;
}

const browser = await launch({ width: 1440, height: 900 });
const keepAlive = setInterval(() => {}, 1000);
const steps = [2, 3, 4, 5, 7, 8, 9];
const files = {};
try {
  const page = await browser.tab({ width: 1440, height: 900 });
  await page.goto(`${base}/voxt/ch/speech-recognition-routes/?step=4`);
  await page.evaluate(`localStorage.setItem('lang', 'en')`);
  await page.goto(`${base}/voxt/ch/speech-recognition-routes/?step=4`);
  for (const k of steps) {
    const ok = await waitPhase(page, 3, k);
    if (!ok) throw new Error(`phase ${k} not reached`);
    const name = `${dir}/exact-en-p${k}.png`;
    writeFileSync(name, await page.screenshot());
    files[k] = name;
  }
  await page.close();
} finally {
  clearInterval(keepAlive);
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

const out = { captures: Object.fromEntries(steps.map((k) => [k, files[k]])), answers: {} };
out.answers.retell = await ask([b64(files[5])], 'You are a 12-year-old seeing this picture for the first time. In one sentence, what is this picture about? Then look at the small bars near the bottom: what is each one, and what do the numbers above them mean? Only describe what you can actually see.');
out.answers.scanChange = await ask([b64(files[2]), b64(files[5])], 'These are two moments of the same animated diagram. Which bars appeared between them, and what happened to the highlighted (orange) best bar? Do not describe things that stayed the same.');
out.answers.cutChange = await ask([b64(files[7]), b64(files[8])], 'These are two later moments of the same diagram. What changed, and where does the vertical dashed cut line land? Only describe what you see.');
out.answers.finalChange = await ask([b64(files[8]), b64(files[9])], 'These are the last two moments. What changed between them? Name the objects.');
out.answers.finalRetell = await ask([b64(files[9])], 'You are a 12-year-old. In one sentence, what is happening in this final moment? Only describe what you can actually see.');
out.answers.colours = await ask([b64(files[9])], 'Which colours appear in this picture? What does each colour mark? Is any one colour used for two different things at once?');
out.answers.probeDef = await ask([b64(files[5])], 'Read the words on the picture. What is each small bar? What does "energy = loudness score, lower = quieter" mean for choosing the cut? Answer in one or two sentences.');
writeFileSync(`${dir}/coldread.json`, JSON.stringify(out, null, 2));
console.log(JSON.stringify(out.answers, null, 2));
