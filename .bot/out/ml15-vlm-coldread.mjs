// Capture exact ML 15 Step 7 phases in fresh tabs, then ask the installed local
// vision model for a bounded screenshot read. Raw answers are evidence, not a
// human cold read or a replacement for the DOM audit.
import { launch, sleep } from '../../scripts/lib/browser.mjs';
import { readFileSync, writeFileSync } from 'node:fs';

const base = process.env.BASE || 'http://localhost:4815/learning-sglang/ml-sys/ch/15-memory-snapshot-debugging/';
const dir = process.env.OUT || '.bot/out/ml15-step7-expandable';
const browser = await launch({ port: 0 });
const shots = [];
for (const view of [
  { name: 'en-desktop', lang: 'en', tab: {} },
  { name: 'zh-390', lang: 'zh', tab: { width: 390, height: 844, mobile: true } },
]) {
  for (const target of [1, 2, 3, 4]) {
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
          counter: document.querySelector('.counter')?.textContent.trim().replace(/\s+/g, ' '),
        };
      })()`);
      if (state.phase === target) break;
      if (state.phase > target) throw new Error(`${view.name}: skipped target phase ${target}: ${JSON.stringify(state)}`);
      await sleep(100);
    }
    if (state.phase !== target || state.step !== 7 || state.counter !== '07 / 09') {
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
  answers.retell = await ask([image(4)], zh
    ? '你是一个第一次看这张图的十二岁学生。用一句话说出默认路径和 expandable segments 路径分别发生什么。橙色 U、蓝块和白洞各是什么？只描述真正看得见的内容。'
    : 'You are a 12-year-old seeing this picture for the first time. In one sentence, what happens on the default path and the expandable-segments path? What are the orange U, blue blocks and white holes? Only describe what you can actually see.');
  answers.defaultPath = await ask([image(1), image(2)], zh
    ? '这两张是同一动画的先后两个时刻。默认路径里，哪个对象变了，为什么最后写 OOM？这是所有新段申请的必然结果，还是报告的一个案例？只根据图中文字和图形回答。'
    : 'These are two moments of one animation. On the default path, which object changed and why does it end with OOM? Is OOM presented as inevitable for every new segment, or as one reported case? Answer only from the visible text and shapes.');
  answers.expandablePath = await ask([image(2), image(3)], zh
    ? '这两张是同一动画的先后两个时刻。expandable segments 路径里，哪一段变长，U 移到了哪里？这次有没有申请新段？只根据图中文字和图形回答。'
    : 'These are two moments of one animation. On the expandable-segments path, which segment grew and where did U move? Does this path request a new segment? Answer only from the visible text and shapes.');
  answers.definitions = await ask([image(4)], zh
    ? '图中怎样解释 segment、block、all-gather 和 U 的大小是否公开？这项修改与第 6 步泄露是不是一回事？各用短句回答。若图里没有写，就说没有。'
    : 'How does the picture define segment, block and all-gather? Does it report U’s size? Is this the same issue as Step 6’s leak? Answer in short phrases. If something is absent, say absent.');
  answers.layout = await ask([image(4)], zh
    ? '图中有没有文字互相盖住、超出边框、字号小到无法读，或两种颜色表示同一件事？逐项回答有或没有，并指出位置。'
    : 'Do any texts overlap, leave their boxes, become unreadably small, or use two colours for the same meaning? Answer yes or no for each and name the location.');
  reviews.push({ view, answers });
  console.log(JSON.stringify({ view, ...answers }));
}
writeFileSync(`${dir}/coldread.json`, JSON.stringify({ model: 'qwen2.5vl:7b', shots, reviews }, null, 2));
