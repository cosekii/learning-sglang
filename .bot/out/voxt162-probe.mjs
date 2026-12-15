// Voxt-162 gate: Step 4 must show the same AXWebArea's two secure-input outcomes
// (off -> inserted, on -> secureInput) at the Go layer, in both languages and on
// the phone, with no text overlap or edge overflow in the final phase.
import { launch, sleep } from '../../scripts/lib/browser.mjs';
import { mkdirSync, writeFileSync } from 'node:fs';
const base=(process.env.BASE||'http://localhost:4321/learning-sglang').replace(/\/$/,'');
const out='.bot/out/voxt162-s4'; mkdirSync(out,{recursive:true});
const read=`(()=>{const viz=document.querySelector('.viz');const svg=viz?.querySelector('svg');if(!svg)return{missing:true};const box=svg.getBoundingClientRect();
const vis=el=>{if(!el.textContent.trim())return false;for(let n=el;n&&n!==svg;n=n.parentElement){const st=getComputedStyle(n);if(st.display==='none'||st.visibility==='hidden'||Number(st.opacity)<0.02)return false;}const b=el.getBoundingClientRect();return b.width>0&&b.height>0;};
const ts=[...svg.querySelectorAll('text')].filter(vis).map(el=>{const b=el.getBoundingClientRect();return{s:el.textContent.trim().replace(/\\s+/g,' '),l:b.left-box.left,t:b.top-box.top,r:b.right-box.left,b:b.bottom-box.top};});
const ov=[];for(let i=0;i<ts.length;i++)for(let j=i+1;j<ts.length;j++){const a=ts[i],b=ts[j];const ox=Math.min(a.r,b.r)-Math.max(a.l,b.l);const oy=Math.min(a.b,b.b)-Math.max(a.t,b.t);if(ox>1&&oy>1)ov.push({a:a.s.slice(0,34),b:b.s.slice(0,34),ox:+ox.toFixed(1),oy:+oy.toFixed(1)});}
const oob=ts.filter(x=>x.l<-1||x.r>box.width+1).map(x=>x.s.slice(0,44));
return{step:Number(viz.getAttribute('data-animation-step')),phase:Number(viz.getAttribute('data-animation-phase')),finalPhase:Number(viz.getAttribute('data-animation-final-phase')),texts:ts.map(x=>x.s),ov,oob};})()`;
async function waitFinal(p,idx){const end=Date.now()+25000;while(Date.now()<end){const s=await p.evaluate(read);if(s&&!s.missing&&s.step===idx&&s.phase===s.finalPhase){await sleep(400);const t=await p.evaluate(read);if(t.step===idx&&t.phase===t.finalPhase)return t;}await sleep(50);}return null;}
const b=await launch({width:1440,height:900});const cases=[];let failures=0;
try{
 for(const v of [{lang:'en',w:1440,phone:false},{lang:'zh',w:1440,phone:false},{lang:'zh',w:390,phone:true}]){
  const p=await b.tab({width:v.w,height:844,mobile:v.phone});
  const u=`${base}/voxt/ch/deliver-text-safely/?step=4`;
  await p.goto(u);await p.evaluate(`localStorage.setItem('lang','${v.lang}');localStorage.setItem('deep','0')`);await p.goto(u);
  const s=await waitFinal(p,3);
  const problems=[];
  if(!s) problems.push('final phase missing');
  else{
   const need=v.lang==='zh'?['一样网页区域 · secure input 关着 → 贴入','一样网页区域 · secure input 开着 → secureInput']:['same web area · secure input off → inserted','same web area · secure input on → secureInput'];
   for(const n of need) if(!s.texts.some(t=>t.startsWith(n.replace(' → ',' · '))||t.includes(n))) problems.push('missing: '+n);
   if(s.ov.length) problems.push('text overlap: '+JSON.stringify(s.ov.slice(0,3)));
   if(s.oob.length) problems.push('text past the SVG edge: '+JSON.stringify(s.oob));
  }
  if(problems.length) failures++;
  if(s) writeFileSync(`${out}/s4-${v.lang}-${v.w}.png`, await p.screenshot());
  cases.push({view:v.lang+'-'+v.w,texts:s?s.texts.filter(t=>/web area|网页区域|secure input/.test(t)):null,problems});
  await p.close();
 }
}finally{await b.close();}
writeFileSync(`${out}/report.json`,JSON.stringify({failures,cases},null,2));
console.log(JSON.stringify({failures,cases},null,2));
if(failures) process.exit(1);
