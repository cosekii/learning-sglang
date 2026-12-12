// Cold-read probe for Voxt Ch.17 Step 6 (EVAL §0/§3).
//   COLDREAD=before  pinned 268c76ea transcript, settled stage only (pre-fix, single state)
//   COLDREAD=after   working-tree transcript + rendered selection panel at phase 2 and 4
//                    from .bot/out/voxt17-step6-matrix.json (run the audit first)
//   COLDREAD=selftest  synthetic negative control: A-H correct but Q1/Q4 blank or reversed
// Each local reader runs twice. A-G/H grade the three signs, the tag normal/echo cases,
// the English->Chinese retry and the Chinese->Chinese accept. Each numbered answer is
// parsed separately; Q1/Q2/Q3/Q4/Q6 grade only their own section. Raw text goes to
// voxt17-step6-coldread-{before,after}.json.
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';

const MODE = process.env.COLDREAD || 'after';
const NEG_PIN = '268c76ea';
const MODELS = ['qwen3:4b-instruct-2507-q4_K_M', 'qwen3:30b-a3b-instruct-2507-q4_K_M'];
const ROUNDS = 2;
const EXPECTED = { A: 'retry', B: 'retry', C: 'accept', D: 'retry', E: 'accept', F: 'accept', G: 'retry', H: 'accept' };

const read = (path) => MODE === 'before'
  ? execFileSync('git', ['show', `${NEG_PIN}:${path}`], { encoding: 'utf8' })
  : readFileSync(path, 'utf8');

let prompt;
let scope;
if (MODE === 'before') {
  const transcript = read('transcript/voxt/rewrite-and-translate.md');
  const block = transcript.split('## Step 6 of 6')[1].split('## Prose')[0];
  const caption = block.match(/\*\*Caption\.\*\* (.*)/)[1];
  const captionZh = block.match(/\*\*Caption \(zh\)\.\*\* (.*)/)[1];
  const stage = block.split('**On stage.**')[1].split('_footnote:_')[0].trim();
  scope = `Step 6 caption + settled stage text from pinned ${NEG_PIN} (pre-fix, single state)`;
  prompt = `只看下面这一步的图，别用书外的知识。这个例子是英文原文 see you tomorrow 翻成中文（目标语言中文）。\n\n标题（英）：${caption}\n标题（中）：${captionZh}\n图上的字：\n${stage}\n\n请回答：\n1. 用一句十一二岁孩子会说的话，讲出这一步在做什么。\n2. 图上有没有一个词，是读过前 16 章、但没学过编程的孩子可能不懂的？如果有，写出那个词；没有就写「没有」。\n3. 这一步有没有需要比较大小的数字？有就写出来，没有就写「没有」。\n4. 两个时刻之间答案的文字和状态怎么变？请按「答案从「…」变成「…」，状态从「…」变成「…」」写。\n5. 下面 8 种答案，要不要再问一次（retry）还是接受（accept）？只输出 8 行，每行形如 A: retry。\n   A 英文原文 see you tomorrow 的答案还是 see you tomorrow。\n   B 答案把原文整段不加括号地放在译文旁边。\n   C 原文是 Google，答案是 谷歌（Google）。\n   D 答案大部分不是目标文字，原文也大部分不是目标文字。\n   E 答案外面有〈指令〉标签，标签里只是一个正常译文（没有重复原文）。\n   F 答案就是正常译文。\n   G 答案外面有〈指令〉标签，标签里是原文整段加译文：see you tomorrow 明天见。\n   H 原文是中文 明天见，目标也是中文，答案还是 明天见。\n6. 还有哪个词、框或数字看不懂？没有就写「没有」。`;
} else {
  const transcript = read('transcript/voxt/rewrite-and-translate.md');
  const block = transcript.split('## Step 6 of 6')[1].split('## Prose')[0];
  const caption = block.match(/\*\*Caption\.\*\* (.*)/)[1];
  const captionZh = block.match(/\*\*Caption \(zh\)\.\*\* (.*)/)[1];
  const matrix = JSON.parse(readFileSync('.bot/out/voxt17-step6-matrix.json', 'utf8'));
  const en = matrix.combos.find((c) => c.name === 'en desktop direct');
  if (!en?.p2?.texts || !en?.p4?.texts) throw new Error('run scripts/voxt17-step6-untranslated-audit.mjs first');
  const panel = (all) => all.split('SELECTION · NO SPEECH NEEDED')[1]?.split('Sources:')[0]?.trim() ?? all;
  const stage = `PHASE 2 (the equality check rejected the answer):\nSELECTION · NO SPEECH NEEDED\n${panel(en.p2.texts)}\n\nPHASE 4 (after the Strict retry):\nSELECTION · NO SPEECH NEEDED\n${panel(en.p4.texts)}`;
  scope = 'Step 6 caption + English desktop selection panel at phase 2 (rejected) and phase 4 (retried)';
  prompt = `只看下面这一步的图和两个时刻，别用书外的知识。这个例子是英文原文 see you tomorrow 翻成中文（目标语言中文）。\n\n标题（英）：${caption}\n标题（中）：${captionZh}\n图上两个时刻：\n${stage}\n\n请回答：\n1. 用一句十一二岁孩子会说的话，讲出这一步在做什么。\n2. 图上有没有一个词，是读过前 16 章、但没学过编程的孩子可能不懂的？如果有，写出那个词；没有就写「没有」。\n3. 这一步有没有需要比较大小的数字？有就写出来，没有就写「没有」。\n4. 从 PHASE 2 到 PHASE 4，先发生什么、后发生什么？答案的文字和状态怎么变？请按「答案从「…」变成「…」，状态从「…」变成「…」」写。\n5. 下面 8 种答案，要不要再问一次（retry）还是接受（accept）？只输出 8 行，每行形如 A: retry。\n   A 英文原文 see you tomorrow 的答案还是 see you tomorrow。\n   B 答案把原文整段不加括号地放在译文旁边。\n   C 原文是 Google，答案是 谷歌（Google）。\n   D 答案大部分不是目标文字，原文也大部分不是目标文字。\n   E 答案外面有〈指令〉标签，标签里只是一个正常译文（没有重复原文）。\n   F 答案就是正常译文。\n   G 答案外面有〈指令〉标签，标签里是原文整段加译文：see you tomorrow 明天见。\n   H 原文是中文 明天见，目标也是中文，答案还是 明天见。\n6. 还有哪个词、框或数字看不懂？没有就写「没有」。`;
}

const section = (raw, n) => {
  const marks = [...raw.matchAll(/(?:^|\n)\s*([1-6])[.、]\s*/g)];
  const at = marks.findIndex((m) => Number(m[1]) === n);
  if (at < 0) return '';
  const start = marks[at].index + marks[at][0].length;
  const end = at + 1 < marks.length ? marks[at + 1].index : raw.length;
  return raw.slice(start, end).trim();
};
const parse = (text) => Object.fromEntries([...text.matchAll(/([A-H])\s*[:：]\s*(retry|accept)/gi)].map((m) => [m[1].toUpperCase(), m[2].toLowerCase()]));
const reviewQ1 = (sec) => {
  const subject = /(翻译|translate|译文|答案|回答|原文|没译|一样|same)/i.test(sec);
  const again = /(再问|重试|重来|再试|again|retry)/i.test(sec);
  return { sec, subject, again, ok: subject && again };
};
const reviewQ2 = (sec) => {
  const none = /没有/.test(sec);
  const named = sec.match(/有[：:]?\s*([^。\n]+)/)?.[1]?.trim() ?? '';
  const earlier = /(Rewrite|Translate|Strict|翻译|标签|括号|原文|译文|目标语言|中文|英文)/i.test(named);
  return { sec, none, named, ok: none || (Boolean(named) && earlier) };
};
const reviewQ3 = (sec) => ({ sec, ok: /没有/.test(sec) });
const reviewQ6 = (sec) => ({ sec, ok: /没有/.test(sec) });
const reviewQ4 = (sec) => {
  const see = /see you tomorrow/i.test(sec);
  const tomorrow = /明天见/.test(sec);
  const sourceEcho = see || /(原文一样|一样|same as the source)/i.test(sec);
  const reject = /(reject|拒绝|一样|same)/i.test(sec);
  const translated = /(translat|翻译|译好|译文|正确|接受|accept)/i.test(sec);
  const transition = [...sec.matchAll(/see you tomorrow/gi)].some((m) => {
    const after = sec.slice(m.index, m.index + 90);
    return /明天见/.test(after) && /(变成|到|->|→|to)/i.test(after);
  });
  const order = sourceEcho && tomorrow && (see ? transition : true);
  const reverse = /明天见[^。\n]{0,30}(变成|to|->|→)[^。\n]{0,30}see you tomorrow/i.test(sec);
  return { sec, see, sourceEcho, tomorrow, reject, translated, transition, reverse, ok: sourceEcho && tomorrow && reject && translated && order && !reverse };
};

const grade = (raw) => {
  const got = parse(section(raw, 5));
  const mismatches = Object.keys(EXPECTED).filter((k) => got[k] !== EXPECTED[k]);
  const q1 = reviewQ1(section(raw, 1));
  const q2 = reviewQ2(section(raw, 2));
  const q3 = reviewQ3(section(raw, 3));
  const q4 = MODE === 'after' ? reviewQ4(section(raw, 4)) : { sec: section(raw, 4), unscored: true, ok: true };
  const q6 = reviewQ6(section(raw, 6));
  return { got, mismatches, q1, q2, q3, q4, q6, ok: !mismatches.length && q1.ok && q2.ok && q3.ok && q4.ok && q6.ok };
};

if (MODE === 'selftest') {
  const good = `1. 它在说翻译，看着没译就再问一次。\n2. 没有\n3. 没有\n4. 答案从 see you tomorrow 变成 明天见，状态从拒绝变成接受。\n5. A: retry\nB: retry\nC: accept\nD: retry\nE: accept\nF: accept\nG: retry\nH: accept\n6. 没有`;
  const bad = `1. \n2. 没有\n3. 没有\n4. 答案从 明天见 变成 see you tomorrow，状态从接受变成拒绝。\n5. A: retry\nB: retry\nC: accept\nD: retry\nE: accept\nF: accept\nG: retry\nH: accept\n6. 没有`;
  const g = grade(good), b = grade(bad);
  if (!g.ok) { console.error('selftest failed: the good fixture should pass'); process.exit(1); }
  if (b.ok) { console.error('selftest failed: the blank/reversed Q1/Q4 fixture should fail'); process.exit(1); }
  console.log('selftest ok: good fixture passes; blank Q1 and reversed Q4 fail while A-H are correct');
  process.exit(0);
}

const results = { mode: MODE, scope, prompt, expected: EXPECTED, rounds: ROUNDS, readers: [] };
let bad = 0;
for (const model of MODELS) {
  const reader = { model, rounds: [] };
  for (let round = 1; round <= ROUNDS; round++) {
    let raw = '';
    let error = null;
    try {
      const res = await fetch('http://127.0.0.1:11434/api/generate', {
        method: 'POST',
        body: JSON.stringify({ model, prompt, stream: false, options: { temperature: 0 } }),
      });
      if (!res.ok) throw new Error(`ollama ${res.status}`);
      raw = (await res.json()).response ?? '';
    } catch (e) {
      error = String(e).slice(0, 300);
    }
    const g = grade(raw);
    const roundBad = Boolean(error) || !g.ok;
    if (roundBad) bad++;
    reader.rounds.push({ round, ...g, error, raw: raw.trim() });
    const q4Text = g.q4.unscored ? 'unscored (single-state fixture)' : (g.q4.ok ? 'ok' : 'FAIL');
    console.log(`${model} round ${round}: probes=${Object.keys(EXPECTED).length - g.mismatches.length}/${Object.keys(EXPECTED).length} q1=${g.q1.ok ? 'ok' : 'FAIL'} q2=${g.q2.ok ? 'ok' : 'FAIL'} q3=${g.q3.ok ? 'ok' : 'FAIL'} q4=${q4Text} q6=${g.q6.ok ? 'ok' : 'FAIL'}${error ? ' ERROR ' + error : ''}`);
  }
  results.readers.push(reader);
}
mkdirSync('.bot/out', { recursive: true });
const out = `.bot/out/voxt17-step6-coldread-${MODE}.json`;
writeFileSync(out, JSON.stringify(results, null, 2) + '\n');
console.log(`raw replies: ${out}`);
process.exit(bad ? 1 : 0);
