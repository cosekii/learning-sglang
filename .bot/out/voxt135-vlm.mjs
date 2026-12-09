// Voxt-135 Step 2 scoped visual review with the installed local vision model.
// Reads the phase/phone screenshots already saved by .bot/out/voxt135-audit.mjs
// (no browser needed) and asks bounded questions about R6 (one change per phase),
// the 0.3 s rule, layout/overlap, and the phone first-screen fit.
// Answers are a scoped VLM read, not a real-child cold read and not a replacement
// for the DOM/geometry audit. Run after a clean positive audit:
//   node .bot/out/voxt135-vlm.mjs
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';

const dir = '.bot/out/voxt135-audit';
const outDir = '.bot/out/voxt135-vlm';
mkdirSync(outDir, { recursive: true });
const b64 = (p) => readFileSync(p).toString('base64');
const img = (view, phase) => b64(`${dir}/step2-${view}-direct-p${phase}.png`);

const ask = async (images, prompt) => {
  const res = await fetch('http://127.0.0.1:11434/api/generate', {
    method: 'POST',
    body: JSON.stringify({ model: process.env.VLM || 'qwen2.5vl:7b', prompt, images, stream: false, options: { temperature: 0 } }),
  });
  if (!res.ok) throw new Error(`ollama ${res.status}`);
  return (await res.json()).response.trim();
};

const reviews = [];
for (const view of ['en-desktop', 'zh-390']) {
  const zh = view === 'zh-390';
  const answers = {};
  // R1: retell the final state and the commit pause for a 4 s line.
  answers.retell = await ask([img(view, 6)], zh
    ? '这是一课里的一步，画面讲会议实时字幕的一行。假设你是第一次看的十二岁学生：用一两句话说出，说话停一下之后这行会怎样？这行已经说了 4 秒时，安静多久就够？只描述真正看得见的东西。'
    : 'This is one step of a tutorial about live meeting captions. As a 12-year-old seeing it once: in one or two sentences, what happens to the line when you stop talking? For a line that has already run 4 seconds, how much quiet is enough? Only describe what you can actually see.');
  // R6 on the early sequence: which single thing changes each step.
  answers.earlySequence = await ask([img(view, 1), img(view, 2), img(view, 3)], zh
    ? '这三张是同一动画连续三个时刻。逐对回答：从第 1 张到第 2 张、第 2 张到第 3 张，各自只有哪一样东西变了？如果某一步同时变了多于一件，直接说出来。'
    : 'These are three consecutive moments of one animation. For each pair, say which single thing changes: image 1 to 2, then 2 to 3. If any step changes more than one thing, say so.');
  // R6 on the late sequence: quiet tag, commit, time bar.
  answers.lateSequence = await ask([img(view, 4), img(view, 5), img(view, 6)], zh
    ? '这三张是同一动画后面三个时刻。逐对回答：从第 4 张到第 5 张、第 5 张到第 6 张，各自只有哪一样东西变了？第 6 张的时间条对「不到 4 秒」和「满 4 秒」分别写多少安静？'
    : 'These are the next three moments of the same animation. For each pair, say which single thing changes: image 4 to 5, then 5 to 6. On image 6, what quiet does the bar require for a line under 4 s and for a line at 4 s or more?');
  // Layout / overlap / colour on the final state.
  answers.layout = await ask([img(view, 6)], zh
    ? '看这张最终画面：有没有文字互相盖住、超出方框、或小到读不清？有没有两种颜色表示同一件事？「quiet 0.3 s」这个标签是什么颜色？逐项回答有或没有，并指出位置。'
    : 'Look at this final frame: does any text overlap, leave its box, or get too small to read? Do two colours stand for the same thing? What colour is the "quiet 0.3 s" label? Answer yes or no for each and name the location.');
  reviews.push({ view, answers });
  console.log(JSON.stringify({ view, ...answers }, null, 2));
}

// Phone first-screen fit on the widest and narrowest phone.
for (const view of ['zh-360', 'zh-430']) {
  const answer = await ask([img(view, 6)], '这是手机截图。整段小舞台、下面的说明文字、以及可点的前后箭头按钮，能在这张截图里同时看到吗？底部有没有被截掉？只根据这张截图回答。');
  reviews.push({ view, phoneFit: answer });
  console.log(JSON.stringify({ view, phoneFit: answer }, null, 2));
}

writeFileSync(`${outDir}/coldread.json`, JSON.stringify({ model: process.env.VLM || 'qwen2.5vl:7b', reviews }, null, 2));
console.log('wrote', `${outDir}/coldread.json`);
