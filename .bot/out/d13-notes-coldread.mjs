// Fresh transcript-only cold read of Ch.44 notes after the Step 2 scoping fix.
// Reads the generated chapter steps (no images, no drawer), asks qwen3 to restate
// Step 2 and list unexplained terms, and saves the raw answers.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';

const src = readFileSync('transcript/voxt/notes.md', 'utf8');
const body = src.split('## Prose')[0];
const steps = [];
for (const m of body.matchAll(/## Step (\d+) of 4\n\n\*\*Caption\.\*\* (.*?)\n\n\*\*Caption \(zh\)\.\*\* (.*?)\n\n\*\*On stage\.\*\*\n\n([\s\S]*?)(?=\n## Step |$)/g)) {
  steps.push({ n: m[1], en: m[2], zh: m[3], stage: m[4].trim() });
}
const enText = 'Chapter: Saving words as a note.\n\n' + steps.map((s) => `Step ${s.n}. ${s.en}\nOn the stage:\n${s.stage}`).join('\n\n');
const zhText = '章节：把话存成笔记。\n\n' + steps.map((s) => `第 ${s.n} 步。${s.zh}\n图上：\n${s.stage}`).join('\n\n');

const ask = async (prompt) => {
  const res = await fetch('http://127.0.0.1:11434/api/generate', {
    method: 'POST',
    body: JSON.stringify({ model: process.env.LLM || 'qwen3:30b-a3b-instruct-2507-q4_K_M', prompt, stream: false, options: { temperature: 0 } }),
  });
  if (!res.ok) throw new Error(`ollama ${res.status}`);
  return (await res.json()).response.trim();
};

const en = await ask(`Read the chapter text below. Use only this text, not outside knowledge.\n\n${enText}\n\nAnswer these questions:\n1. For Step 2, in one or two sentences, where do a dictation's words go and where do a clean note's words go? Under what condition does the dictation write a History row?\n2. In Step 2, what do "id" and "from" mean?\n3. List every word, name or number you cannot understand from this text alone.`);
const zh = await ask(`读下面的章节文字，只用这段文字，不要用外部知识。\n\n${zhText}\n\n回答问题：\n1. 第 2 步里，听写的文字去了哪里、干净的笔记的文字去了哪里？听写在什么条件下才写一条历史？\n2. 第 2 步里的「id」和「from」分别是什么意思？\n3. 只靠这段文字，列出所有你看不懂的词、名字或数字。`);

mkdirSync('.bot/out/d13-notes-step2', { recursive: true });
writeFileSync('.bot/out/d13-notes-step2/coldread.json', JSON.stringify({ model: process.env.LLM || 'qwen3:30b-a3b-instruct-2507-q4_K_M', en, zh }, null, 2));
console.log('EN:\n' + en + '\n\nZH:\n' + zh);
