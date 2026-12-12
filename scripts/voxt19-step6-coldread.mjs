// Naive-reader check for Voxt Ch.19 Step 6 (EVAL §0/§3). Feeds only this
// chapter's Steps 1–5 plus Step 6: no other chapter, no code. Two cases must
// come out right: deleting an entry while its card is open (card stays, only
// the automatic title goes, a user name stays) and restarting afterward (the
// card cannot be rebuilt). Raw answers go to .bot/out/voxt19-step6-coldread-<mode>.json
// (COLDREAD=before|after, default after), so evidence runs do not overwrite each other.
// Run after a transcript: node scripts/voxt19-step6-coldread.mjs
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';

const MODELS = (process.env.MODELS || 'qwen3:4b-instruct-2507-q4_K_M,qwen3:30b-a3b-instruct-2507-q4_K_M').split(',');
const ROUNDS = Number(process.env.ROUNDS || 1);
const MODE = process.env.COLDREAD || 'after';
const transcript = readFileSync('transcript/voxt/answer-cards-and-sessions.md', 'utf8');
const chapter = transcript.split('## Prose')[0].trim();

const prompt = `只看下面这一章的第 1–6 步，别用书外的知识。你还不知道 Voxt 怎么实现，只按图上的字回答。

${chapter}

请按编号回答，每题单独一行起头：
1. 用一句十一二岁孩子会说的话，讲出第 6 步在做什么。
2. 一段对话有两轮，卡片正开着。删掉其中一轮的历史记录：卡片、自动标题、你自己改的名字会各自怎样？
3. 接着把剩下那一轮也删掉，再重启 Voxt：这张卡会回来吗？自动标题会怎样？
4. 如果只删掉两轮里的一轮就重启：这张卡能重建吗？
5. 只看第 1–5 步和这一步，有没有一个词，图上没有用大白话解释过？有就写出那个词；没有就写「没有」。
6. 第 6 步里，卡片上的文字和「历史」谁存谁？只写一句。`;
const section = (raw, n) => {
  const marks = [...raw.matchAll(/(?:^|\n)\s*([1-6])[.、]\s*/g)];
  const at = marks.findIndex((m) => Number(m[1]) === n);
  if (at < 0) return '';
  const start = marks[at].index + marks[at][0].length;
  const end = at + 1 < marks.length ? marks[at + 1].index : raw.length;
  return raw.slice(start, end).trim();
};
const grade = (raw) => {
  const q1 = section(raw, 1);
  const q2 = section(raw, 2);
  const q3 = section(raw, 3);
  const q4 = section(raw, 4);
  const q5 = section(raw, 5);
  const q6 = section(raw, 6);
  const clauses = (t) => t.split(/[。；;，,\n]/).map((c) => c.trim()).filter(Boolean);
  const cardClause = clauses(q2).find((c) => /卡片|card/i.test(c)) ?? q2;
  const nameClause = clauses(q2).find((c) => /名字|name/i.test(c)) ?? q2;
  const titleClauses = clauses(q2).filter((c) => /标题|title/i.test(c));
  const cardStays = /(不会消失|还在|留下|留着|stays|remains)/i.test(cardClause) && !/(消失|没了|被删|disappears|is removed|goes away)/i.test(cardClause.replace(/不会消失|does not disappear/gi, ''));
  const titleStays = titleClauses.some((c) => /(还在|不变|没变|保留|留下|stays|remains|kept)/i.test(c))
    && !titleClauses.some((c) => /(消失|去掉|清掉|变空|没了|变成|goes|cleared|removed|becomes)/i.test(c));
  const nameStays = /(留|在|不变|不会变|stays|remains|unchanged|kept)/i.test(nameClause);
  const q1Ok = q1.length > 8 && /(重启|restart|历史|history)/i.test(q1);
  const lastNoReturn = /(不会|不能|回不来|不回来|cannot|can't|won't|not)/i.test(q3);
  const lastTitleGone = /(标题|title)/i.test(q3) && /(没|消失|去掉|清掉|变空|新会话|不再出现|不会再出现|不会出现|gone|cleared|removed|empty|New session)/i.test(q3);
  const rebuildYes = /(能|会|可以|rebuild|restore|回来|comes back|restored)/i.test(q4) && !/(不能|不会|回不来|cannot|can't|won't)/i.test(q4);
  const noUnknown = /没有|none|no unknown/i.test(q5);
  const storesText = /(历史|history).{0,24}(存|保存|唯一|only copy)|(存|保存在).{0,8}(历史|history)|(卡片|card).{0,16}(不另存|not saved again)/i.test(q6);
  const reversedStorage = /(历史|history).{0,12}(不保存|不存|does not store|doesn't store)/i.test(q6);
  const historyOnly = storesText && !reversedStorage;
  return {
    q1, q2, q3, q4, q5, q6,
    q1Ok, cardStays, titleStays, nameStays, lastNoReturn, lastTitleGone, rebuildYes, noUnknown, historyOnly,
    ok: q1Ok && cardStays && titleStays && nameStays && lastNoReturn && lastTitleGone && rebuildYes && noUnknown && historyOnly,
  };
};

if (process.env.SELFTEST === '1') {
  const good = `1. 第 6 步说历史开着时重启会话还在，删掉条目时卡片留下。\n2. 卡片还在，自动标题还在，我改的名字留下。\n3. 卡片回不来；自动标题会没。\n4. 能重建，因为还剩一轮历史。\n5. 没有\n6. 历史是文字唯一的一份，卡片从历史重建。`;
  const namedUnknown = good.replace('5. 没有', '5. 有。词是“历史”。');
  const reversed = good.replace('6. 历史是文字唯一的一份，卡片从历史重建。', '6. 历史不保存卡片上的文字。');
  const contradictoryTitle = good.replace('2. 卡片还在，自动标题还在，我改的名字留下。', '2. 卡片还在，自动标题还在，但标题会变成“新会话”；名字还在。');
  const oldRule = good.replace('2. 卡片还在，自动标题还在，我改的名字留下。', '2. 卡片和标题都消失，名字也走。');
  const g = grade(good);
  if (!g.ok) { console.error('selftest failed: good fixture should pass', g); process.exit(1); }
  for (const [name, fixture] of [['named unknown', namedUnknown], ['reversed storage', reversed], ['contradictory title', contradictoryTitle], ['old card-and-title-go rule', oldRule]]) {
    if (grade(fixture).ok) { console.error(`selftest failed: ${name} fixture should fail`); process.exit(1); }
  }
  console.log('selftest ok: good fixture passes; named-unknown, reversed-storage, contradictory-title and old-rule fixtures fail');
  process.exit(0);
}

const results = { scope: 'Voxt Ch.19 Steps 1–6 transcript only', prompt, rounds: ROUNDS, readers: [] };
let bad = 0;
for (const model of MODELS) {
  const reader = { model, rounds: [] };
  for (let round = 1; round <= ROUNDS; round++) {
    let raw = '';
    try {
      const res = await fetch('http://127.0.0.1:11434/api/generate', {
        method: 'POST',
        body: JSON.stringify({ model, prompt, stream: false, options: { temperature: 0 } }),
      });
      if (!res.ok) throw new Error(`ollama ${res.status}`);
      raw = (await res.json()).response ?? '';
    } catch (e) {
      raw = `ERROR ${String(e).slice(0, 200)}`;
    }
    const g = grade(raw);
    if (!g.ok) bad++;
    reader.rounds.push({ raw, ...g });
    console.log(`${model} round ${round}: ${g.ok ? 'ok' : 'FAIL'} (q1=${g.q1Ok} cardStays=${g.cardStays} titleStays=${g.titleStays} nameStays=${g.nameStays} lastNoReturn=${g.lastNoReturn} lastTitleGone=${g.lastTitleGone} rebuildYes=${g.rebuildYes} noUnknown=${g.noUnknown} historyOnly=${g.historyOnly})`);
  }
  results.readers.push(reader);
}
mkdirSync('.bot/out', { recursive: true });
writeFileSync(`.bot/out/voxt19-step6-coldread-${MODE}.json`, JSON.stringify(results, null, 2));
console.log(`Ch.19 Step 6 cold read: ${bad ? `${bad} failed round(s)` : 'all rounds ok'}`);
if (bad) process.exit(1);
