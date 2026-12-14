// Scoped visual review of Ch.44 notes Step 2 final frames with the installed local vision model.
// Reads the four settled PNGs saved by .bot/out/d13-notes-step2-probe.mjs (no browser needed).
// This is a model proxy, not a human visual check.
import { readFileSync, writeFileSync } from 'node:fs';

const dir = '.bot/out/d13-notes-step2';
const b64 = (p) => readFileSync(p).toString('base64');
const ask = async (images, prompt) => {
  const res = await fetch('http://127.0.0.1:11434/api/generate', {
    method: 'POST',
    body: JSON.stringify({ model: process.env.VLM || 'qwen2.5vl:7b', prompt, images, stream: false, options: { temperature: 0 } }),
  });
  if (!res.ok) throw new Error(`ollama ${res.status}`);
  return (await res.json()).response.trim();
};

const views = [
  { tag: 'en-desktop', zh: false },
  { tag: 'zh-desktop', zh: true },
  { tag: 'en-phone', zh: false },
  { tag: 'zh-phone', zh: true },
];
const reviews = [];
for (const v of views) {
  const answer = await ask([b64(`${dir}/${v.tag}-s2-final.png`)], v.zh
    ? '看这张教程截图：有没有文字互相盖住、超出方框、或小到看不清？哪一部分是听写、哪一部分是干净的笔记？历史这一行写的是什么？只根据图片回答，并指出位置。'
    : 'Look at this tutorial screenshot: does any text overlap, leave its box, or get too small to read? Which part is the dictation and which is the clean note? What does the History line say? Answer only from the image and name locations.');
  reviews.push({ tag: v.tag, answer });
  console.log(JSON.stringify({ tag: v.tag, answer }, null, 2));
}
writeFileSync(`${dir}/vlm.json`, JSON.stringify({ model: process.env.VLM || 'qwen2.5vl:7b', reviews }, null, 2));
