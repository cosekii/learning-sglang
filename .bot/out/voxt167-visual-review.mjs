// #4/#5 review for Voxt-167: hide the caption, capture only the stage, ask the
// local qwen2.5vl what the picture says and what each colour means. Raw answers
// are saved; this supplements, not replaces, the human/child review.
import { launch, sleep } from '../../scripts/lib/browser.mjs';
import { writeFileSync, mkdirSync } from 'node:fs';
const base = process.env.BASE || 'http://localhost:4334/learning-sglang';
const out = '.bot/out/voxt167-visual-review';
mkdirSync(out, { recursive: true });
const b = await launch({ port: 0, width: 1440, height: 900 });
const seed = await b.tab();
await seed.goto(`${base}/voxt/ch/microphone-to-voice-frames/`);
await seed.close();
const ask = async (images, prompt) => {
  const res = await fetch('http://127.0.0.1:11434/api/generate', {
    method: 'POST',
    body: JSON.stringify({ model: 'qwen2.5vl:7b', prompt, images, stream: false, options: { temperature: 0 } }),
  });
  if (!res.ok) throw new Error(`ollama ${res.status}`);
  return (await res.json()).response.trim();
};
const results = [];
for (const c of [{ lang: 'zh', w: 390 }, { lang: 'en', w: 0 }]) {
  const tab = await b.tab(c.w ? { width: c.w, height: 844, mobile: true } : { width: 1440, height: 900 });
  await tab.goto(`${base}/voxt/ch/microphone-to-voice-frames/`);
  await tab.evaluate(`localStorage.setItem('lang','${c.lang}')`);
  await tab.goto(`${base}/voxt/ch/microphone-to-voice-frames/?step=2`);
  for (let i = 0; i < 120; i++) {
    const ok = await tab.evaluate(`(() => { const f=document.querySelector('figure.viz'); return f?.dataset.hydrated==='true' && f.dataset.animationPhase===f.dataset.animationFinalPhase; })()`);
    if (ok) break;
    await sleep(100);
  }
  const box = await tab.evaluate(`(() => { document.querySelector('.caption').style.display='none'; document.querySelector('.controls').style.display='none'; const r=document.querySelector('figure.viz svg').getBoundingClientRect(); return {x:r.x,y:r.y,width:r.width,height:r.height}; })()`);
  const png = await tab.screenshot({ ...box, scale: 1 });
  const file = `${out}/${c.lang}-${c.w || 'desktop'}-stage-no-caption.png`;
  writeFileSync(file, png);
  const answer = await ask([png.toString('base64')], `这张图没有 caption。请只看图回答：\n1) 这一步在发生什么？\n2) 图里的 input 0.20、input 0.40、output 1 ≈ 0.35 各是什么？\n3) 蓝色和橙色各表示哪类对象？有没有一种颜色同时表示两件不同的事？\n4) 只看图，你能不能讲出这一步的要点？如果不能，具体缺什么？`);
  results.push({ lang: c.lang, w: c.w, file, answer });
  await tab.close();
}
writeFileSync(`${out}/review.json`, JSON.stringify(results, null, 2));
console.log(JSON.stringify(results, null, 2));
await b.close();
