// Real image cold read for the compacted Chinese-phone Ch.4 Steps 3/4/5 (Voxt-206).
// Uses the local Ollama qwen2.5vl:7b, not the writing model. Raw answers are saved;
// the author's read and its limits are recorded from these transcripts.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';

const dir = '.bot/out/voxt04-us35-audit';
const outDir = '.bot/out/voxt04-phone-coldread';
mkdirSync(outDir, { recursive: true });
const pairs = [
  { name: 'step3-zh-phone', mid: `${dir}/s3-zh-390-direct-p2.png`, final: `${dir}/s3-zh-390-direct-p4.png` },
  { name: 'step4-zh-phone', mid: `${dir}/s4-zh-390-direct-p2.png`, final: `${dir}/s4-zh-390-direct-p9.png` },
  { name: 'step5-zh-phone', mid: `${dir}/s5-zh-390-direct-p2.png`, final: `${dir}/s5-zh-390-direct-p4.png` },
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

const q1 = '你是一个第一次看这张图的十二岁学生。用一句话说出这一步在发生什么；再说图里被你注意到的数字各自表示什么。只描述你真正看得见的东西。';
const q2 = '这两张是同一张动画图的前后两个时刻。说出哪一个对象变了、怎样变；不要描述没有变的东西。';
const q3 = '图里出现了哪些颜色？每种颜色标的是哪一类对象？有没有一种颜色同时表示两件不同的事？';

const out = [];
for (const p of pairs) {
  const final = b64(p.final);
  const mid = b64(p.mid);
  const answers = {};
  answers.retell = await ask([final], q1);
  answers.change = await ask([mid, final], q2);
  answers.colours = await ask([final], q3);
  out.push({ name: p.name, files: { mid: p.mid, final: p.final }, answers });
  console.log(JSON.stringify({ name: p.name, ...answers }));
}
writeFileSync(`${outDir}/coldread.json`, JSON.stringify(out, null, 2));
