// Voxt-140 declared-scope cold read: only Step 7's caption and stage words,
// no deep dive, no later steps. Text-only proxy, not a real child.
import { readFileSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';

const md = readFileSync('transcript/voxt/meeting-live-and-final.md', 'utf8');
const start = md.indexOf('## Step 7 of 7');
const end = md.indexOf('## Prose', start);
let body = md.slice(start, end);
body = body.replace(/^## Step 7 of 7\s*/, '').replace(/\*\*Caption \(zh\)\.\*\*.*$/m, '').trim();
const prompt = `You are a careful 11-year-old reader. You see only this one step of a tutorial: the caption and the words on the stage. You do not see the deep dive or any later step.
Read it and answer three lines, short:
1. RESTATE: In one sentence, when is a mic line called an echo?
2. NUMBERS: What is the mic line's span, the widened window, and the system line's span? Which system line is counted, and why?
3. QUESTIONS: List anything you still cannot understand. If none, write NONE.

--- STEP ---
${body}
--- END STEP ---`;
const req = JSON.stringify({ model: process.env.MODEL || 'qwen3:4b-instruct-2507-q4_K_M', prompt, stream: false, options: { temperature: 0, num_predict: 320 } });
let text = '';
try {
  text = execFileSync('curl', ['-s', 'http://localhost:11434/api/generate', '-H', 'Content-Type: application/json', '--data-binary', req], { encoding: 'utf8', maxBuffer: 20 * 1024 * 1024, timeout: 300000 });
  text = JSON.parse(text).response || '';
} catch (e) { text = 'ERROR ' + e.message; }
writeFileSync(process.env.OUT || '.bot/out/voxt140-coldread.json', JSON.stringify({ scope: 'Step 7 caption + stage words only', input: body, answer: text.trim() }, null, 2));
console.log(text.trim());
