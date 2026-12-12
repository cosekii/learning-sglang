import { readFileSync, writeFileSync } from 'node:fs';

const OLLAMA = 'http://localhost:11434/api/generate';
async function gen(model, prompt) {
  const res = await fetch(OLLAMA, {
    method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ model, prompt, stream: false, options: { temperature: 0 } }),
  });
  if (!res.ok) throw new Error(model + ' ' + res.status);
  return (await res.json()).response.trim();
}

const steps13 = (tx) => tx.split(/\n## Step /).slice(1)
  .filter((p) => /^[123] of 6/.test(p))
  .map((p) => '## Step ' + p.trim()).join('\n\n');

const current = steps13(readFileSync('transcript/voxt/what-home-counted.md', 'utf8'));

const prompt = `You are an 11-year-old who has read only the text below. Answer each item briefly; do not use outside knowledge.
SCOPE: newcomer — current chapter Steps 1-3 only.

=== CURRENT CHAPTER, STEPS 1-3 ===
${current}

Questions:
Q1: In one plain sentence, what does Step 3 show?
Q2: List the four things one day's entry holds.
Q3: Where do the counts live, and what is left out of that place?
Q4: List any word in Step 3's caption or stage that the text does not explain. Answer NONE if every term is explained.
Q5: List the four numbers that appear in Step 3 and say what each counts.
Q6: Write one question about Step 3 that this text cannot answer, or write NONE.`;

const models = ['qwen3:4b-instruct-2507-q4_K_M', 'qwen3:30b-a3b-instruct-2507-q4_K_M'];
const out = { scope: 'newcomer: current chapter Steps 1-3 only', after: {} };
for (const m of models) out.after[m] = await gen(m, prompt);
writeFileSync('.bot/out/voxt22-step3-eval/coldread.json', JSON.stringify(out, null, 2));
console.log(JSON.stringify(out, null, 2));
