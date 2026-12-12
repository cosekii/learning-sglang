import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const dir = '.bot/out/voxt22-step3-eval';
const OLLAMA = 'http://localhost:11434/api/generate';

async function gen(model, prompt, images) {
  const res = await fetch(OLLAMA, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ model, prompt, images, stream: false, options: { temperature: 0 } }),
  });
  if (!res.ok) throw new Error(model + ' ' + res.status);
  return (await res.json()).response.trim();
}

// Current chapter transcript, Steps 1-3 only: declared scope "newcomer: current chapter Steps 1-3".
const tx = readFileSync('transcript/voxt/what-home-counted.md', 'utf8');
const parts = tx.split(/\n## Step /).slice(1);
const stepText = parts
  .filter((p) => /^[123] of 6/.test(p))
  .map((p) => '## Step ' + p.trim())
  .join('\n\n');

const coldPrompt = `You are an 11-year-old who has read only the text below. Answer each item with a short answer; do not use knowledge from outside it.
${stepText}

Questions:
Q1: In one plain sentence, what does Step 3 show?
Q2: List the four things one day's entry holds.
Q3: Where do the counts live, and what is left out of that place?
Q4: List any word in Step 3's caption or stage that the text does not explain.
Q5: Say which numbers appear in Step 3 and what each counts.
Q6: Write one question about Step 3 that this text cannot answer, or write NONE.`;

const cold = {};
for (const model of ['qwen3:4b-instruct-2507-q4_K_M', 'qwen3:30b-a3b-instruct-2507-q4_K_M']) {
  cold[model] = await gen(model, coldPrompt);
}

const visionPrompt = `This is one frame of a step-by-step tutorial picture about a Mac app's Home counts. Answer briefly:
V1: Which box or document names are visible?
V2: Which JSON field names are visible?
V3: Is a separate history box with dictated words shown? name them.
V4: In one sentence, what does this frame show?
V5: List each colour you can name and what it marks.`;

const vision = {};
for (const f of readdirSync(dir).filter((f) => f.endsWith('.png')).sort()) {
  const b64 = readFileSync(join(dir, f)).toString('base64');
  vision[f] = await gen('qwen2.5vl:7b', visionPrompt, [b64]);
}

const out = { scope: 'newcomer: current chapter Steps 1-3 transcript only', cold, vision };
writeFileSync(join(dir, 'results.json'), JSON.stringify(out, null, 2));
console.log(JSON.stringify(out, null, 2));
