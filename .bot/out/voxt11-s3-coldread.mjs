// Independent reader check for Voxt Ch.11 Step 3. A separate text model sees only this
// step's captions and stage text (no deep dive, no source notes), retells it in one
// sentence, then lists what it cannot follow.
import { readFileSync, writeFileSync } from 'node:fs';

const md = readFileSync('transcript/voxt/models-and-app-updates.md', 'utf8');
const blocks = md.split(/^## Step /m).slice(1).map((b) => `## Step ${b}`.split(/^## Prose/m)[0].trim());
const steps = Object.fromEntries(blocks.map((b) => [Number(b.match(/^## Step (\d+)/)[1]), b]));

const prompt = (text) => `You are a careful reader who has read only the tutorial steps below and nothing else. Do not use outside knowledge and do not guess. First write one sentence, in the voice of an 11-year-old, saying what happens in this step (one short sentence, no jargon). Then list every question you still have about what happens and why, in four groups: (1) a word, box, or name you cannot identify; (2) a number you cannot check from the text; (3) a step in the mechanism you cannot follow; (4) a place where two lines disagree. Quote the exact line for each question. Do not answer the questions. If a group is empty, write "none". Output only the retelling and the list.

${text}`;

const ask = async (model, text) => {
  const res = await fetch('http://localhost:11434/api/generate', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ model, prompt: prompt(text), stream: false, think: false, options: { temperature: 0, num_predict: 900 } }),
  });
  const data = await res.json();
  return (data.response ?? '').trim();
};

const out = [];
for (const model of ['qwen3:30b-a3b-instruct-2507-q4_K_M', 'qwen3:4b-instruct-2507-q4_K_M']) {
  const response = await ask(model, steps[3]);
  out.push({ model, label: 'step3', response });
  console.log(`## ${model} step3\n${response}\n`);
}
writeFileSync('.bot/out/voxt11-s3-coldread.json', JSON.stringify(out, null, 2));
if (out.some((r) => !r.response)) process.exitCode = 1;
