// Cold-read A/B for Voxt Ch.40 find-search count wording.
// Usage: node .bot/out/voxt-findsearch-count-coldread.mjs <before|after> [model]
// Scope: newcomer who has read ONLY the current chapter (Steps 1-5). Temp 0.
import fs from 'node:fs';
const state = process.argv[2];
const model = process.argv[3] || 'qwen3:4b-instruct-2507-q4_K_M';
if (!['before','after'].includes(state)) { console.error('state must be before|after'); process.exit(2); }
const scope = fs.readFileSync('transcript/voxt/find-search.md','utf8');
const question =
  'Scope: newcomer who has read ONLY this chapter (Inside Voxt Ch.40 "find-search", Steps 1-5); no other chapters, no code. Answer honestly in English using only this text.\n' +
  'Q1 In one plain sentence, what does this chapter show?\n' +
  'Q2 When I type a word, what turns red, and what does Return do?\n' +
  'Q3 The chapter says Chinese is matched one character at a time, not one byte at a time. What is a byte, and why does it matter here?\n' +
  'Q4 List any word or symbol you did NOT understand from this chapter alone (write NONE if none).\n' +
  'Q5 On the stage it shows the count "1 of 3". What exactly does "1 of 3" mean here?\n' +
  'Q6 Anything that looked wrong or contradictory?\n';
const prompt = question + '\nCHAPTER TEXT:\n' + scope;
const body = JSON.stringify({ model, prompt, stream: false, options: { temperature: 0 } });
const res = await fetch('http://localhost:11434/api/generate', { method:'POST', headers:{'Content-Type':'application/json'}, body });
if (!res.ok) { console.error('ollama http', res.status); process.exit(1); }
const j = await res.json();
const out = {
  state, model, scope: 'newcomer: current chapter Voxt Ch.40 find-search Steps 1-5 only',
  temperature: 0, generatedAt: new Date().toISOString(),
  question, prompt, response: j.response,
};
const path = `.bot/out/voxt-findsearch-count-coldread/${state}.json`;
fs.writeFileSync(path, JSON.stringify(out, null, 2));
console.log('wrote', path);
console.log(j.response);
