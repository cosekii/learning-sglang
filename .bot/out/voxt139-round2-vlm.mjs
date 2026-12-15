import { readFileSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
const MATRIX = process.env.MATRIX ?? '.bot/out/voxt139-round2/matrix.json';
const OUT = process.env.OUT ?? '.bot/out/voxt139-round2/vlm.json';
const MODEL = process.env.MODEL ?? 'qwen2.5vl:7b';
const m = JSON.parse(readFileSync(MATRIX,'utf8'));
const wanted = [];
for (const r of m.matrix) {
  if (r.entry !== 'direct') continue;
  if (r.config !== 'en-desktop' && r.config !== 'zh-390') continue;
  wanted.push(r);
}
const prompt = `You are an image reviewer for a step-by-step visual tutorial. Frame 1 is an earlier animation state, Frame 2 a later state of the SAME step. The caption is hidden from you.
Answer these five lines, short:
1. CHANGE: What object or value visibly changed between the frames?
2. MECHANISM: Does the change show a mechanism (a thing changes state because of how the system works), or only new panels/decoration appearing?
3. #4 FIGURE: Looking at Frame 2 alone, can a reader tell the step's point without a caption? yes/no + why.
4. #5 COLOR: Does any colour carry more than one meaning in Frame 2? yes/no + which.
5. R6: 0, 1, or 2 for "one thing moves/changes, it is highlighted, and the change is visible without pressing next", with one sentence why.`;
for (const r of wanted) {
  const [a,b] = r.states.map(s => s.stagePng);
  const imgs = [a,b].map(p => Buffer.from(readFileSync(p)).toString('base64'));
  const body = JSON.stringify({ model: MODEL, prompt, images: imgs, stream: false, options: { temperature: 0, num_predict: 320 } });
  let out = '';
  try {
    out = execFileSync('curl', ['-s','http://localhost:11434/api/generate','-H','Content-Type: application/json','--data-binary',body], { encoding: 'utf8', maxBuffer: 20*1024*1024, timeout: 300000 });
    out = JSON.parse(out).response || '';
  } catch (e) { out = 'ERROR ' + e.message; }
  r.vlm = out.trim();
  console.log(`== s${r.step} ${r.config}\n${r.vlm}\n`);
}
writeFileSync(OUT, JSON.stringify(wanted.map(r => ({step:r.step, config:r.config, entry:r.entry, frames:[r.states[0].stagePng,r.states[1].stagePng], vlm:r.vlm})), null, 2));
