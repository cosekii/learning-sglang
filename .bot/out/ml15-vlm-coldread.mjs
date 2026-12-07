// Capture exact ML 15 Step 7 phases in fresh tabs, then ask the installed local
// vision model for a bounded screenshot read. Raw answers are evidence, not a
// human cold read or a replacement for the DOM audit.
import { launch, sleep } from '../../scripts/lib/browser.mjs';
import { readFileSync, writeFileSync } from 'node:fs';

const base = process.env.BASE || 'http://localhost:4814/learning-sglang/ml-sys/ch/15-memory-snapshot-debugging/';
const dir = process.env.OUT || '.bot/out/ml15-step7-final';
const browser = await launch({ port: 0 });
const shots = [];
for (const view of [
  { name: 'en-desktop', lang: 'en', tab: {}, phases: [1, 2, 5] },
  { name: 'zh-390', lang: 'zh', tab: { width: 390, height: 844, mobile: true }, phases: [1, 2, 3, 4, 5] },
]) {
  for (const target of view.phases) {
    const page = await browser.tab(view.tab);
    const url = `${base}?step=7${view.lang === 'zh' ? '&lang=zh' : ''}`;
    await page.goto(url);
    await page.evaluate(`localStorage.setItem('lang', '${view.lang}'); localStorage.setItem('deep', '0')`);
    await page.goto(url);
    let state;
    for (let tries = 0; tries < 100; tries++) {
      state = await page.evaluate(`(() => {
        const fig = document.querySelector('figure.viz');
        return {
          phase: Number(fig?.dataset.animationPhase),
          step: Number(fig?.dataset.animationStep) + 1,
          counter: document.querySelector('.counter')?.textContent.trim().replace(/\\s+/g, ' '),
        };
      })()`);
      if (state.phase === target) break;
      if (state.phase > target) throw new Error(`${view.name}: skipped target phase ${target}: ${JSON.stringify(state)}`);
      await sleep(100);
    }
    if (state.phase !== target || state.step !== 7 || state.counter !== '07 / 08') {
      throw new Error(`${view.name}: wrong screenshot identity ${JSON.stringify(state)}`);
    }
    const file = `${dir}/${view.name}-s7-p${target}.png`;
    writeFileSync(file, await page.screenshot());
    shots.push({ view: view.name, lang: view.lang, target, file, state });
    await page.close();
  }
}
await browser.close();

const ask = async (images, prompt) => {
  const res = await fetch('http://127.0.0.1:11434/api/generate', {
    method: 'POST',
    body: JSON.stringify({ model: 'qwen2.5vl:7b', prompt, images, stream: false, options: { temperature: 0 } }),
  });
  if (!res.ok) throw new Error(`ollama ${res.status}`);
  return (await res.json()).response.trim();
};
const b64 = (path) => readFileSync(path).toString('base64');
const reviews = [];
for (const view of ['en-desktop', 'zh-390']) {
  const zh = view === 'zh-390';
  const image = (phase) => b64(`${dir}/${view}-s7-p${phase}.png`);
  const answers = {};
  answers.retell = await ask([image(5)], zh
    ? '你是一个第一次看这张图的十二岁学生。用一句话说出这张图在讲什么。橙色柱子和蓝色决定分别是什么？只描述真正看得见的内容。'
    : 'You are a 12-year-old seeing this picture for the first time. In one sentence, what does it show? What are the orange bars and blue decisions? Only describe what you can actually see.');
  answers.attempt1 = await ask([image(1), image(2)], zh
    ? '这两张是同一动画的先后两个时刻。哪个对象变了，数值怎样变？这一步为什么写再试？只根据图中文字和图形回答。'
    : 'These are two moments of one animation. Which object changed and how did its value change? Why does it say retry? Answer only from the visible text and shapes.');
  answers.definitions = await ask([image(5)], zh
    ? '图中怎样解释 gc.collect、empty_cache、GiB，以及这项回收办法与第 6 步根治的关系？各用短句回答。若图里没有写，就说没有。'
    : 'How does the picture explain gc.collect, empty_cache, GiB, and this workaround versus Step 6’s root fix? Answer in short phrases. If something is absent, say absent.');
  answers.layout = await ask([image(5)], zh
    ? '图中有没有文字互相盖住、超出边框、字号小到无法读，或两种颜色表示同一件事？逐项回答有或没有，并指出位置。'
    : 'Do any texts overlap, leave their boxes, become unreadably small, or use two colours for the same meaning? Answer yes or no for each and name the location.');
  if (zh) {
    answers.attempt2 = await ask([image(3), image(4)], '这两张是第二次清理的先后两个时刻。哪个对象变了，数值怎样变？为什么这次写停止？只根据图中文字和图形回答。');
  }
  reviews.push({ view, answers });
  console.log(JSON.stringify({ view, ...answers }));
}
writeFileSync(`${dir}/coldread.json`, JSON.stringify({ model: 'qwen2.5vl:7b', shots, reviews }, null, 2));
