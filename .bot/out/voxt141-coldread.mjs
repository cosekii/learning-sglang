import { readFileSync, writeFileSync } from 'node:fs';

const transcript = readFileSync('transcript/voxt/meeting-live-and-final.md', 'utf8');
const start = transcript.indexOf('## Step 1 of 7');
const end = transcript.indexOf('## Step 3 of 7');
const excerpt = transcript.slice(start, end).trim();

const prompt = `You are an 11-year-old reader who has not studied programming and knows only this excerpt from a tutorial. The scope is "newcomer: current transcript only" (Steps 1 and 2 of this chapter).

${excerpt}

Answer in four parts, using only the excerpt:
R1: one plain sentence a kid would say, describing what happens when the live stream gets old or stuck (the ROTATION part of Step 2).
Q2: what two situations make the stream rotate?
Q3: if the new stream fails to open, what happens?
HOLES: every word or question you cannot answer from this excerpt alone. Write NONE if there are none. Do not use outside knowledge.`;

const models = ['qwen3:4b-instruct-2507-q4_K_M', 'qwen3:30b-a3b-instruct-2507-q4_K_M'];
const out = { scope: 'newcomer: current transcript only (Steps 1-2)', prompt_excerpt_chars: excerpt.length, results: [] };
for (const model of models) {
  const res = await fetch('http://localhost:11434/api/generate', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ model, prompt, stream: false, options: { temperature: 0 } }),
  });
  const j = await res.json();
  out.results.push({ model, response: j.response ?? j });
}
writeFileSync('.bot/out/voxt141-coldread.json', JSON.stringify(out, null, 2));
console.log(JSON.stringify(out, null, 2));
