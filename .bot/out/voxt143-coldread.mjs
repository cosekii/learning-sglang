import { readFileSync, writeFileSync } from 'node:fs';

const transcript = readFileSync('transcript/voxt/meeting-speaker-labels.md', 'utf8');
const start = transcript.indexOf('## Step 1 of 6');
const end = transcript.indexOf('## Step 4 of 6');
const current = transcript.slice(start, end).trim();

const earlier = `## Earlier ready chapters (read in order)

- Chapter 1 "One dictation" (single voice input): a dictation is one normal voice-input request: press the key, speak, text appears.
- Chapter 12 Step 1 "Three meeting capture modes": "The capture mode decides what a meeting records: you, the Mac's sound, or both." A full meeting records "microphone + system audio" as two tracks.
- Chapter 12 Step 2 "Where the two tracks come from": "The system track is the sound the Mac plays, mixed into one mono stream." The microphone track comes from capture.start and holds your voice; both paths end in two separate tracks.
- Chapter 13 Step 1 "One meeting, read twice": "Every meeting is read twice: live while you talk, final after it ends."
- Chapter 13 Step 3 "The final pass": "When the meeting ends, the final pass re-reads the tracks one at a time. A failed track keeps its error and the pass runs the next."`;

const prompt = `You are an 11-year-old reader working through the book in order. Scope: sequential — you have read the earlier ready chapters, whose definitions are below, and then the current chapter's Steps 1-3.

${earlier}

## Current chapter, Steps 1-3

${current}

Answer these lines, short, using only the earlier definitions and this excerpt:
R1: one plain sentence a kid would say describing what Step 1 shows.
R2: does any step introduce more than one new idea? name the step and the ideas, or NONE.
R3: list any term still not explained by the earlier definitions or this excerpt, or NONE.
R4: are the captions short? point to any sentence that feels long, or NONE.
R5: does every big number have something to compare it to? point to any that does not, or NONE.
R6: which steps show something changing on the stage, not just text?
HOLES: every question you cannot answer from the earlier definitions and this excerpt, or NONE.

Do not use outside knowledge.`;

const models = ['qwen3:4b-instruct-2507-q4_K_M', 'qwen3:30b-a3b-instruct-2507-q4_K_M'];
const out = { scope: 'sequential: earlier ready-chapter definitions + current Steps 1-3', excerpt_chars: current.length, earlier_chars: earlier.length, results: [] };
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
