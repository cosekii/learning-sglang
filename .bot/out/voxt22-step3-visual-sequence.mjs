import { readFileSync, writeFileSync } from 'node:fs';

const OLLAMA = 'http://localhost:11434/api/generate';
const dir = '.bot/out/voxt22-step3-eval';
const b64 = (f) => readFileSync(`${dir}/${f}`).toString('base64');

async function gen(model, prompt, images) {
  const res = await fetch(OLLAMA, {
    method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ model, prompt, images, stream: false, options: { temperature: 0 } }),
  });
  if (!res.ok) throw new Error(model + ' ' + res.status);
  return (await res.json()).response.trim();
}

const combos = ['en1440-direct', 'zh1440-direct', 'zh390-direct', 'en1440-prev', 'zh1440-prev', 'zh390-prev'];
const seqCombos = ['en1440-direct', 'zh1440-direct', 'zh390-direct'];
const models = ['qwen2.5vl:7b', 'minicpm-v:latest'];
const out = {};
for (const c of combos) {
  out[c] = {};
  for (const m of models) {
    out[c][m] = {};
    out[c][m].legend = await gen(m, 'Look at the small legend at the bottom of this picture. Answer exactly two things: what the blue swatch marks, and what the red outline swatch marks. Then say whether any other colour is used for a second meaning.', [b64(`seq-${c}-p3.png`)]);
    if (seqCombos.includes(c)) {
      for (const [a, b] of [[0, 1], [1, 2], [2, 3]]) {
        out[c][m][`p${a}->${b}`] = await gen(m, 'These are two consecutive frames of one tutorial step, in order. In one sentence: what one thing appeared or changed from the first to the second, and is that change clearly visible?', [b64(`seq-${c}-p${a}.png`), b64(`seq-${c}-p${b}.png`)]);
      }
    }
  }
}
writeFileSync(`${dir}/visual-sequence.json`, JSON.stringify(out, null, 2));
console.log(JSON.stringify(out, null, 2));
