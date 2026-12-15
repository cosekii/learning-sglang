// Image cold read for Voxt-139 Steps 2/3/4. Uses local Ollama qwen2.5vl:7b, not the writing model.
// Raw answers are saved; the report records the author's read and the limits of this reader.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
const dir = '.bot/out/voxt139-matrix';
const outDir = '.bot/out/voxt139-coldread';
mkdirSync(outDir, { recursive: true });
const imgs = [
  ['step2-en', `${dir}/s2-en-desktop-direct.png`],
  ['step2-zh390', `${dir}/s2-zh-390-direct.png`],
  ['step3-en', `${dir}/s3-en-desktop-direct.png`],
  ['step3-zh390', `${dir}/s3-zh-390-direct.png`],
  ['step4-en', `${dir}/s4-en-desktop-direct.png`],
  ['step4-zh390', `${dir}/s4-zh-390-direct.png`],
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
const q1 = '你是第一次看这张图的十二岁学生，只读过前面的章节。用一两句话说出这一步在发生什么；图里的每个数字表示什么。只写你真正看得见的东西，看不清就说不清。';
const q2 = '这张图里哪句话或哪个词你第一眼看不懂？为什么？如果都看得懂，就回答「都能看懂」。';
const out = [];
for (const [name, file] of imgs) {
  const img = b64(file);
  const answers = { retell: await ask([img], q1), unclear: await ask([img], q2) };
  out.push({ name, file, answers });
  console.log(name, JSON.stringify(answers));
}
writeFileSync(`${outDir}/coldread.json`, JSON.stringify(out, null, 2));
