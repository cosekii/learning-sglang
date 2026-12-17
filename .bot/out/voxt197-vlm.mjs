// Non-human VLM evidence for Voxt-197 Step 3 (qwen2.5vl:7b via local ollama).
// Not a human visual approval; claims are checked against DOM measurements in report.json.
import { readFileSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';

const dir = '.bot/out/voxt197-interface-audit';
const prompts = {
  pair: `You are reviewing a step-by-step visual tutorial. Frame 1 is an earlier animation state of the same step, Frame 2 a later state. Answer five short lines:
1. CHANGE: what visible object or text changed between the frames?
2. MECHANISM: does the change show a mechanism (a thing changes state), or only decoration?
3. #4 FIGURE: from Frame 2 alone, can a reader tell the step's point without a caption? yes/no + why.
4. #5 COLOR: does any colour carry more than one meaning in Frame 2? yes/no + which.
5. R6: 0, 1, or 2 for "one thing changes, it is highlighted, and the change is visible without pressing next", with one reason. Also say if any text is clipped or overlaps.`,
  single: `You are reviewing one screenshot of a tutorial page with a deep-dive drawer open. Answer five short lines:
1. DRAWER: is a panel open with readable text, and is any text clipped or overlapping?
2. STAGE: what does the visible stage show?
3. #4 FIGURE: can a reader tell the step's point from the visible figure? yes/no + why.
4. #5 COLOR: does any colour carry more than one meaning? yes/no + which.
5. R6: 0, 1, or 2 for the visible step's mechanism animation, with one reason.`,
};
const cases = [
  { name: 'en-desktop-p0-p1', kind: 'pair', frames: [`${dir}/en-desktop-direct-p0.png`, `${dir}/en-desktop-direct-p1.png`] },
  { name: 'en-desktop-p1-p2', kind: 'pair', frames: [`${dir}/en-desktop-direct-p1.png`, `${dir}/en-desktop-direct-p2.png`] },
  { name: 'zh-390-previous-p1-p2', kind: 'pair', frames: [`${dir}/zh-390-previous-p1.png`, `${dir}/zh-390-previous-p2.png`] },
  { name: 'en-430-p0-p2', kind: 'pair', frames: [`${dir}/en-430-direct-p0.png`, `${dir}/en-430-direct-p2.png`] },
  { name: 'en-desktop-deep', kind: 'single', frames: [`${dir}/en-desktop-deep.png`] },
  { name: 'zh-390-deep', kind: 'single', frames: [`${dir}/zh-390-deep.png`] },
];
const out = [];
for (const c of cases) {
  const images = c.frames.map((p) => Buffer.from(readFileSync(p)).toString('base64'));
  const body = JSON.stringify({ model: 'qwen2.5vl:7b', prompt: prompts[c.kind], images, stream: false, options: { temperature: 0, num_predict: 360 } });
  let text = '';
  try {
    const raw = execFileSync('curl', ['-s', 'http://localhost:11434/api/generate', '-H', 'Content-Type: application/json', '--data-binary', body], { encoding: 'utf8', maxBuffer: 30 * 1024 * 1024, timeout: 300000 });
    text = JSON.parse(raw).response || '';
  } catch (e) { text = 'ERROR ' + e.message; }
  out.push({ name: c.name, model: 'qwen2.5vl:7b', nonHumanVlm: true, frames: c.frames, vlm: text.trim() });
  console.log(`== ${c.name}\n${text.trim()}\n`);
}
writeFileSync('.bot/out/voxt197-vlm.json', JSON.stringify(out, null, 2));
