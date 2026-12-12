// Naive-reader check for Voxt Ch.19 Step 6 (EVAL §0/§3). Feeds only this
// chapter's Steps 1–5 plus Step 6: no other chapter, no code. Two cases must
// come out right: deleting an entry while its card is open (card stays, only
// the automatic title goes, a user name stays) and restarting afterward (the
// card cannot be rebuilt). Raw answers go to .bot/out/voxt19-step6-coldread.json.
// Run after a transcript: node scripts/voxt19-step6-coldread.mjs
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';

const MODELS = (process.env.MODELS || 'qwen3:4b-instruct-2507-q4_K_M,qwen3:30b-a3b-instruct-2507-q4_K_M').split(',');
const ROUNDS = Number(process.env.ROUNDS || 1);
const transcript = readFileSync('transcript/voxt/answer-cards-and-sessions.md', 'utf8');
const chapter = transcript.split('## Prose')[0].trim();

const prompt = `只看下面这一章的第 1–6 步，别用书外的知识。你还不知道 Voxt 怎么实现，只按图上的字回答。\n\n${chapter}\n\n请按编号回答，每题单独一行起头：\n1. 用一句十一二岁孩子会说的话，讲出第 6 步在做什么。\n2. 这里删的是一条历史记录，不是关卡片，也不是删会话。卡片正开着时删掉它对应的那条历史记录：卡片、自动标题、你自己改的名字会各自怎样？\n3. 删掉那条历史记录后重启 Voxt，这张卡还会回来吗？\n4. 只看第 1–5 步和这一步，有没有一个词是十一二岁孩子可能不懂的？有就写出那个词；没有就写「没有」。\n5. 第 6 步里，卡片上的文字和「历史」谁存谁？只写一句。`;

const section = (raw, n) => {
  const marks = [...raw.matchAll(/(?:^|\n)\s*([1-5])[.、]\s*/g)];
  const at = marks.findIndex((m) => Number(m[1]) === n);
  if (at < 0) return '';
  const start = marks[at].index + marks[at][0].length;
  const end = at + 1 < marks.length ? marks[at + 1].index : raw.length;
  return raw.slice(start, end).trim();
};
const grade = (raw) => {
  const q2 = section(raw, 2);
  const q3 = section(raw, 3);
  const q4 = section(raw, 4);
  const q5 = section(raw, 5);
  const clauses = (t) => t.split(/[。；;，,\n]/).map((c) => c.trim()).filter(Boolean);
  const cardClause = clauses(q2).find((c) => /卡片|card/i.test(c)) ?? q2;
  const titleClause = clauses(q2).find((c) => /标题|title/i.test(c)) ?? q2;
  const nameClause = clauses(q2).find((c) => /名字|name/i.test(c)) ?? q2;
  const cardStays = /(不会消失|还在|留下|留着|stays|remains)/i.test(cardClause) && !/(消失|没了|被删|disappears|is removed|goes away)/i.test(cardClause.replace(/不会消失|does not disappear/gi, ''));
  const titleGone = /(走|没|消失|去掉|清掉|变空|New session|新会话|goes|cleared|removed|gone|empty)/i.test(titleClause) && !/(回来|恢复|comes back|returns)/i.test(titleClause);
  const nameStays = /(留|在|不变|不会变|stays|remains|unchanged|kept)/i.test(nameClause);
  const noReturn = /(不会|不能|回不来|不回来|no|not|cannot|can't|won't)/i.test(q3) && !/(会回来|comes back again)/i.test(q3.replace(/(不会|不能)回来/g, ''));
  const noUnknown = /没有|none|no unknown/i.test(q4);
  const historyOnly = /(历史|history)/i.test(q5) && /(不另存|唯一|只存|只由|只靠|才存|不存|only copy|not saved again|rebuilt)/i.test(q5);
  return {
    q2, q3, q4, q5,
    cardStays, titleGone, nameStays, noReturn, noUnknown, historyOnly,
    ok: cardStays && titleGone && nameStays && noReturn && noUnknown && historyOnly,
  };
};

if (process.env.SELFTEST === '1') {
  const good = `1. 第 6 步说删掉历史后哪些东西还在。\n2. 卡片不会消失，还在；自动标题会被去掉；我改的名字留下。\n3. 重启后这张卡回不来，因为没有历史可以重建。\n4. 没有\n5. 历史是文字唯一的一份，卡片从历史重建。`;
  const bad = `1. 第 6 步说删掉历史。\n2. 卡片和标题都消失，名字也走。\n3. 重启后卡片会回来。\n4. 没有\n5. 卡片有自己的副本。`;
  const g = grade(good), b = grade(bad);
  if (!g.ok) { console.error('selftest failed: good fixture should pass', g); process.exit(1); }
  if (b.ok) { console.error('selftest failed: bad fixture should fail'); process.exit(1); }
  console.log('selftest ok: good fixture passes; the card-and-title-go fixture fails');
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
    console.log(`${model} round ${round}: ${g.ok ? 'ok' : 'FAIL'} (cardStays=${g.cardStays} titleGone=${g.titleGone} nameStays=${g.nameStays} noReturn=${g.noReturn} noUnknown=${g.noUnknown} historyOnly=${g.historyOnly})`);
  }
  results.readers.push(reader);
}
mkdirSync('.bot/out', { recursive: true });
writeFileSync('.bot/out/voxt19-step6-coldread.json', JSON.stringify(results, null, 2));
console.log(`Ch.19 Step 6 cold read: ${bad ? `${bad} failed round(s)` : 'all rounds ok'}`);
if (bad) process.exit(1);
