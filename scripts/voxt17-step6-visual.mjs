// Local image-capable read for Voxt Ch.17 Step 6 (EVAL §2 #4/#5, §6 animation matrix).
// Captures phase 2 (rejected) and phase 4 (translated) for English desktop,
// Chinese desktop and Chinese 390, then asks qwen2.5vl:7b what it sees and what
// changed. This is a proxy, not a human visual review; raw answers stay in .bot/out.
// Run with a dev server on 4321: node scripts/voxt17-step6-visual.mjs
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { launch, sleep } from './lib/browser.mjs';

const BASE = (process.env.BASE || 'http://localhost:4321/learning-sglang').replace(/\/$/, '');
const dir = '.bot/out/voxt17-step6-visual';
mkdirSync(dir, { recursive: true });

const waitFor = async (page, fn, what, limit = 9000) => {
  for (let t = 0; t < limit; t += 100) {
    if (await page.evaluate(fn)) return;
    await sleep(100);
  }
  throw new Error(`timed out waiting for ${what}`);
};
const shot = async (page, path, want) => {
  await waitFor(page, `document.querySelector('figure.viz')?.getAttribute('data-animation-phase') === '${want}'`, `phase ${want}`);
  await sleep(250);
  if (await page.evaluate(`document.querySelector('figure.viz')?.getAttribute('data-animation-phase') !== '${want}'`)) {
    return shot(page, path, want);
  }
  writeFileSync(path, await page.screenshot());
};

const combos = [
  { name: 'en-1440', width: 1440, lang: 'en' },
  { name: 'zh-1440', width: 1440, lang: 'zh' },
  { name: 'zh-390', width: 390, lang: 'zh' },
];

const browser = await launch({ port: 9337 });
try {
  for (const combo of combos) {
    const page = await browser.tab({ width: combo.width, height: 844, mobile: combo.width < 600 });
    await page.goto(`${BASE}/voxt/ch/rewrite-and-translate/?step=6`);
    await page.evaluate(`localStorage.setItem('lang', '${combo.lang}')`);
    await page.goto(`${BASE}/voxt/ch/rewrite-and-translate/?step=6`);
    await waitFor(page, `document.querySelector('figure.viz')?.getAttribute('data-animation-step') === '5'`, 'step 6');
    await shot(page, `${dir}/${combo.name}-p2.png`, 2);
    await shot(page, `${dir}/${combo.name}-p4.png`, 4);
    console.log(`${combo.name}: p2 + p4 captured`);
    await page.close();
  }
} finally {
  await browser.close();
}

const ask = async (images, prompt) => {
  const res = await fetch('http://127.0.0.1:11434/api/generate', {
    method: 'POST',
    body: JSON.stringify({ model: 'qwen2.5vl:7b', prompt, images, stream: false, options: { temperature: 0 } }),
  });
  if (!res.ok) throw new Error(`ollama ${res.status}`);
  return (await res.json()).response.trim();
};
const b64 = (p) => readFileSync(p).toString('base64');

const out = [];
for (const combo of combos) {
  const zh = combo.lang === 'zh';
  const p2 = b64(`${dir}/${combo.name}-p2.png`);
  const p4 = b64(`${dir}/${combo.name}-p4.png`);
  const q1 = zh
    ? '你是一个第一次看这张图的十二岁学生。用一句话说出这一步在发生什么；再说图里的红色文字和红色答案是什么意思。只描述你真正看得见的东西。'
    : 'You are a 12-year-old seeing this picture for the first time. In one sentence, what is happening here? Then say what the red text and red answer mean. Only describe what you can actually see.';
  const q2 = zh
    ? '这两张是同一张动画图的前后两个时刻。说出哪一个对象变了、怎样变；不要描述没有变的东西。'
    : 'These are two moments of the same animated diagram. Name the object that changed and how it changed. Do not describe what stayed the same.';
  const q3 = zh
    ? '图里写着三种「看着没译」的迹象。第二条是什么？带括号保留的名字算不算没译？'
    : 'The picture lists three signs of a likely untranslated answer. What is the second sign? Does a name kept in brackets count as untranslated?';
  const answers = { retell: await ask([p4], q1), change: await ask([p2, p4], q2), signs: await ask([p4], q3) };
  out.push({ name: combo.name, lang: combo.lang, answers });
  console.log('---', combo.name);
  for (const [k, v] of Object.entries(answers)) console.log(`${k}: ${v}`);
}
writeFileSync(`${dir}/read.json`, JSON.stringify(out, null, 2));
console.log(`raw: ${dir}/read.json`);
