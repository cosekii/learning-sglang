// Naive-reader check for Voxt Ch.19 Step 6 (EVAL §0/§3). Feeds only this
// chapter's Steps 1–5 plus Step 6: no other chapter, no code. The cases:
// deleting one entry while the card is open (card and user name stay; the
// automatic title clears only when that conversation has no history entries
// left), a remaining turn rebuilding after a restart, and the last turn not
// coming back. Raw answers go to .bot/out/voxt19-step6-coldread-<mode>.json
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
  const normalizeStay = (c) => c.replace(/不会消失|没有消失|没消失|does not disappear/gi, 'STAYS');
  const hasNeg = (c) => /(不|没|无|未|别|not|no|never|cannot|can't|won't|doesn't)/i.test(c);
  const stayWord = (c) => /STAYS|还在|留下|留着|不变|不会变|stays|remains|kept/i.test(c);
  const cardIntents = clauses(q2).filter((c) => /卡片|card/i.test(c) && /(还在|留下|留着|消失|没了|被删|stays|remains|disappears|removed|goes away)/i.test(normalizeStay(c)));
  const cardStays = cardIntents.length > 0 && cardIntents.every((c) => {
    const n = normalizeStay(c);
    return stayWord(n) && !hasNeg(n) && !/(消失|没了|被删|disappears|is removed|goes away)/i.test(n);
  });
  const titleIntents = clauses(q2).filter((c) => /标题|title/i.test(c) && /(还在|留下|留着|保留|消失|去掉|清掉|变空|变成|新会话|没了|stays|remains|cleared|removed|becomes)/i.test(normalizeStay(c)));
  const titleStays = titleIntents.length > 0 && titleIntents.every((c) => {
    const n = normalizeStay(c);
    return stayWord(n) && !hasNeg(n) && !/(消失|去掉|清掉|变空|变成|新会话|没了|goes|cleared|removed|becomes)/i.test(n);
  });
  const nameIntents = clauses(q2).filter((c) => /名字|name/i.test(c) && /(还在|留下|留着|不变|不会变|不在|没了|消失|stays|remains|kept|gone)/i.test(c));
  const nameStays = nameIntents.length > 0 && nameIntents.every((c) => /(还在|留下|留着|不变|不会变|stays|remains|kept)/i.test(c) && !hasNeg(c) && !/(不在|没了|消失|gone)/i.test(c));
  const q1Ok = q1.length > 8
    && /(历史|history)[^。\n]{0,20}(开着|打开|on)/i.test(q1)
    && /(历史|history)[^。\n]{0,20}(关着|关闭|关掉|关了|off)/i.test(q1)
    && /(还在|留着|留下|记得|survive|remain|结束|没|忘|gone|end)/i.test(q1);
  const q3Card = clauses(q3).find((c) => /卡片|这张卡|卡|card/i.test(c)) ?? q3;
  const noReturn = /(回不来|不回来|不会.{0,6}(回来|重建)|不能.{0,6}(回来|重建)|cannot|can't|won't)/i.test(q3Card);
  const positiveReturn = /(会回来|能重建|会重建|comes back|can be rebuilt)/i.test(q3Card.replace(/不会回来|不回来|不能重建/g, ''));
  const lastNoReturn = noReturn && !positiveReturn;
  const title3 = clauses(q3).filter((c) => /标题|title/i.test(c));
  const lastTitleGone = title3.length > 0 && title3.every((c) => {
    const n = normalizeStay(c);
    return /(没|消失|去掉|清掉|变空|新会话|不再出现|不会再出现|不会出现|gone|cleared|removed|empty|New session)/i.test(n)
      && !/(还在|保留|不变|stays|remains|kept)/i.test(n);
  });
  const rebuildYes = /(能重建|会重建|可以重建|能回来|会回来|rebuild|restored|comes back)/i.test(q4)
    && !/(不能|不会|回不来|cannot|can't|won't)/i.test(q4);
  const noUnknown = /^(没有|none|no unknown)[。.!！]?$/i.test(q5.trim());
  const storesText = /(历史|history).{0,30}(保存|存着|存有|存|only copy)|(存|保存在|存在).{0,10}(历史|history)|(卡片|card).{0,16}(不另存|not saved again)/i.test(q6);
  const reversedStorage = /(历史|history)\s*(没有|没|不)(保存|存)|history (does not|doesn't) store/i.test(q6);
  const historyOnly = storesText && !reversedStorage;
  return {
    q1, q2, q3, q4, q5, q6,
    q1Ok, cardStays, titleStays, nameStays, lastNoReturn, lastTitleGone, rebuildYes, noUnknown, historyOnly,
    ok: q1Ok && cardStays && titleStays && nameStays && lastNoReturn && lastTitleGone && rebuildYes && noUnknown && historyOnly,
  };
};

if (process.env.SELFTEST === '1') {
  const good = `1. 历史开着时重启会话还在；历史关着时会话结束。\n2. 卡片还在，自动标题还在，我改的名字还在。\n3. 卡片回不来；自动标题会没。\n4. 能重建，因为还剩一轮历史。\n5. 没有\n6. 历史存着卡片上的文字，卡片不另存。`;
  const cases = [
    ['negated card, title and name', good.replace('2. 卡片还在，自动标题还在，我改的名字还在。', '2. 卡片不会留下，自动标题不会保留，名字不在了。'), ['cardStays', 'titleStays', 'nameStays']],
    ['named unknown instead of 没有', good.replace('5. 没有', '5. 有，‘历史’没有大白话解释。'), ['noUnknown']],
    ['reversed Q3 card and title', good.replace('3. 卡片回不来；自动标题会没。', '3. 卡片会回来，不会消失；自动标题还在，没有消失。'), ['lastNoReturn', 'lastTitleGone']],
    ['Q1 keyword soup', good.replace('1. 历史开着时重启会话还在；历史关着时会话结束。', '1. 历史历史历史历史历史历史历史。'), ['q1Ok']],
    ['reversed history storage', good.replace('6. 历史存着卡片上的文字，卡片不另存。', '6. 历史没有保存卡片上的文字，卡片自己存。'), ['historyOnly']],
    ['contradictory title', good.replace('2. 卡片还在，自动标题还在，我改的名字还在。', '2. 卡片还在，自动标题还在，但标题会变成“新会话”；名字还在。'), ['titleStays']],
    ['old card-and-title-go rule', good.replace('2. 卡片还在，自动标题还在，我改的名字还在。', '2. 卡片和标题都消失，名字也走。'), ['cardStays', 'titleStays', 'nameStays']],
  ];
  const g = grade(good);
  if (!g.ok) { console.error('selftest failed: good fixture should pass', g); process.exit(1); }
  for (const [name, fixture, fields] of cases) {
    const got = grade(fixture);
    if (got.ok) { console.error(`selftest failed: ${name} fixture should fail`); process.exit(1); }
    for (const field of fields) {
      if (got[field] !== false) { console.error(`selftest failed: ${name} should set ${field}=false, got`, got); process.exit(1); }
    }
  }
  console.log('selftest ok: good fixture passes; negated outcomes, named unknown, reversed Q3, Q1 soup, reversed storage, contradictory title and old rule all fail on their fields');
  process.exit(0);
}

if (process.env.REGRADE) {
  const srcPath = process.env.REGRADE;
  const src = JSON.parse(readFileSync(srcPath, 'utf8'));
  let bad = 0;
  const readers = src.readers.map((r) => ({
    model: r.model,
    rounds: r.rounds.map((x, i) => {
      const g = grade(x.raw);
      if (!g.ok) bad++;
      console.log(`${r.model} stored round ${i + 1}: ${g.ok ? 'ok' : 'FAIL'} (q1=${g.q1Ok} cardStays=${g.cardStays} titleStays=${g.titleStays} nameStays=${g.nameStays} lastNoReturn=${g.lastNoReturn} lastTitleGone=${g.lastTitleGone} rebuildYes=${g.rebuildYes} noUnknown=${g.noUnknown} historyOnly=${g.historyOnly})`);
      return { raw: x.raw, ...g };
    }),
  }));
  const out = srcPath.replace(/\.json$/, '-regraded.json');
  writeFileSync(out, JSON.stringify({ source: srcPath, scope: src.scope, prompt: src.prompt, readers, bad }, null, 2));
  console.log(`regraded ${srcPath}: ${bad ? `${bad} failed round(s)` : 'all rounds pass'}`);
  process.exit(bad ? 1 : 0);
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
