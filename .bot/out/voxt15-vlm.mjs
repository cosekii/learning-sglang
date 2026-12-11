import { readFileSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';

const manifest = JSON.parse(readFileSync('.bot/out/voxt15-states/manifest.json', 'utf8'));
const prompt = `You are an image reviewer for a step-by-step visual tutorial. Frame 1 is the initial animation state of one step, Frame 2 its final state. The caption is hidden.
Answer these short lines:
CHANGE: what object or value visibly changed from Frame 1 to Frame 2?
MECHANISM: is the change a real mechanism change (the same object changes state, position or value), or only new panels/decoration?
R6: 0, 1, or 2 for "one thing changes, it is highlighted, and the change is visible without pressing next", one sentence why.
FIG4: from Frame 2 alone, can a reader tell this step's point without a caption? yes/no + why.
COLOR5: does any colour carry more than one meaning in Frame 2? yes/no + which.
ARITH: in Frame 2 can you read a sum like "26 + 38 + 31 + 15 + 31 + 4 line breaks = 145"; quote what you can read, or "unreadable".`;

const out = [];
for (const m of manifest) {
  const s = m.states;
  const p0 = s.find((x) => x.label === 'p0');
  const pf = s.find((x) => x.label === 'pf');
  const images = [p0.file, pf.file].map((p) => Buffer.from(readFileSync(p)).toString('base64'));
  const body = JSON.stringify({ model: 'qwen2.5vl:7b', prompt, images, stream: false, options: { temperature: 0, num_predict: 360 } });
  let text = '';
  try {
    text = execFileSync('curl', ['-s', 'http://localhost:11434/api/generate', '-H', 'Content-Type: application/json', '--data-binary', body], { encoding: 'utf8', maxBuffer: 30 * 1024 * 1024, timeout: 300000 });
    text = JSON.parse(text).response || '';
  } catch (e) { text = 'ERROR ' + e.message; }
  out.push({ config: m.config, entry: m.entry, frames: [p0.file, pf.file], vlm: text.trim() });
  console.log(`== ${m.config} ${m.entry}\n${text.trim()}\n`);
}
writeFileSync('.bot/out/voxt15-vlm.json', JSON.stringify(out, null, 2));
