// Scoped visual review of audit frames with the installed local vision model.
// A model proxy, not a human visual check. One image per call; curl timeout 900 s.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
const dir = '.bot/out/voxt15-audit-s6-r6';
const out = '.bot/out/d133-ch15-s6/vlm.json';
const b64 = (p) => readFileSync(p).toString('base64');
const ask = (image, prompt) => {
  const body = JSON.stringify({ model: process.env.VLM || 'qwen2.5vl:7b', prompt, images: [image], stream: false, options: { temperature: 0 } });
  const raw = execFileSync('curl', ['-s', '--max-time', '900', 'http://127.0.0.1:11434/api/generate', '-H', 'Content-Type: application/json', '--data-binary', '@-'],
    { input: body, encoding: 'utf8', maxBuffer: 30 * 1024 * 1024, timeout: 920000 });
  const j = JSON.parse(raw);
  if (!j.response) throw new Error('empty response: ' + raw.slice(0, 200));
  return j.response.trim();
};
const reviews = existsSync(out) ? JSON.parse(readFileSync(out, 'utf8')).reviews : [];
const done = new Set(reviews.map((r) => r.tag));
const jobs = [
  ['en-desktop-final', 'step6-en-desktop-direct-final.png', false, 'Look at this tutorial screenshot. Does any text overlap, leave its box, or get too small to read? Name the main boxes and whether the budget and request details are legible. Answer only from the image.'],
  ['zh-desktop-final', 'step6-zh-desktop-direct-final.png', true, '看这张教程截图：有没有文字互相盖住、超出方框、或小到看不清？预算和请求那一段能不能读清？只根据图片回答并指出位置。'],
  ['zh-390-final', 'step6-zh-390-direct-final.png', true, '看这张中文手机教程截图：有没有文字互相盖住、超出边框、或小到看不清？只根据图片回答并指出位置。'],
  ['zh-390-mid', 'step6-zh-390-direct-mid.png', true, '看这张中文手机教程截图（早相）：这一帧显示了什么？有没有文字互相盖住、超出边框、或小到看不清？只根据图片回答。'],
  ['zh-390-reading', 'step6-zh-390-direct-reading.png', true, '这是一张中文手机教程截图，已经滚动到某处。整块预算框、caption 段落和底部步骤控件，能不能在同一屏里完整看到？有没有文字互相盖住、被裁掉或小到看不清？只根据图片回答。'],
];
for (const [tag, file, zh, prompt] of jobs) {
  if (done.has(tag)) continue;
  const answer = ask(b64(`${dir}/${file}`), prompt);
  reviews.push({ tag, file, zh, answer });
  writeFileSync(out, JSON.stringify({ model: process.env.VLM || 'qwen2.5vl:7b', reviews }, null, 2));
  console.log(JSON.stringify({ tag, answer }, null, 2));
}
