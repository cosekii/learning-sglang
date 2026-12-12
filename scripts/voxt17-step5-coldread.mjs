// Cold-read probe for Voxt Ch.17 Step 5's answer-shape table (EVAL §0 R1, §3).
// Feeds only the step's caption and stage text to two local readers and checks every
// input family the table must teach, including the empty request and a selection with
// an earlier turn but no typed or spoken instruction. Each model runs twice; the
// prompts, expected mapping and both rounds' raw replies are kept in the result JSON.
// Run: node scripts/voxt17-step5-coldread.mjs
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';

const MODELS = ['qwen3:4b-instruct-2507-q4_K_M', 'qwen3:30b-a3b-instruct-2507-q4_K_M'];
const ROUNDS = 2;
const EXPECTED = {
  A: 'plain',
  B: 'plain',
  C: 'titled',
  D: 'nothing sent',
  E: 'nothing sent',
  F: 'nothing sent',
  G: 'nothing sent',
};

const transcript = readFileSync('transcript/voxt/rewrite-and-translate.md', 'utf8');
const block = transcript.split('## Step 5 of 6')[1].split('## Step 6 of 6')[0];
const stage = block.split('**On stage.**')[1].split('_footnote:_')[0].trim();
const caption = block.match(/\*\*Caption\.\*\* (.*)/)[1];
const captionZh = block.match(/\*\*Caption \(zh\)\.\*\* (.*)/)[1];

const prompt = `只看下面这一步的图和标题，别用书外的知识。

标题（英）：${caption}
标题（中）：${captionZh}
图上的字：
${stage}

请判断下面 7 种情况，每种答案卡最后显示什么：titled（带标题的卡）、plain（纯文本）、nothing sent（不发）。只输出 7 行，每行形如 A: plain。
A 你选中了一段文字，又补打了字，也说了话。
B 你没选区，补打了字，也说了话。
C 你只补打了字，没选区，也没上一轮。
D 你只选中了文字，没补打也没说话。
E 只有上一轮，没补打也没说话。
F 没选区、没上一轮、没补打、也没说话。
G 你选中了文字，也有上一轮，但没补打也没说话。`;

const parse = (text) => Object.fromEntries([...text.matchAll(/([A-G])\s*[:：]\s*(titled|plain|nothing sent)/gi)].map((m) => [m[1].toUpperCase(), m[2].toLowerCase()]));

const results = { prompt, expected: EXPECTED, rounds: ROUNDS, readers: [] };
let bad = 0;
for (const model of MODELS) {
  const reader = { model, rounds: [] };
  for (let round = 1; round <= ROUNDS; round++) {
    let raw = '';
    let error = null;
    try {
      raw = execFileSync('ollama', ['run', model, prompt], { encoding: 'utf8', timeout: 300000, maxBuffer: 10 * 1024 * 1024 });
    } catch (e) {
      error = String(e).slice(0, 300);
    }
    const got = parse(raw);
    const mismatches = Object.keys(EXPECTED).filter((k) => got[k] !== EXPECTED[k]);
    if (error || mismatches.length) bad++;
    reader.rounds.push({ round, got, mismatches, error, raw: raw.trim() });
    console.log(`${model} round ${round}: ${error ? 'ERROR ' + error : mismatches.length ? 'FAIL ' + mismatches.join(',') : 'PASS'}`);
    for (const k of Object.keys(EXPECTED)) console.log(`  ${k} expected=${EXPECTED[k]} got=${got[k] ?? '(none)'}`);
  }
  results.readers.push(reader);
}
mkdirSync('.bot/out', { recursive: true });
writeFileSync('.bot/out/voxt17-step5-coldread-results.json', JSON.stringify(results, null, 2) + '\n');
console.log(`raw replies: .bot/out/voxt17-step5-coldread-results.json`);
process.exit(bad ? 1 : 0);
