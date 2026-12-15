import { mkdirSync, writeFileSync } from 'node:fs';
import { launch, sleep } from '../../scripts/lib/browser.mjs';
const base='http://localhost:4329/learning-sglang';
const out='.bot/out/voxt139-round4'; mkdirSync(out,{recursive:true});
const read=`(()=>({step:+document.querySelector('.viz')?.dataset.animationStep,phase:+document.querySelector('.viz')?.dataset.animationPhase}))()`;
const b=await launch({width:1440,height:900});
for (const v of [{lang:'en',w:1440,phone:false},{lang:'zh',w:390,phone:true}]) {
  const p=await b.tab({width:v.w,height:v.phone?844:900,mobile:v.phone});
  const url=base+'/voxt/ch/meeting-live-and-final/?step=4';
  await p.goto(url); await p.evaluate(`localStorage.setItem('lang','${v.lang}')`); await p.goto(url);
  for (const k of [1,2]) {
    const end=Date.now()+20000;
    while(Date.now()<end){const s=await p.evaluate(read); if(s.step===3&&s.phase===k){await sleep(250); const t=await p.evaluate(read); if(t.step===3&&t.phase===k){writeFileSync(`${out}/s4-${v.lang}-${v.phone?'390':'desktop'}-p${k}.png`,await p.screenshot());break;}} await sleep(40);}
  }
  await p.close();
}
await b.close();
