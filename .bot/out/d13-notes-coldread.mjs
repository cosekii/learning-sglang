// Fresh transcript-only cold read of Ch.44 notes Steps 1–2 after the clean-note gloss.
// Captures the actual DOM in each language (not the English transcript stage), feeds only
// Steps 1–2 with a declared newcomer scope, uses an 11–12-year-old reader role, and saves
// the exact input plus raw answers. No drawer, no images, no Steps 3–4, no earlier chapters.
import { mkdirSync, writeFileSync } from 'node:fs';
import { launch, sleep } from '../../scripts/lib/browser.mjs';

const base = process.env.BASE || 'http://localhost:4331/learning-sglang/voxt/ch/notes/';
const out = '.bot/out/d13-notes-step2';
mkdirSync(out, { recursive: true });

const read = `(() => {
  const viz = document.querySelector('figure.viz');
  const canvas = viz && viz.querySelector('.canvas');
  const caption = document.querySelector('.caption');
  const h1 = document.querySelector('h1');
  const hook = document.querySelector('.hook, .tagline, .subtitle-line');
  return {
    phase: viz && viz.dataset.animationPhase,
    finalPhase: viz && viz.dataset.animationFinalPhase,
    hydrated: document.title.length > 0 && !!viz,
    title: h1 ? h1.innerText.trim() : '',
    hook: hook ? hook.innerText.trim() : '',
    caption: caption ? caption.innerText.trim() : '',
    stage: canvas ? canvas.innerText.trim() : '',
  };
})()`;

async function settled(tab) {
  for (let i = 0; i < 140; i++) {
    const r = await tab.evaluate(read);
    if (r && r.phase === r.finalPhase) return r;
    await sleep(70);
  }
  throw new Error('step did not reach its final phase');
}

const capture = {};
let browser;
try {
  browser = await launch({ port: 9334 });
  for (const lang of ['en', 'zh']) {
    const tab = await browser.tab({ width: 1440, height: 900 });
    try {
      await tab.goto(base);
      await tab.evaluate(`localStorage.setItem('lang', ${JSON.stringify(lang)})`);
      const steps = {};
      for (const n of [1, 2]) {
        await tab.goto(`${base}?step=${n}`);
        const r = await settled(tab);
        steps[n] = r;
      }
      capture[lang] = { title: steps[1].title, hook: steps[1].hook, steps };
    } finally {
      await tab.close();
    }
  }
} finally {
  if (browser) await browser.close();
}

const block = (r, label) => `${label}\nCaption: ${r.caption}\nOn the stage:\n${r.stage}`;
const enText = `Chapter: ${capture.en.title}${capture.en.hook ? ' — ' + capture.en.hook : ''}\n\n`
  + block(capture.en.steps[1], 'Step 1.') + '\n\n' + block(capture.en.steps[2], 'Step 2.');
const zhText = `章节：${capture.zh.title}${capture.zh.hook ? '——' + capture.zh.hook : ''}\n\n`
  + block(capture.zh.steps[1], '第 1 步。') + '\n\n' + block(capture.zh.steps[2], '第 2 步。');

const ask = async (prompt) => {
  const res = await fetch('http://127.0.0.1:11434/api/generate', {
    method: 'POST',
    body: JSON.stringify({ model: process.env.LLM || 'qwen3:30b-a3b-instruct-2507-q4_K_M', prompt, stream: false, options: { temperature: 0 } }),
  });
  if (!res.ok) throw new Error(`ollama ${res.status}`);
  return (await res.json()).response.trim();
};

const en = await ask(`You are an 11-year-old reading this picture tutorial for the first time. You see only the text below (the pictures are not included), and you have read no other chapter.\n\n${enText}\n\nAnswer in your own words:\n1. In Step 2, where do a dictation's words go, and where do a clean note's words go? When does the dictation write a History row?\n2. What does "clean" in "clean note" mean?\n3. What do "id" and "from" mean in Step 2?\n4. List every word, name or number you cannot understand from this text alone.`);
const zh = await ask(`你是一个第一次看这套图的五六年级学生，只看到下面的文字（没有图），也没读过别的章节。\n\n${zhText}\n\n用你自己的话回答：\n1. 第 2 步里，听写的文字去了哪里、干净的笔记的文字去了哪里？听写在什么条件下才写一条历史？\n2. 「干净的笔记」里的「干净」是什么意思？\n3. 第 2 步里的「id」和「from」是什么意思？\n4. 只靠这段文字，列出所有你看不懂的词、名字或数字。`);

const record = {
  model: process.env.LLM || 'qwen3:30b-a3b-instruct-2507-q4_K_M',
  scope: {
    declaration: 'newcomer: current chapter Steps 1–2 only; no drawer, no images, no Steps 3–4, no earlier chapters',
    readerRole: 'grade 5–6 first-time child, text only',
    material: ['chapter title and hook', 'Step 1 caption + stage', 'Step 2 caption + stage'],
    capturedFrom: 'live DOM, honored localStorage lang per language',
  },
  inputs: { en: enText, zh: zhText },
  answers: { en, zh },
};
writeFileSync(`${out}/coldread.json`, JSON.stringify(record, null, 2));
console.log('EN:\n' + en + '\n\nZH:\n' + zh);
