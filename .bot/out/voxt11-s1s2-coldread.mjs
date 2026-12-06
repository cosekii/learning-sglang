// Independent reader check for Voxt Ch.11 Steps 1-2. A separate text model sees only the
// step captions and stage text (no deep dive, no source notes) and lists what it cannot follow.
import { readFileSync, writeFileSync } from 'node:fs';

const md = readFileSync('transcript/voxt/models-and-app-updates.md', 'utf8');
const blocks = md.split(/^## Step /m).slice(1).map((b) => `## Step ${b}`.split(/^## Prose/m)[0].trim());
const steps = Object.fromEntries(blocks.map((b) => [Number(b.match(/^## Step (\d+)/)[1]), b]));

const prompt = (text) => `You are a careful reader who has read only the tutorial steps below and nothing else. Do not use outside knowledge and do not guess. After reading, list every question you still have about what happens and why. Use four groups: (1) a word, box, or name you cannot identify; (2) a number you cannot check from the text; (3) a step in the mechanism you cannot follow; (4) a place where two lines disagree. Quote the exact line for each question. Do not answer the questions. If a group is empty, write "none". Output only the list.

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
  for (const [label, text] of [['step1', steps[1]], ['step1-2', `${steps[1]}\n\n${steps[2]}`]]) {
    const response = await ask(model, text);
    out.push({ model, label, response });
    console.log(`## ${model} ${label}\n${response}\n`);
  }
}
writeFileSync('.bot/out/voxt11-s1s2-coldread.json', JSON.stringify(out, null, 2));
if (out.some((r) => !r.response)) process.exitCode = 1;
