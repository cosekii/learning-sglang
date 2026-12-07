// Image-capable cold read for Voxt Ch.36: early and final phases through direct and
// previous-step entry, English desktop and Chinese phone, with the raw answers kept.
import { launch, sleep } from '../../scripts/lib/browser.mjs';
import { mkdirSync, writeFileSync } from 'node:fs';

const base = (process.argv[2] ?? 'http://localhost:4833/learning-sglang').replace(/\/$/, '');
const out = '.bot/out/speaker-mute-coldread';
mkdirSync(out, { recursive: true });
const FINAL = [2, 3, 4, 3, 3, 3];
const views = [
  { name: 'en-desktop', lang: 'en', width: 1440, height: 900, mobile: false, prompt: 'You are a 12-year-old reader who has only seen the earlier steps of this book. In two sentences, say what happens on this slide and what the output state is. Do not invent numbers.', zh: false },
  { name: 'zh-phone', lang: 'zh', width: 390, height: 844, mobile: true, prompt: '你是一个只读过前面几步的十二岁孩子。用两句话说说这张图上发生了什么、输出是什么状态。不要编数字。用中文回答。', zh: true },
];
const plan = [];
for (let s = 1; s <= 6; s++) for (const entry of ['direct', 'prev']) for (const phase of ['final']) plan.push({ s, entry, phase });
for (const s of [3, 5]) for (const entry of ['direct', 'prev']) for (const phase of ['early']) plan.push({ s, entry, phase });

const browser = await launch({ port: 9453 });
const shots = [];
const answers = [];
try {
  for (const view of views) {
    const page = await browser.tab({ width: view.width, height: view.height, mobile: view.mobile });
    await page.goto(`${base}/voxt/ch/speaker-mute/?step=1`);
    await page.evaluate(`localStorage.setItem('lang', '${view.lang}')`);
    for (const job of plan) {
      const target = job.phase === 'final' ? FINAL[job.s - 1] : 0;
      const attempts = job.entry === 'prev' ? 1 : 2;
      let got = false;
      for (let a = 0; a < attempts && !got; a++) {
        if (job.entry === 'direct') await page.goto(`${base}/voxt/ch/speaker-mute/?step=${job.s}`);
        else {
          await page.goto(`${base}/voxt/ch/speaker-mute/?step=1`);
          await sleep(900);
          for (let k = 1; k < job.s; k++) { await page.press('ArrowRight'); await sleep(220); }
        }
        for (let w = 0; w < 240; w++) {
          const st = await page.evaluate(`(() => { const f = document.querySelector('[data-animation-step]'); return f ? [Number(f.dataset.animationStep), Number(f.dataset.animationPhase)] : null; })()`);
          if (st && st[0] === job.s - 1 && st[1] === target) { got = true; break; }
          if (job.phase === 'early' && st && st[0] === job.s - 1 && st[1] > 0) break;
          await sleep(60);
        }
        if (got) break;
      }
      if (!got) { answers.push({ view: view.name, ...job, error: 'phase not reached' }); continue; }
      const file = `${out}/${view.name}-s${job.s}-${job.entry}-p${target}.png`;
      writeFileSync(file, await page.screenshot());
      const b64 = (await import('node:fs')).readFileSync(file).toString('base64');
      const res = await fetch('http://localhost:11434/api/generate', {
        method: 'POST', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ model: 'qwen2.5vl:7b', prompt: view.prompt, images: [b64], stream: false, options: { temperature: 0 } }),
      });
      const j = await res.json();
      answers.push({ view: view.name, step: job.s, entry: job.entry, phase: target, file, response: j.response });
      shots.push({ ...job, view: view.name, phase: target, file });
      console.log(view.name, job.s, job.entry, 'p' + target, (j.response || '').replace(/\s+/g, ' ').slice(0, 140));
    }
    await page.close();
  }
} finally { browser.close(); }
writeFileSync(`${out}/coldread.json`, JSON.stringify({ model: 'qwen2.5vl:7b', shots, answers }, null, 2));
console.log(JSON.stringify({ shots: shots.length, errors: answers.filter((a) => a.error).length }, null, 2));
