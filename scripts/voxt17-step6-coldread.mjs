// Cold-read probe for Voxt Ch.17 Step 6's "looks untranslated" panel (EVAL §0/§3).
// Feeds only this step's captions and stage text to two local readers, asks for a
// child-level restatement, the new bracket exception, the other signs, and what
// changes between two moments. Two rounds each; raw replies stay in the result JSON.
// Run: node scripts/voxt17-step6-coldread.mjs
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';

const MODELS = ['qwen3:4b-instruct-2507-q4_K_M', 'qwen3:30b-a3b-instruct-2507-q4_K_M'];
const ROUNDS = 2;

const transcript = readFileSync('transcript/voxt/rewrite-and-translate.md', 'utf8');
const block = transcript.split('## Step 6 of 6')[1].split('## Prose')[0];
const stage = block.split('**On stage.**')[1].split('_footnote:_')[0].trim();
const caption = block.match(/\*\*Caption\.\*\* (.*)/)[1];
const captionZh = block.match(/\*\*Caption \(zh\)\.\*\* (.*)/)[1];

const EXPECTED = { A: 'retry', B: 'retry', C: 'accept', D: 'retry', E: 'accept', F: 'accept' };

const prompt = `只看下面这一步的图和标题，别用书外的知识。

标题（英）：${caption}
标题（中）：${captionZh}
图上的字：
${stage}

请回答：
1. 用一句十一二岁孩子会说的话，讲出这一步在做什么。
2. 图上有没有一个词，是读过前 16 章、但没学过编程的孩子可能不懂的？有就写出来，没有就写「没有」。
3. 这一步有没有需要比较大小的数字？有就写出来，没有就写「没有」。
4. 两个时刻之间，图上哪一样东西变了？（例如答案的颜色、状态文字、面板）
5. 下面 6 种答案，要不要再问一次（retry）还是接受（accept）？只输出 6 行，每行形如 A: retry。
   A 答案和原文一模一样。
   B 答案把原文整段不加括号地放在译文旁边。
   C 原文是 Google，答案是 谷歌（Google）。
   D 答案大部分不是目标文字，原文也大部分不是目标文字。
   E 答案外面有〈指令〉标签，但标签里是正常译文。
   F 答案就是正常译文。
6. 还有哪个词、框或数字看不懂？没有就写「没有」。`;

const parse = (text) => Object.fromEntries([...text.matchAll(/([A-F])\s*[:：]\s*(retry|accept)/gi)].map((m) => [m[1].toUpperCase(), m[2].toLowerCase()]));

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
writeFileSync('.bot/out/voxt17-step6-coldread-results.json', JSON.stringify(results, null, 2) + '\n');
console.log('raw replies: .bot/out/voxt17-step6-coldread-results.json');
process.exit(bad ? 1 : 0);
