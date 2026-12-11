// Voxt-138 unprimed two-state read: prior material is supplied (Ch. 1–12 and
// this chapter's Steps 1–3), but not the new step's answers. Reads Step 4
// phases 2/3 and Step 5 phases 2/3 for every view.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
const out = '.bot/out/voxt138-coldread';
mkdirSync(out, { recursive: true });
const b64 = (p) => readFileSync(p).toString('base64');
const ask = async (images, prompt) => {
  const r = await fetch('http://127.0.0.1:11434/api/generate', {
    method: 'POST',
    body: JSON.stringify({ model: process.env.VLM || 'qwen2.5vl:7b', prompt, images, stream: false, options: { temperature: 0 } }),
  });
  if (!r.ok) throw new Error('ollama ' + r.status);
  return (await r.json()).response.trim();
};
const prior = {
  en: 'You have read Chapters 1–12 and this chapter’s Steps 1–3. You know: a meeting records a mic track and a system track; the live pass writes temporary lines and commits them at pauses; after the meeting the final pass re-reads both saved WAVs one track at a time and keeps a failed track’s live lines. You have not seen this step before. Look only at the images and answer from what they show.',
  zh: '你读过第 1–12 章和本章第 1–3 步。你知道：会议会同时录麦克风和系统两条音轨；直播那一遍写临时行，在停顿处定稿；会议结束后，会后那一遍把两个存下来的 WAV 一条条重读，失败的音轨保留直播行。这一步你还没看过。只看图回答，不要猜图外的内容。',
};
const views = ['en-desktop', 'zh-desktop', 'zh-360', 'zh-390', 'zh-430'];
const reviews = [];
for (const view of views) {
  const zh = view.startsWith('zh');
  const p = prior[zh ? 'zh' : 'en'];
  const a = {};
  a.step4 = await ask([b64(`.bot/out/voxt138-audit/s4-${view}-direct-p2.png`), b64(`.bot/out/voxt138-audit/s4-${view}-direct-p3.png`)], p + (zh
    ? '\n这两张图是连续两步。第一张里 WAV 怎样被切？0–40、39–60 和 min 那一行各是什么意思？第二张比第一张多了什么？[100, 160) 包含哪些样本，哪个样本不算？'
    : '\nThese are two consecutive states. In the first, how is the WAV cut? What do 0–40, 39–60 and the min line mean? What does the second add? Which samples does [100, 160) include, and which sample is not in it?'));
  a.step5 = await ask([b64(`.bot/out/voxt138-audit/s5-${view}-direct-p3.png`), b64(`.bot/out/voxt138-audit/s5-${view}-direct-p2.png`)], p + (zh
    ? '\n这两张图是连续两步。这一步对存档做了什么？两张之间变了什么？几行离开、几行进来？有声音但没认出一个字的音轨会怎样？'
    : '\nThese are two consecutive states. What does this step do to the store? What changed between them? How many lines leave and enter? What happens to a track with audio but no words?'));
  reviews.push({ view, answers: a });
  console.log(JSON.stringify({ view, ...a }, null, 2));
}
writeFileSync(`${out}/coldread.json`, JSON.stringify({ model: process.env.VLM || 'qwen2.5vl:7b', views, reviews }, null, 2));
console.log('wrote coldread.json');
