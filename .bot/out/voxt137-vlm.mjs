// Voxt-137 post-fix Step 3 scoped visual read with the local vision model.
// Reads the final-phase screenshots written by voxt137-audit (2 desktop + 3 phone widths).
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

const views = ['en-desktop', 'zh-desktop', 'zh-360', 'zh-390', 'zh-430'];
const reviews = [];
for (const view of views) {
  const file = `.bot/out/voxt137-audit/step3-${view}-direct-p6.png`;
  const zh = view.startsWith('zh');
  const a = {};
  a.stores = await ask([b64(file)], zh
    ? '逐个读出图上两个存档标签的原话：mic 那条写什么？system 那条写什么？只抄图上的文字，不要推断。'
    : 'Read the two store labels exactly: what does the mic store say, and what does the system store say? Quote the visible text only.');
  a.retell = await ask([b64(file)], zh
    ? '用一两句话说出：直播行是什么？会后那一遍读的是什么？最后哪条音轨的存档换成终稿、哪条保留直播行？只描述看得见的。'
    : 'In one or two sentences: what are the live lines? What does the final pass read? At the end, which store changed to final and which kept live lines? Only describe what is visible.');
  a.names = await ask([b64(file)], zh
    ? '图上两条音轨叫什么？把 i 那一行的文字逐字读出来。图上有没有「话筒」或「系」这种缩写？'
    : 'What are the two tracks called, and quote the i line exactly. Does the stage use abbreviations like "sys" or "mic" alone?');
  a.layout = await ask([b64(file)], zh
    ? '看这张：有没有文字互相盖住、超出方框、或小到读不清？逐项回答有或没有。'
    : 'Look at this frame: does any text overlap, leave its box, or get too small to read? Answer yes/no for each.');
  reviews.push({ view, step: 3, answers: a });
  console.log(JSON.stringify({ view, step: 3, ...a }, null, 2));
}
writeFileSync(`${out}/coldread.json`, JSON.stringify({ model: process.env.VLM || 'qwen2.5vl:7b', views, reviews }, null, 2));
console.log('wrote coldread.json');
