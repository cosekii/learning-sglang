import { readFileSync, writeFileSync } from 'node:fs';

const read = (p) => readFileSync(p, 'utf8');
const stepSpan = (md, from, to = from) => {
  const marks = [...md.matchAll(/^## Step (\d+) of (\d+)/gm)];
  const start = marks.find((m) => Number(m[1]) === from);
  const next = marks.find((m) => Number(m[1]) === to + 1);
  if (!start) return '';
  return md.slice(start.index, next ? next.index : undefined).trim();
};

// Real earlier transcripts, no injected definitions.
const oneDictation = read('transcript/voxt/one-dictation.md').trim();
const liveFinal = ['1', '3']
  .map((n) => stepSpan(read('transcript/voxt/meeting-live-and-final.md'), Number(n)))
  .join('\n\n');

const models = ['qwen3:4b-instruct-2507-q4_K_M', 'qwen3:30b-a3b-instruct-2507-q4_K_M'];
const out = { scope: 'sequential real transcripts: one-dictation, Ch.13 Steps 1/3, Ch.15 Steps 1..tested', results: [] };
for (const tested of [3, 4, 5]) {
  const summary = read('transcript/voxt/meeting-summary-and-export.md');
  const current = stepSpan(summary, 1, tested);
  const prompt = `You are an 11-year-old reader working through the book in order. You have read the earlier chapter and step transcripts below, then this chapter's Steps 1–${tested}. Only Step ${tested} is being tested.

## Earlier chapter: one-dictation
${oneDictation}

## Earlier chapter: meeting-live-and-final, Steps 1 and 3
${liveFinal}

## Current chapter: meeting-summary-and-export, Steps 1–${tested}
${current}

Answer these lines about Step ${tested} only, short, using only the text above:
R1: one plain sentence a kid would say describing what Step ${tested} shows.
R2: does Step ${tested} introduce more than one new idea? name the ideas, or NONE.
R3: list any term in Step ${tested} that this text still does not explain, or NONE.
R4: are the captions short? point to any sentence in Step ${tested} that feels long, or NONE.
R5: does every big number in Step ${tested} have something to check or compare it to? point to any that does not, or NONE.
HOLES: every question you cannot answer from this text, or NONE.

Do not use outside knowledge.`;
  for (const model of models) {
    const res = await fetch('http://localhost:11434/api/generate', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ model, prompt, stream: false, options: { temperature: 0 } }),
    });
    const j = await res.json();
    out.results.push({ tested, model, excerpt_chars: current.length, response: j.response ?? j });
    console.log(`== step ${tested} ${model}\n${j.response ?? ''}\n`);
  }
}
writeFileSync('.bot/out/voxt15-coldread.json', JSON.stringify(out, null, 2));
