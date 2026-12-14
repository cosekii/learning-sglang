// Child cold read over Steps 1-6 of the current transcript, text only, no images or drawer.
// A model proxy, not a real child.
import { readFileSync, writeFileSync } from 'node:fs';
const md = readFileSync('transcript/voxt/meeting-summary-and-export.md', 'utf8');
const parts = md.split(/^## Step (\d+) of 8$/m);
const steps = {};
for (let i = 1; i < parts.length; i += 2) steps[Number(parts[i])] = parts[i + 1].trim();
const block = (n, zh) => (zh ? `第 ${n} 步。\n` : `Step ${n}.\n`) + steps[n];
const enText = 'Chapter: Work on the final transcript — Correct, summarize, ask and export in order.\n\n'
  + [1, 2, 3, 4, 5, 6].map((n) => block(n, false)).join('\n\n');
const zhText = '章节：会议终稿再加工——依次纠正、总结、追问和导出。\n\n'
  + [1, 2, 3, 4, 5, 6].map((n) => block(n, true)).join('\n\n');
const ask = async (prompt) => {
  const res = await fetch('http://127.0.0.1:11434/api/generate', {
    method: 'POST',
    body: JSON.stringify({ model: process.env.LLM || 'qwen3:30b-a3b-instruct-2507-q4_K_M', prompt, stream: false, options: { temperature: 0 } }),
  });
  if (!res.ok) throw new Error(`ollama ${res.status}`);
  return (await res.json()).response.trim();
};
const en = await ask(`You are an 11-year-old reading this picture tutorial for the first time. You see only the text below (no pictures), and you have read no other chapter.\n\n${enText}\n\nAnswer in your own words:\n1. In Step 6, how does a question decide which windows of the transcript to read?\n2. What is a rune? Does a space or a punctuation mark count as one?\n3. On the first question, is there earlier Q&A in the request?\n4. What does CJK mean, and what score does 发送文件 get when it appears once in a window?\n5. List every word, name or number you cannot understand from this text alone.`);
const zh = await ask(`你是一个第一次看这套图的五六年级学生，只看到下面的文字（没有图），也没读过别的章节。\n\n${zhText}\n\n用你自己的话回答：\n1. 第 6 步里，一个问题怎样决定读终稿的哪些窗？\n2. 什么是 rune？空格或标点算一个吗？\n3. 第一个问题时，请求里有没有更早的问答？\n4. CJK 是什么意思？发送文件 在一个窗里出现一次得几分？\n5. 只靠这段文字，列出所有你看不懂的词、名字或数字。`);
const record = {
  model: process.env.LLM || 'qwen3:30b-a3b-instruct-2507-q4_K_M',
  scope: 'newcomer: current chapter Steps 1-6 only; text only, no images, no drawer, no earlier chapters',
  readerRole: 'grade 5-6 first-time child, text only',
  inputs: { en: enText, zh: zhText },
  answers: { en, zh },
};
writeFileSync('.bot/out/d133-ch15-s6/coldread.json', JSON.stringify(record, null, 2));
console.log('EN:\n' + en + '\n\nZH:\n' + zh);
