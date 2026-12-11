import { readFileSync, writeFileSync } from 'node:fs';

const transcript = readFileSync('transcript/voxt/meeting-speaker-labels.md', 'utf8');
const start = transcript.indexOf('## Step 1 of 6');
const end = transcript.indexOf('## Step 4 of 6');
const excerpt = transcript.slice(start, end).trim();

const prompt = `You are an 11-year-old reader who has not studied programming and knows only this excerpt from a tutorial. Scope: "newcomer: current transcript only" (Steps 1-3 of this chapter).

${excerpt}

Answer these lines, short:
R1: one plain sentence a kid would say describing what Step 1 shows.
R2: does any step introduce more than one new idea? name the step, or NONE.
R3: list any term you cannot explain from the excerpt, or NONE.
R4: are the captions short? point to any sentence that feels long, or NONE.
R5: does every big number have something to compare it to? point to any that does not, or NONE.
R6: which steps show something changing on the stage, not just text?
HOLES: every question you cannot answer from this excerpt alone, or NONE.

Do not use outside knowledge.`;

const models = ['qwen3:4b-instruct-2507-q4_K_M', 'qwen3:30b-a3b-instruct-2507-q4_K_M'];
const out = { scope: 'newcomer: current transcript only (Steps 1-3)', excerpt_chars: excerpt.length, results: [] };
for (const model of models) {
  const res = await fetch('http://localhost:11434/api/generate', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ model, prompt, stream: false, options: { temperature: 0 } }),
  });
  const j = await res.json();
  out.results.push({ model, response: j.response ?? j });
}
writeFileSync('.bot/out/voxt143-coldread.json', JSON.stringify(out, null, 2));
for (const r of out.results) console.log(`== ${r.model}\n${r.response}\n`);
