import { readFileSync, writeFileSync } from 'node:fs';
const read = (p) => readFileSync(p, 'utf8');
const stepSpan = (md, from, to = from) => {
  const marks = [...md.matchAll(/^## Step (\d+) of (\d+)/gm)];
  const start = marks.find((m) => Number(m[1]) === from);
  const next = marks.find((m) => Number(m[1]) === to + 1);
  if (!start) return '';
  return md.slice(start.index, next ? next.index : undefined).trim();
};
// EVAL.md:183 scope: sequential, all previous ready chapters + the current transcript.
const previous = [
  'one-dictation', 'helper-permissions-hotkeys', 'microphone-to-voice-frames',
  'speech-recognition-routes', 'language-model-connection', 'compose-and-cleanup',
  'deliver-text-safely', 'personal-dictionary', 'history-retry-retention',
  'file-transcription', 'models-and-app-updates', 'meeting-capture-modes',
  'meeting-live-and-final', 'meeting-speaker-labels', 'meeting-summary-and-export',
].map((s) => `## Chapter: ${s}\n${read(`transcript/voxt/${s}.md`).trim()}`).join('\n\n');
const chapter = read('transcript/voxt/logs-tests-and-evaluation.md');
const current = stepSpan(chapter, 1, 4);
const models = ['qwen3:4b-instruct-2507-q4_K_M', 'qwen3:30b-a3b-instruct-2507-q4_K_M'];
const out = { scope: 'sequential: all previous ready chapters + current transcript (Ch.16 Steps 1-4); tests Step 4 only', results: [] };
const prompt = `You are an 11-year-old reader working through the book in order. Below are the transcripts of every earlier ready chapter, then this chapter's Steps 1–4. Only Step 4 is being tested.

${previous}

## Current chapter: logs-tests-and-evaluation, Steps 1–4
${current}

Answer these lines about Step 4 only, short, using only the text above:
R1: one plain sentence a kid would say describing what Step 4 shows.
R2: does Step 4 introduce more than one new concept (a thing the reader must learn, not a fact, number, or example)? name the concepts, or NONE.
R3: list any term in Step 4 that this text still does not explain, or NONE.
R4: are the captions short? point to any sentence in Step 4 that feels long, or NONE.
R5: does every big number in Step 4 have something a young reader can feel or compare it to (a familiar time, size, or count)? point to any that does not, or NONE.
HOLES: every question you cannot answer from this text, or NONE.

Do not use outside knowledge.`;
for (const model of models) {
  const res = await fetch('http://localhost:11434/api/generate', {
    method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ model, prompt, stream: false, options: { temperature: 0, num_ctx: 65536 } }),
  });
  const j = await res.json();
  out.results.push({ model, prompt_chars: prompt.length, excerpt_chars: current.length, response: j.response ?? j });
  console.log(`== ${model}\n${j.response ?? JSON.stringify(j)}\n`);
}
writeFileSync('.bot/out/ch16s4-coldread.json', JSON.stringify(out, null, 2));
