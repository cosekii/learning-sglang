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
  const file = `.bot/out/voxt138-audit/step4-${view}-direct-p5.png`;
  const zh = view.startsWith('zh');
  const a = {};
  a.chunk = await ask([b64(file)], zh
    ? '逐字读出图上的切块数字：0–40 秒、40–60 秒、min 那一行、[100, 160)、样本 100–159、160 不属于这一块，以及最后的 4 行出、3 行进。只抄图上的文字。'
    : 'Quote the exact chunk numbers on the stage: 0–40 s, 40–60 s, the min line, [100, 160), samples 100–159, 160 not in this chunk, and the final 4-out / 3-in count. Only copy visible text.');
  a.retell = await ask([b64(file)], zh
    ? '用一两句话说出：远端只允许 40 秒后 WAV 被切成哪两段？[100, 160) 包含哪些样本、哪个样本不算？最后存档换掉几行、放进几行？只描述看得见的。'
    : 'In one or two sentences: after the remote allows only 40 s, where does the WAV split? Which samples does [100, 160) include, and which sample is not in it? How many lines does the store remove and insert? Only describe what is visible.');
  a.layout = await ask([b64(file)], zh
    ? '看这张：有没有文字互相盖住、超出方框、或小到读不清？逐项回答有或没有。'
    : 'Look at this frame: does any text overlap, leave its box, or get too small to read? Answer yes/no for each.');
  reviews.push({ view, step: 4, phase: 5, answers: a });
  console.log(JSON.stringify({ view, step: 4, ...a }, null, 2));
}
writeFileSync(`${out}/coldread.json`, JSON.stringify({ model: process.env.VLM || 'qwen2.5vl:7b', views, reviews }, null, 2));
console.log('wrote coldread.json');
