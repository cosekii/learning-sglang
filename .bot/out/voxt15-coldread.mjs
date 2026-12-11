import { readFileSync, writeFileSync } from 'node:fs';

const transcript = readFileSync('transcript/voxt/meeting-summary-and-export.md', 'utf8');
const start = transcript.indexOf('## Step 1 of 6');
const end = transcript.indexOf('## Step 4 of 6');
const current = transcript.slice(start, end).trim();

const earlier = `## Earlier ready chapters (read in order)

- Chapter 1 "One dictation": a dictation is one normal voice-input request: press the key, speak, text appears at the cursor.
- Chapter 8 "Your small dictionary": a term has a standard spelling and aliases; a dictionary can turn a misheard alias into the term.
- Chapter 13 Step 1 "One meeting, read twice": "Every meeting is read twice: live while you talk, final after it ends."
- Chapter 13 Step 3 "The final pass": after the meeting ends, the final pass re-reads the saved tracks one at a time; a track that succeeds replaces its live lines with final lines, a track that fails keeps its live lines.
- Chapter 15 Step 1 "After the meeting: the chain": the stored transcript is five lines with a time and a speaker (Me or Speaker 1); correct and summarize run by themselves in that order, ask and export wait for a click; a failed correction still leads to a summary on the recognized text.
- Chapter 15 Step 2 "Correct: in batches": the lines go to the language model as a JSON list, at most 250 lines or 20,000 runes a request; rune = one character. A line the answer skips keeps its recognized text; times, speakers and order never change, only words. The dictionary turns Preeya into Priya.`;

const prompt = `You are an 11-year-old reader working through the book in order. Scope: sequential — you have read the earlier chapters defined below, then this chapter's Steps 1-3. Only Step 3 is new in this excerpt.

${earlier}

## Current chapter, Steps 1-3 (Step 3 is the step being tested)

${current}

Answer these lines, short, using only the earlier definitions and this excerpt:
R1: one plain sentence a kid would say describing what Step 3 shows.
R2: does Step 3 introduce more than one new idea? name them, or NONE.
R3: list any term in Step 3 still not explained by the earlier definitions or this excerpt, or NONE.
R4: are the captions short? point to any sentence that feels long, or NONE.
R5: does the big number 145 have something to check or compare it to on the stage? point to any number that does not, or NONE.
R6: does Step 3 show things changing on the stage across its phases, not just text appearing? say what changes, or NONE.
HOLES: every question you cannot answer from the earlier definitions and this excerpt, or NONE.

Do not use outside knowledge.`;

const models = ['qwen3:4b-instruct-2507-q4_K_M', 'qwen3:30b-a3b-instruct-2507-q4_K_M'];
const out = { scope: 'sequential: earlier chapters + Ch.15 Steps 1-3; Step 3 tested', excerpt_chars: current.length, earlier_chars: earlier.length, results: [] };
for (const model of models) {
  const res = await fetch('http://localhost:11434/api/generate', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ model, prompt, stream: false, options: { temperature: 0 } }),
  });
  const j = await res.json();
  out.results.push({ model, response: j.response ?? j });
}
writeFileSync('.bot/out/voxt15-coldread.json', JSON.stringify(out, null, 2));
for (const r of out.results) console.log(`== ${r.model}\n${r.response}\n`);
