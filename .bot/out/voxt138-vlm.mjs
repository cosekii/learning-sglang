// Voxt-138 post-fix Step 4 scoped visual read with the local vision model.
// Reads the final-phase screenshots written by voxt138-audit (2 desktop + 3 phone widths).
//   node .bot/out/voxt138-vlm.mjs
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';

const out = '.bot/out/voxt138-vlm';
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
  const file = `.bot/out/voxt138-audit/step4-${view}-direct-p3.png`;
  const zh = view.startsWith('zh');
  const a = {};
  a.chunk = await ask([b64(file)], zh
    ? '逐字读出图上关于「切块」的说明，包含起点、终点、60 秒和远端上限的那几行。只抄图上的文字。'
    : 'Quote the exact lines about chunks, including the start, end, 60 s and remote cap. Only copy visible text.');
  a.retell = await ask([b64(file)], zh
    ? '用一两句话说出：这一遍替换做了什么？切块时每一块的范围怎么算？最多多长？远端上限更小时怎样？只描述看得见的。'
    : 'In one or two sentences: what does the replace do, how is a chunk\'s range defined, how long can one be, and what happens when the remote cap is smaller? Only describe what is visible.');
  a.layout = await ask([b64(file)], zh
    ? '看这张：有没有文字互相盖住、超出方框、或小到读不清？逐项回答有或没有。'
    : 'Look at this frame: does any text overlap, leave its box, or get too small to read? Answer yes/no for each.');
  reviews.push({ view, step: 4, answers: a });
  console.log(JSON.stringify({ view, step: 4, ...a }, null, 2));
}
writeFileSync(`${out}/coldread.json`, JSON.stringify({ model: process.env.VLM || 'qwen2.5vl:7b', views, reviews }, null, 2));
console.log('wrote coldread.json');
