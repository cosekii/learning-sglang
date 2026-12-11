import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
const manifest = JSON.parse(readFileSync('.bot/out/voxt143-states/manifest.json', 'utf8'));
const cases = manifest.filter((m) => m.config === 'zh-desktop' && ((m.step === 2 && m.entry === 'prev') || (m.step === 3 && m.entry === 'direct')));
const prompt = 'Frame 1 is an initial state, Frame 2 the final state of one tutorial step; caption hidden. Answer R6 (0-2) and FIG4 (from Frame 2 alone, can a reader tell the step point without caption? yes/no + why) and COLOR5 (any colour with more than one meaning? yes/no + which).';
for (const m of cases) {
  const images = m.files.map((p) => Buffer.from(readFileSync(p)).toString('base64'));
  for (let run = 1; run <= 2; run++) {
    const body = JSON.stringify({ model: 'qwen2.5vl:7b', prompt, images, stream: false, options: { temperature: 0, num_predict: 160 } });
    const t = JSON.parse(execFileSync('curl', ['-s', 'http://localhost:11434/api/generate', '-H', 'Content-Type: application/json', '--data-binary', body], { encoding: 'utf8', maxBuffer: 20 * 1024 * 1024, timeout: 300000 })).response || '';
    console.log(`== ${m.config} s${m.step} ${m.entry} run${run}\n${t.trim()}\n`);
  }
}
