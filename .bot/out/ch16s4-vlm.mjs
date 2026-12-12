import { readFileSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';

const manifest = JSON.parse(readFileSync('.bot/out/ch16s4-states/manifest.json', 'utf8'));
const prompt = `You are an image reviewer for a step-by-step visual tutorial. The three frames are phase 0, phase 1 and the final phase of ONE step. The caption is hidden. Do not repeat or guess any number that is not visible in the pixels.
Answer these short lines:
OBJECT: which single kind of object changes across the frames? (for example cards, boxes, a text field)
COUNT: in frame 1 / frame 2 / frame 3, count those objects; write three numbers or "n/a".
CHANGE: describe what happens to that object from frame 1 to frame 3.
R6: 0, 1 or 2 for "one thing changes, it is highlighted, and the change is visible without pressing next"; one sentence why.
STATUS: does a NOT RUN (or 没跑) badge stay visible in all three frames? yes/no + where.
FIG4: from frame 3 alone, can a reader tell this step's point without a caption? yes/no + why.
COLOR5: does any colour carry more than one meaning in frame 3? yes/no + which.
TEXT: transcribe the largest formula line exactly as it appears in frame 3 (keep its own language and characters), or "unreadable".`;

const models = (process.env.MODELS || 'qwen2.5vl:7b').split(',');
const out = [];
for (const model of models) {
  for (const m of manifest.written) {
    const s = m.states;
    const pick = (l) => s.find((x) => x.label === l);
    const frames = ['p0', 'p1', 'pf'].map((l) => pick(l));
    const images = frames.map((f) => Buffer.from(readFileSync(f.file)).toString('base64'));
    const body = JSON.stringify({ model, prompt, images, stream: false, options: { temperature: 0, num_predict: 360 } });
    let text = '';
    try {
      text = execFileSync('curl', ['-s', 'http://localhost:11434/api/generate', '-H', 'Content-Type: application/json', '--data-binary', body], { encoding: 'utf8', maxBuffer: 30 * 1024 * 1024, timeout: 300000 });
      text = JSON.parse(text).response || '';
    } catch (e) { text = 'ERROR ' + e.message; }
    out.push({ model, config: m.config, entry: m.entry, frames: frames.map((f) => f.file), vlm: text.trim() });
    console.log(`== ${model} ${m.config} ${m.entry}\n${text.trim()}\n`);
  }
}
writeFileSync('.bot/out/ch16s4-vlm.json', JSON.stringify(out, null, 2));
