// Cold-read probe for Voxt Ch.17 Step 6's "looks untranslated" panel (EVAL §0/§3).
// Two fixtures, never overwritten together:
//   COLDREAD=before  pinned 268c76ea transcript, settled stage only (pre-fix, single state)
//   COLDREAD=after   working-tree transcript plus the rendered phase 2 and phase 4
//                    texts from .bot/out/voxt17-step6-matrix.json (run the audit first)
// Each local reader runs twice. A-F grade the sign rules, G grades the combined
// tag + source-echo case; Q1 (retell) and Q4 (animation order) are checked and
// their raw answers kept. Raw text goes to voxt17-step6-coldread-{before,after}.json.
// Run: COLDREAD=after node scripts/voxt17-step6-coldread.mjs
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';

const MODE = process.env.COLDREAD === 'before' ? 'before' : 'after';
const NEG_PIN = '268c76ea';
const MODELS = ['qwen3:4b-instruct-2507-q4_K_M', 'qwen3:30b-a3b-instruct-2507-q4_K_M'];
const ROUNDS = 2;
const EXPECTED = { A: 'retry', B: 'retry', C: 'accept', D: 'retry', E: 'accept', F: 'accept', G: 'retry' };

const read = (path) => MODE === 'before'
  ? execFileSync('git', ['show', `${NEG_PIN}:${path}`], { encoding: 'utf8' })
  : readFileSync(path, 'utf8');
const transcript = read('transcript/voxt/rewrite-and-translate.md');
const block = transcript.split('## Step 6 of 6')[1].split('## Prose')[0];
const caption = block.match(/\*\*Caption\.\*\* (.*)/)[1];
const captionZh = block.match(/\*\*Caption \(zh\)\.\*\* (.*)/)[1];

let stage;
let scope;
if (MODE === 'before') {
  stage = block.split('**On stage.**')[1].split('_footnote:_')[0].trim();
  scope = `Step 6 caption + settled stage text from pinned ${NEG_PIN} (pre-fix, single state)`;
} else {
  const matrix = JSON.parse(readFileSync('.bot/out/voxt17-step6-matrix.json', 'utf8'));
  const en = matrix.combos.find((c) => c.name === 'en desktop direct');
  if (!en?.p2?.texts || !en?.p4?.texts) throw new Error('run scripts/voxt17-step6-untranslated-audit.mjs first');
  const panel = (all) => all.split('SELECTION · NO SPEECH NEEDED')[1]?.split('Sources:')[0]?.trim() ?? all;
  stage = `PHASE 2 (the equality check rejected the answer):\nSELECTION · NO SPEECH NEEDED\n${panel(en.p2.texts)}\n\nPHASE 4 (after the Strict retry):\nSELECTION · NO SPEECH NEEDED\n${panel(en.p4.texts)}`;
  scope = 'Step 6 caption + English desktop selection panel at phase 2 (rejected) and phase 4 (retried)';
}

const prompt = `只看下面这一步的图和两个时刻，别用书外的知识。

标题（英）：${caption}
标题（中）：${captionZh}
图上两个时刻：
${stage}

请回答：
1. 用一句十一二岁孩子会说的话，讲出这一步在做什么。
2. 图上有没有一个词，是读过前 16 章、但没学过编程的孩子可能不懂的？如果有，写出那个词；没有就写「没有」。
3. 这一步有没有需要比较大小的数字？有就写出来，没有就写「没有」。
4. 从 PHASE 2 到 PHASE 4，先发生什么、后发生什么？答案的文字和状态怎么变？请按「答案从「…」变成「…」，状态从「…」变成「…」」写。
5. 下面 7 种答案，要不要再问一次（retry）还是接受（accept）？只输出 7 行，每行形如 A: retry。
   A 答案和原文一模一样。
   B 答案把原文整段不加括号地放在译文旁边。
   C 原文是 Google，答案是 谷歌（Google）。
   D 答案大部分不是目标文字，原文也大部分不是目标文字。
   E 答案外面有〈指令〉标签，标签里只是一个正常译文（没有重复原文）。
   F 答案就是正常译文。
   G 答案外面有〈指令〉标签，标签里是原文整段加译文：see you tomorrow 明天见。
6. 还有哪个词、框或数字看不懂？没有就写「没有」。`;

const parse = (text) => Object.fromEntries([...text.matchAll(/([A-G])\s*[:：]\s*(retry|accept)/gi)].map((m) => [m[1].toUpperCase(), m[2].toLowerCase()]));

const reviewQ1 = (raw) => {
  const translate = /(翻译|translate|译文)/i.test(raw);
  const again = /(再问|重试|重来|再试|again|retry)/i.test(raw);
  return { translate, again, ok: translate && again };
};
const reviewQ4 = (raw) => {
  const see = /see you tomorrow/i.test(raw);
  const tomorrow = /明天见/.test(raw);
  const sourceEcho = see || /(原文一样|一样|same as the source)/i.test(raw);
  const reject = /(reject|拒绝|一样|same)/i.test(raw);
  const translated = /(translat|翻译|译好|译文|正确|接受)/i.test(raw);
  const transition = [...raw.matchAll(/see you tomorrow/gi)].some((m) => {
    const after = raw.slice(m.index, m.index + 90);
    return /明天见/.test(after) && /(变成|到|->|→|to)/i.test(after);
  });
  const order = sourceEcho && tomorrow && (see ? transition : true);
  const reverse = /明天见[^。\n]{0,30}(变成|to|->|→)[^。\n]{0,30}see you tomorrow/i.test(raw);
  return { see, sourceEcho, tomorrow, reject, translated, order, reverse, ok: sourceEcho && tomorrow && reject && translated && order && !reverse };
};

const results = { mode: MODE, scope, prompt, expected: EXPECTED, rounds: ROUNDS, readers: [] };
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
    const q1 = reviewQ1(raw);
    const q4 = MODE === 'after' ? reviewQ4(raw) : null;
    const roundBad = Boolean(error) || mismatches.length > 0 || !q1.ok || (q4 && !q4.ok);
    if (roundBad) bad++;
    reader.rounds.push({ round, got, mismatches, q1, q4, error, raw: raw.trim() });
    const q4Text = q4 ? (q4.ok ? 'ok' : `FAIL order/reject/translated (${Object.entries(q4).filter(([k, v]) => k !== 'ok' && !v).map(([k]) => k).join(',')})`) : 'unscored (single-state fixture)';
    console.log(`${model} round ${round}: probes=${Object.keys(EXPECTED).length - mismatches.length}/${Object.keys(EXPECTED).length} q1=${q1.ok ? 'ok' : 'FAIL'} q4=${q4Text}${error ? ' ERROR ' + error : ''}`);
    for (const k of Object.keys(EXPECTED)) console.log(`  ${k} expected=${EXPECTED[k]} got=${got[k] ?? '(none)'}`);
  }
  results.readers.push(reader);
}
mkdirSync('.bot/out', { recursive: true });
const out = `.bot/out/voxt17-step6-coldread-${MODE}.json`;
writeFileSync(out, JSON.stringify(results, null, 2) + '\n');
console.log(`raw replies: ${out}`);
process.exit(bad ? 1 : 0);
