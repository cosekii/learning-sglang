import { readFileSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';

const manifest = JSON.parse(readFileSync('.bot/out/ch16s4-states/manifest.json', 'utf8'));
const prompt = `You are an image reviewer for a step-by-step visual tutorial. The three images are phases 0, 2 and 4 of ONE step. The caption and the controls are outside the crop. Do not use anything not visible in the pixels.
Answer these short lines:
R1: one plain sentence a kid would say describing what this step shows.
R3: list any term in the pixels that a reader cannot understand from these pixels alone, or NONE.
R5: does every big number in the pixels have something a reader can feel or compare it to (a familiar time, size, or count)? point to any that does not, or NONE.
R6: 0, 1 or 2 for "one object changes, it is highlighted, and the change is visible without pressing next"; one sentence why.
FIG4: from phase 4 alone, can a reader tell this step's point without a caption? yes/no + why.
COLOR5: does any colour carry more than one meaning in phase 4? yes/no + which; is there a visible legend?
STATUS: does a NOT RUN (or 没跑) badge stay visible in all three phases? yes/no + where.
HEADLINE: transcribe the largest title line and the dark bar text exactly as they appear in phase 4.
TEXT: transcribe the largest formula line exactly as it appears in phase 4 (keep its own language), or "unreadable".`;

const models = (process.env.MODELS || 'qwen2.5vl:7b').split(',');
const out = [];
for (const model of models) {
  for (const m of manifest.written) {
    const pick = (l) => m.states.find((x) => x.label === l);
    const frames = ['p0', 'p2', 'p4'].map((l) => pick(l));
    const images = frames.map((f) => Buffer.from(readFileSync(f.file)).toString('base64'));
    const body = JSON.stringify({ model, prompt, images, stream: false, options: { temperature: 0, num_predict: 420 } });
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
