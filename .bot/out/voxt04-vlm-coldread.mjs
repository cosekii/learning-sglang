// Local image-capable cold read for Ch.4 Steps 3 and 5 (reviewer asked for one).
// Uses the installed Ollama qwen2.5vl:7b, not the writing model. Saves the raw
// answers; the author's score still comes from these transcripts.
import { readFileSync, writeFileSync } from 'node:fs';

const dir = '.bot/out/voxt04-us35-audit';
const pairs = [
  ['s3-en-1440-direct', 's3', 'en', 's3-en-1440-direct'],
  ['s3-zh-1440-direct', 's3', 'zh', 's3-zh-1440-direct'],
  ['s3-zh-390-direct', 's3', 'zh-phone', 's3-zh-390-direct'],
  ['s5-en-1440-direct', 's5', 'en', 's5-en-1440-direct'],
  ['s5-zh-1440-direct', 's5', 'zh', 's5-zh-1440-direct'],
  ['s5-zh-390-direct', 's5', 'zh-phone', 's5-zh-390-direct'],
];
const ask = async (images, prompt) => {
  const res = await fetch('http://127.0.0.1:11434/api/generate', {
    method: 'POST',
    body: JSON.stringify({ model: 'qwen2.5vl:7b', prompt, images, stream: false, options: { temperature: 0 } }),
  });
  if (!res.ok) throw new Error(`ollama ${res.status}`);
  return (await res.json()).response.trim();
};
const b64 = (p) => readFileSync(p).toString('base64');

const out = [];
for (const [name, step, lang, file] of pairs) {
  const zh = lang !== 'en';
  const final = b64(`${dir}/${file}-p4.png`);
  const mid = b64(`${dir}/${file}-p2.png`);
  const q1 = zh
    ? '你是一个第一次看这张图的十二岁学生。用一句话说出这一步在发生什么；再说图中橙色的对象在做什么。只描述你真正看得见的东西。'
    : 'You are a 12-year-old seeing this picture for the first time. In one sentence, what is happening here? Then say what the orange objects are doing. Only describe what you can actually see.';
  const q2 = zh
    ? '这两张是同一张动画图的前后两个时刻。说出哪一个对象变了、怎样变；不要描述没有变的东西。'
    : 'These are two moments of the same animated diagram. Name the object that changed and how it changed. Do not describe what stayed the same.';
  const q3 = zh
    ? '图里出现了哪些颜色？每种颜色标的是哪一类对象？有没有一种颜色同时表示两件不同的事？'
    : 'Which colours appear in the picture? What kind of object does each colour mark? Is any colour used for two different things at once?';
  const answers = {};
  answers.retell = await ask([final], q1);
  answers.change = await ask([mid, final], q2);
  answers.colours = await ask([final], q3);
  out.push({ name, step, lang, answers });
  console.log(JSON.stringify({ name, ...answers }));
}
writeFileSync(`${dir}/coldread.json`, JSON.stringify(out, null, 2));
