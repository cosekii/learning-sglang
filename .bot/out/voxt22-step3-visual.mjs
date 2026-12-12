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

const combos = ['en1440-direct', 'zh1440-direct', 'zh390-direct'];
const models = ['qwen2.5vl:7b', 'minicpm-v:latest'];
const out = {};
for (const c of combos) {
  out[c] = {};
  const p0 = b64(`matrix-${c}-p0.png`);
  const pf = b64(`matrix-${c}-pf.png`);
  for (const m of models) {
    const changed = await gen(m, 'These are the first and last frame of one tutorial step, in order. What object or value appeared or changed from the first to the last? One sentence.', [p0, pf]);
    const read = await gen(m, 'Read the JSON field names visible in this frame, if any. Then, ignoring any caption below the picture, say in one sentence what the picture shows. Then list each colour you can name and what it marks.', [pf]);
    out[c][m] = { changed, read };
  }
}
writeFileSync(`${dir}/visual.json`, JSON.stringify(out, null, 2));
console.log(JSON.stringify(out, null, 2));
