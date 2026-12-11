// Voxt-137 Step 3 scoped visual read with the local vision model (raw answers recorded).
// Reads the final-phase screenshots written by voxt137-audit (en/zh desktop, zh 390).
//   node .bot/out/voxt137-vlm.mjs
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';

const out = '.bot/out/voxt137-vlm';
mkdirSync(out, { recursive: true });
const b64 = (p) => readFileSync(p).toString('base64');
const ask = async (images, prompt) => {
  const r = await fetch('http://127.0.0.1:11434/api/generate', {
    method: 'POST',
    body: JSON.stringify({ model: process.env.VLM || 'qwen2.5vl:7b', prompt, images, stream: false, options: { temperature: 0 } }),
  });
  if (!r.ok) throw new Error('ollama ' + r.status + ' ' + (await r.text()).slice(0, 200));
  return (await r.json()).response.trim();
};

const shots = {
  'en-desktop': '.bot/out/voxt137-audit/step3-en-desktop-direct-p6.png',
  'zh-desktop': '.bot/out/voxt137-audit/step3-zh-desktop-direct-p6.png',
  'zh-390': '.bot/out/voxt137-audit/step3-zh-390-direct-p6.png',
};

const reviews = [];
for (const [view, file] of Object.entries(shots)) {
  const zh = view.startsWith('zh');
  const a = {};
  a.retell = await ask([b64(file)], zh
    ? '这是一课的一步。用一两句话说出：直播行是什么？会后那一遍读的是什么？最后哪条音轨的存档被换、哪条保留直播行？只描述看得见的。'
    : 'This is one step. In one or two sentences: what are the live lines? What does the final pass read? At the end, which store changed and which kept live lines? Only describe what is visible.');
  a.draft = await ask([b64(file)], zh
    ? '图上有没有一句话说直播行只是「第一稿」，会后那一遍读的是「存下的 WAV」？把看到的原话抄下来；没有就说没有。'
    : 'Does the stage say the live lines are only a "first draft" and the final pass re-reads the "saved WAV"? Quote the exact words; say none if absent.');
  a.defs = await ask([b64(file)], zh
    ? '图上的 done、写回、i、p 各用什么话解释？i 是顺序还是成功计数？把文字抄下来。'
    : 'How does the stage explain done, write-back, i and p? Is i the track order or a success count? Quote the text.');
  a.layout = await ask([b64(file)], zh
    ? '看这张：有没有文字互相盖住、超出方框、或小到读不清？逐项回答有或没有。'
    : 'Look at this frame: does any text overlap, leave its box, or get too small to read? Answer yes/no for each.');
  reviews.push({ view, step: 3, answers: a });
  console.log(JSON.stringify({ view, step: 3, ...a }, null, 2));
}
writeFileSync(`${out}/coldread.json`, JSON.stringify({ model: process.env.VLM || 'qwen2.5vl:7b', shots, reviews }, null, 2));
console.log('wrote coldread.json');
