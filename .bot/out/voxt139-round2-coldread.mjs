import { readFileSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
const INPUT = process.env.INPUT ?? '.bot/out/voxt139-round2/coldread-input.json';
const OUT = process.env.OUT ?? '.bot/out/voxt139-round2/coldread.json';
const steps = JSON.parse(readFileSync(INPUT,'utf8'));
const model = 'qwen3:4b-instruct-2507-q4_K_M';
let messages = [{ role: 'system', content: 'You are 12 years old and have read chapters 1 to 12 of this picture book. You see only one step at a time, with no captions hidden and no future steps. Answer briefly and concretely. Do not invent terms or numbers.' }];
const out = [{ scope: 'sequential: all previous ready chapters + current transcript; simulated reader, not a human child' }];
for (const n of ['1','2','3','4']) {
  const s = steps[n];
  messages.push({ role: 'user', content: `Step ${n}.\nCaption: ${s.caption}\nOn the stage:\n${s.stage.map(x=>'- '+x).join('\n')}\n\nAnswer two lines:\nWHAT I SEE: one sentence saying what happens here.\nQUESTIONS: anything in this step I cannot explain from this or earlier steps; write "none" if none.` });
  const body = JSON.stringify({ model, messages, stream: false, options: { temperature: 0, num_predict: 220 } });
  let raw = '';
  try {
    raw = execFileSync('curl', ['-s','http://localhost:11434/api/chat','-H','Content-Type: application/json','--data-binary',body], { encoding:'utf8', maxBuffer: 20*1024*1024, timeout: 300000 });
    raw = JSON.parse(raw).message?.content || '';
  } catch (e) { raw = 'ERROR ' + e.message; }
  out.push({ step: Number(n), answer: raw.trim() });
  messages.push({ role: 'assistant', content: raw.trim() });
  console.log(`== Step ${n}\n${raw.trim()}\n`);
}
const finalPrompt = { role:'user', content:'Now close the book at this point. In one sentence, what is the one question you most want the next step to answer?' };
messages.push(finalPrompt);
const body = JSON.stringify({ model, messages, stream: false, options: { temperature: 0, num_predict: 120 } });
let fin='';
try { fin = JSON.parse(execFileSync('curl',['-s','http://localhost:11434/api/chat','-H','Content-Type: application/json','--data-binary',body],{encoding:'utf8',maxBuffer:20*1024*1024,timeout:300000})).message?.content||''; } catch(e){fin='ERROR '+e.message;}
out.push({ finalQuestion: fin.trim() });
console.log('== Final question\n'+fin.trim());
writeFileSync(OUT, JSON.stringify(out,null,2));
