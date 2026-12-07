// Capture ML 15 Step 3's recorder-to-dump sequence, then ask the local vision
// model for a bounded screenshot read. This is not a human cold read.
import { launch, sleep } from '../../scripts/lib/browser.mjs';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';

const base = process.env.BASE || 'http://localhost:4816/learning-sglang/ml-sys/ch/15-memory-snapshot-debugging/';
const dir = process.env.OUT || '.bot/out/ml15-step3-dump/vlm';
mkdirSync(dir, { recursive: true });
const browser = await launch({ port: 0 });
const shots = [];
for (const view of [
  { name: 'en-desktop', lang: 'en', tab: {} },
  { name: 'zh-390', lang: 'zh', tab: { width: 390, height: 844, mobile: true, scale: 2 } },
]) {
  for (const target of [0, 1, 2, 3, 4]) {
    const page = await browser.tab(view.tab);
    const url = `${base}?step=3${view.lang === 'zh' ? '&lang=zh' : ''}`;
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
          dump: (() => {
            const el = fig?.querySelector('[data-dump-flow]');
            return el ? { sync: el.dataset.sync, path: el.dataset.path, allRankSync: el.dataset.allRankSync } : null;
          })(),
        };
      })()`);
      if (state.step === 3 && state.phase === target) break;
      if (state.step === 3 && state.phase > target) throw new Error(`${view.name}: skipped phase ${target}: ${JSON.stringify(state)}`);
      await sleep(100);
    }
    if (state.phase !== target || state.step !== 3 || state.counter !== '03 / 09') {
      throw new Error(`${view.name}: wrong screenshot identity ${JSON.stringify(state)}`);
    }
    const file = `${dir}/${view.name}-s3-p${target}.png`;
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
  const image = (phase) => b64(`${dir}/${view}-s3-p${phase}.png`);
  const answers = {};
  answers.retell = await ask([image(4)], zh
    ? '你是一个第一次看这张图的十二岁学生。用一句话说清开录像、训练、等设备、存文件和看图是怎么接起来的。只描述真正看得见的内容。'
    : 'You are a 12-year-old seeing this picture for the first time. In one sentence, how do recording, training, waiting for the device, dumping the file and viewing connect? Only describe what you can actually see.');
  answers.dumpOrder = await ask([image(1), image(3)], zh
    ? '这两张是同一动画的先后两个时刻。新增了哪些对象？device.synchronize() 和 _dump_snapshot 谁先谁后？rank、pid 和 pickle 在图中是什么意思？只根据图中文字回答。'
    : 'These are two moments of one animation. Which objects appear? Does device.synchronize() or _dump_snapshot come first? What do rank, pid and pickle mean in the picture? Answer only from visible text.');
  answers.capsAndViews = await ask([image(1), image(2), image(4)], zh
    ? '比较这些相位：录像到达条数上限后是停止，还是新记录覆盖最旧记录？训练期间的分配和释放还记不记？allocator state 在图中用什么白话解释？只根据可见文字回答。'
    : 'Compare these phases: when the entry cap is reached, does recording stop or do new entries replace the oldest? Are new allocations and frees still logged during training? Which plain words explain allocator state? Answer only from visible text.');
  answers.allPhasesLayout = await ask([image(0), image(1), image(2), image(3), image(4)], zh
    ? '这五张是同一舞台的五个连续相位。逐张说新增了哪个对象，并逐张检查文字是否互相盖住、越出所在卡片、被箭头穿过或小到无法读。看不清就写看不清，不要猜。'
    : 'These are five consecutive phases of one stage. For each picture, name the new object and check whether texts overlap, leave their cards, cross an arrow, or become unreadably small. Say unclear when needed; do not guess.');
  answers.boundaryAndLayout = await ask([image(4)], zh
    ? '同一个目录是否被说成所有 rank 同一时刻存盘？全 rank 同步是什么状态？图中有没有文字互相盖住、超出边框或小到无法读？逐项短答，只根据真正看得见的内容。'
    : 'Does the picture claim that one directory means all ranks dumped at the same instant? What is the all-rank sync status? Do any texts overlap, leave their boxes, or become unreadably small? Answer each briefly using only visible content.');
  reviews.push({ view, answers });
  console.log(JSON.stringify({ view, ...answers }));
}
writeFileSync(`${dir}/coldread.json`, JSON.stringify({ scope: 'newcomer: current transcript only', model: 'qwen2.5vl:7b', shots, reviews }, null, 2));
