import { readFileSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
const MATRIX = process.env.MATRIX ?? '.bot/out/voxt139-round2/matrix.json';
const OUT = process.env.OUT ?? '.bot/out/voxt139-round2/vlm-figure.json';
const MODEL = process.env.MODEL ?? 'qwen2.5vl:7b';
const m = JSON.parse(readFileSync(MATRIX,'utf8'));
const wanted = m.matrix.filter(r => r.entry === 'direct' && (r.config === 'en-desktop' || r.config === 'zh-390'));
const prompt = `Look only at this single tutorial stage. Do not use outside knowledge. Answer short:
A. What process or mechanism is this picture explaining?
B. What are the main named objects, and what changes in them?
C. What would a reader still need the caption to understand?
Do not guess numbers or labels that are not visible.`;
for (const r of wanted) {
  const img = Buffer.from(readFileSync(r.states[1].stagePng)).toString('base64');
  const body = JSON.stringify({ model: MODEL, prompt, images: [img], stream: false, options: { temperature: 0, num_predict: 300 } });
  let out = '';
  try {
    out = execFileSync('curl', ['-s','http://localhost:11434/api/generate','-H','Content-Type: application/json','--data-binary',body], { encoding:'utf8', maxBuffer: 20*1024*1024, timeout: 300000 });
    out = JSON.parse(out).response || '';
  } catch (e) { out = 'ERROR ' + e.message; }
  r.figureVlm = out.trim();
  console.log(`== s${r.step} ${r.config}\n${r.figureVlm}\n`);
}
writeFileSync(OUT, JSON.stringify(wanted.map(r => ({step:r.step, config:r.config, frame:r.states[1].stagePng, vlm:r.figureVlm})), null, 2));
