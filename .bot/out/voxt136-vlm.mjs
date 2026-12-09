// Voxt-136 Step 3 + Step 5 scoped visual read with the local vision model (raw answers recorded).
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { launch, sleep } from '../../scripts/lib/browser.mjs';
const base='http://localhost:4323/learning-sglang';
const ch=base+'/voxt/ch/meeting-live-and-final/';
const out='.bot/out/voxt136-vlm'; mkdirSync(out,{recursive:true});
const b64=(p)=>readFileSync(p).toString('base64');
const ask=async(images,prompt)=>{const r=await fetch('http://127.0.0.1:11434/api/generate',{method:'POST',body:JSON.stringify({model:process.env.VLM||'qwen2.5vl:7b',prompt,images,stream:false,options:{temperature:0}})});if(!r.ok){const t=await r.text();throw new Error('ollama '+r.status+' '+t.slice(0,200));}return (await r.json()).response.trim();};
const browser=await launch({width:1440,height:900});
const shot={};
for(const v of [{n:'en-desktop',lang:'en',tab:{}},{n:'zh-390',lang:'zh',tab:{width:390,height:844,mobile:true}}]){
  for(const [stepN,idx] of [[3,2],[5,4]]){
    const page=await browser.tab(v.tab);
    await page.goto(ch); await page.evaluate(`localStorage.setItem('lang','${v.lang}')`);
    await page.goto(ch+`?step=${stepN}`);
    let fp='?';
    for(let i=0;i<250;i++){const s=await page.evaluate(`(()=>{const r=document.querySelector('.viz');return [r?.getAttribute('data-animation-step'),r?.getAttribute('data-animation-phase'),r?.getAttribute('data-animation-final-phase')]})()`); if(s[0]===String(idx)&&s[1]===s[2]){fp=s[2];break;} await sleep(50);}
    const file=`${out}/${v.n}-s${stepN}.png`; writeFileSync(file, await page.screenshot()); shot[`${v.n}-s${stepN}`]=file;
    await page.close();
  }
}
await browser.close();
const reviews=[];
for(const v of ['en-desktop','zh-390']){
  const zh=v==='zh-390'; const a={};
  a.retell=await ask([b64(shot[`${v}-s3`])], zh?'这是一课的一步。用一两句话说出：先读的麦克风失败后，这一遍还会不会读系统音轨？最后哪条音轨的存档被换、哪条保留直播行？图里怎样用大白话解释 done、写回、i、p？只描述看得见的。':'This is one step. In one or two sentences: after the mic track fails first, does the pass still read the system track? At the end, which store changed and which kept live lines? How does the picture plainly explain done, write-back, i and p? Only describe what is visible.');
  a.subst=await ask([b64(shot[`${v}-s3`])], zh?'图上写的代入式是什么？系统音轨的 i 是几，进度从多少开始？只读图上文字回答。':'What substitution does the stage show? What is system track\'s i and what progress does it start at? Answer only from the visible text.');
  a.layout=await ask([b64(shot[`${v}-s3`])], zh?'看这张：有没有文字互相盖住、超出方框、或小到读不清？逐项回答有或没有。':'Look at this frame: does any text overlap, leave its box, or get too small to read? Answer yes/no.');
  reviews.push({view:v,step:3,answers:a}); console.log(JSON.stringify({view:v,step:3,...a},null,2));
}
const s5=await ask([b64(shot['en-desktop-s5'])], 'This is the next failure step. Does the stage say it is a separate constructed case (system fails mid-track)? Does the store show mic as final and system as live lines kept? Answer only from the visible text.');
reviews.push({step:5,answer:s5}); console.log(JSON.stringify({step:5,answer:s5},null,2));
writeFileSync(`${out}/coldread.json`,JSON.stringify({model:process.env.VLM||'qwen2.5vl:7b',shots:shot,reviews},null,2));
console.log('wrote coldread.json');
