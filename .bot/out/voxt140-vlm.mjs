// Voxt-140 two-state visual review with a local VLM. Frame 1 = phase 1 (the
// time window), Frame 2 = phase 2 (the echo verdict). Read-only look at PNGs.
import { readFileSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';

const cases = [
  { name: 'en-desktop', a: '.bot/out/voxt140-audit/en-desktop-direct-p1.png', b: '.bot/out/voxt140-audit/en-desktop-direct-p2.png' },
  { name: 'zh-390', a: '.bot/out/voxt140-audit/zh-390-direct-p1.png', b: '.bot/out/voxt140-audit/zh-390-direct-p2.png' },
];
const prompt = `You are an image reviewer for a step-by-step visual tutorial. Frame 1 is an earlier animation state, Frame 2 a later state of the SAME step. The caption is hidden.
Answer these five lines, short:
1. CHANGE: What object or value visibly changed between the frames?
2. MECHANISM: Does the change show a mechanism (a thing changes state because of how the system works), or only new panels/decoration appearing?
3. #4 FIGURE: Looking at Frame 2 alone, can a reader tell the step's point without a caption? yes/no + why.
4. #5 COLOR: Does any colour carry more than one meaning in Frame 2? yes/no + which.
5. R6: 0, 1, or 2 for "one thing moves/changes, it is highlighted, and the change is visible without pressing next", with one sentence why.`;

const out = [];
for (const c of cases) {
  const images = [c.a, c.b].map((p) => Buffer.from(readFileSync(p)).toString('base64'));
  const body = JSON.stringify({ model: 'qwen2.5vl:7b', prompt, images, stream: false, options: { temperature: 0, num_predict: 320 } });
  let text = '';
  try {
    text = execFileSync('curl', ['-s', 'http://localhost:11434/api/generate', '-H', 'Content-Type: application/json', '--data-binary', body], { encoding: 'utf8', maxBuffer: 20 * 1024 * 1024, timeout: 300000 });
    text = JSON.parse(text).response || '';
  } catch (e) { text = 'ERROR ' + e.message; }
  out.push({ name: c.name, frames: [c.a, c.b], vlm: text.trim() });
  console.log(`== ${c.name}\n${text.trim()}\n`);
}
writeFileSync('.bot/out/voxt140-vlm.json', JSON.stringify(out, null, 2));
