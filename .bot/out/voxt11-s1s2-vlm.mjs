// Image-capable review of the Voxt Ch.11 Step 1-2 matrix with local qwen2.5vl:7b.
// DOM geometry already passes in voxt11-s1s2-matrix.mjs; this records what the pictures look like.
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const DIR = '.bot/out/voxt11-s1s2-matrix';
const images = [
  'en-desktop-s1-direct-p0.png',
  'en-desktop-s1-direct-p3.png',
  'zh-desktop-s1-direct-p3.png',
  'zh-390-s1-direct-p0.png',
  'zh-390-s1-direct-p3.png',
  'en-desktop-s2-direct-p3.png',
  'zh-desktop-s2-direct-p3.png',
  'zh-390-s2-direct-p3.png',
];

const prompt = (name) => `You are reviewing one screenshot of an illustrated tutorial stage (${name}). Do not edit anything. Answer in five short numbered lines, using only what you see:
1. Say what the picture shows.
2. Is any text cut off at the left or right edge of the stage, or does any text touch another text or a box border?
3. Do the three lower statement lines name the same sizes as the three cards above them? Quote any line that disagrees with a card.
4. If the model card reads 0 B, does any lower line still claim the 2.47 GB is staying? Quote it.
5. Does the stage look legible at this width (desktop or phone)? Name the smallest text you can read.`;

const out = [];
for (const name of images) {
  const b64 = readFileSync(join(DIR, name)).toString('base64');
  const res = await fetch('http://localhost:11434/api/generate', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ model: 'qwen2.5vl:7b', prompt: prompt(name), images: [b64], stream: false, options: { temperature: 0 } }),
  });
  const data = await res.json();
  out.push({ image: name, response: (data.response ?? '').trim() });
  console.log(`## ${name}\n${(data.response ?? '').trim()}\n`);
}
writeFileSync(join(DIR, 'vlm.json'), JSON.stringify(out, null, 2));
if (out.some((r) => !r.response)) process.exitCode = 1;
