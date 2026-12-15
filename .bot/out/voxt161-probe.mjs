// Voxt-161 Step 2 display gate: the red focus ring must not cross a glyph on any
// edge, and the phone `循环` badge must not overlap the footnotes at any phase.
import { launch, sleep } from '../../scripts/lib/browser.mjs';
import { mkdirSync, writeFileSync } from 'node:fs';
const base = (process.env.BASE || 'http://localhost:4329/learning-sglang').replace(/\/$/, '');
const out = '.bot/out/voxt161-s2';
mkdirSync(out, { recursive: true });
const read = `(() => {
  const viz=document.querySelector('.viz'); const svg=viz?.querySelector('svg'); if(!svg) return {missing:true};
  const box=svg.getBoundingClientRect();
  const rel=(el)=>{const b=el.getBoundingClientRect();return {l:+(b.left-box.left).toFixed(2),t:+(b.top-box.top).toFixed(2),r:+(b.right-box.left).toFixed(2),b:+(b.bottom-box.top).toFixed(2)};};
  const vis=(el)=>{if(!el.textContent.trim())return false;for(let n=el;n&&n!==svg;n=n.parentElement){const st=getComputedStyle(n);if(st.display==='none'||st.visibility==='hidden'||Number(st.opacity)<0.02)return false;}const b=el.getBoundingClientRect();return b.width>0&&b.height>0;};
  const texts=[...svg.querySelectorAll('text')].filter(vis).map(el=>({text:el.textContent.trim().replace(/\\s+/g,' '),...rel(el)}));
  const f=svg.querySelector('.motion-focus');
  let focus=null, edgeHits=[];
  if(f){const r=rel(f);const sw=parseFloat(getComputedStyle(f).strokeWidth)||0;focus={...r,sw};const half=sw/2;
    const strips=[
      {e:'top',l:r.l-half,r:r.r+half,t:r.t-half,b:r.t+half},
      {e:'bottom',l:r.l-half,r:r.r+half,t:r.b-half,b:r.b+half},
      {e:'left',l:r.l-half,r:r.l+half,t:r.t-half,b:r.b+half},
      {e:'right',l:r.r-half,r:r.r+half,t:r.t-half,b:r.b+half},
    ];
    for(const t of texts) for(const s of strips){const ox=Math.min(s.r,t.r)-Math.max(s.l,t.l);const oy=Math.min(s.b,t.b)-Math.max(s.t,t.t);if(ox>0.2&&oy>0.2)edgeHits.push({text:t.text.slice(0,36),edge:s.e,ox:+ox.toFixed(2),oy:+oy.toFixed(2)});}
  }
  const overlaps=[];
  for(let i=0;i<texts.length;i++)for(let j=i+1;j<texts.length;j++){const a=texts[i],b=texts[j];const ox=Math.min(a.r,b.r)-Math.max(a.l,b.l);const oy=Math.min(a.b,b.b)-Math.max(a.t,b.t);if(ox>1&&oy>1)overlaps.push({a:a.text.slice(0,30),b:b.text.slice(0,30),ox:+ox.toFixed(2),oy:+oy.toFixed(2)});}
  return {step:Number(viz.getAttribute('data-animation-step')),phase:Number(viz.getAttribute('data-animation-phase')),finalPhase:Number(viz.getAttribute('data-animation-final-phase')),counter:document.querySelector('.counter')?.textContent?.replace(/\\s+/g,' ').trim()??null,focus,edgeHits,overlaps};
})()`;
async function waitPhase(p, idx, k){const end=Date.now()+20000;while(Date.now()<end){const s=await p.evaluate(read);if(s&&!s.missing&&s.step===idx&&s.phase===k){await sleep(800);const t=await p.evaluate(read);if(t&&t.step===idx&&t.phase===k)return t;}await sleep(50);}return null;}
async function waitFinal(p, idx){const end=Date.now()+20000;while(Date.now()<end){const s=await p.evaluate(read);if(s&&!s.missing&&s.step===idx&&s.phase===s.finalPhase){await sleep(500);const t=await p.evaluate(read);if(t&&t.step===idx&&t.phase===t.finalPhase)return t;}await sleep(50);}return null;}
async function shotAtPhase(p, idx, k, path, attempts = 8) {
  for (let a = 0; a < attempts; a++) {
    const end = Date.now() + 20000;
    let found = false;
    while (Date.now() < end && !found) {
      const s = await p.evaluate(read);
      if (s && !s.missing && s.step === idx && s.phase === k) found = true; else await sleep(25);
    }
    if (!found) return false;
    const before = await p.evaluate(read);
    if (!before || before.counter !== '02 / 06') continue;
    const png = await p.screenshot();
    const after = await p.evaluate(read);
    if (after && after.step === idx && after.phase === k && after.counter === '02 / 06') { writeFileSync(path, png); return true; }
  }
  return false;
}
const b=await launch({width:1440,height:900});const cases=[];let failures=0;
try{
 for(const view of [{lang:'en',w:1440,phone:false},{lang:'zh',w:390,phone:true}]){
  for(const entry of ['direct','previous']){
   const p=await b.tab({width:view.w,height:844,mobile:view.phone});
   const u=`${base}/voxt/ch/meeting-speaker-labels/?step=2`;
   await p.goto(u);await p.evaluate(`localStorage.setItem('lang','${view.lang}');localStorage.setItem('deep','0')`);
   if(entry==='direct'){await p.goto(u);}else{await p.goto(`${base}/voxt/ch/meeting-speaker-labels/?step=1`);await sleep(1000);await p.press('ArrowRight');}
   const p0=await waitPhase(p,1,0);
   const p0shot=await shotAtPhase(p,1,0,`${out}/s2-${view.lang}-${view.w}-${entry}-p0.png`);
   const fin=await waitFinal(p,1);
   const finShot=await shotAtPhase(p,1,fin?fin.finalPhase:4,`${out}/s2-${view.lang}-${view.w}-${entry}-final.png`);
   const problems=[];
   if(!p0) problems.push('phase 0 missing');
   if(p0 && p0.counter!=='02 / 06') problems.push('phase 0 counter '+p0.counter);
   if(fin && fin.counter!=='02 / 06') problems.push('final counter '+fin.counter);
   else { if(p0.edgeHits.length) problems.push('focus ring crosses glyphs at phase 0: '+JSON.stringify(p0.edgeHits.slice(0,3))); if(p0.overlaps.length) problems.push('text overlap at phase 0: '+JSON.stringify(p0.overlaps.slice(0,3))); }
   if(!fin) problems.push('final phase missing');
   else { if(fin.edgeHits.length) problems.push('focus ring crosses glyphs at final: '+JSON.stringify(fin.edgeHits.slice(0,3))); if(fin.overlaps.length) problems.push('text overlap at final: '+JSON.stringify(fin.overlaps.slice(0,3))); }
   if(!p0shot) problems.push('could not capture a phase-0 screenshot');
   if(!finShot) problems.push('could not capture a final-phase screenshot');
   if(problems.length) failures++;
   cases.push({view:view.lang+'-'+view.w,entry,phase0:p0&&{edgeHits:p0.edgeHits,overlaps:p0.overlaps},final:fin&&{edgeHits:fin.edgeHits,overlaps:fin.overlaps},problems});
   await p.close();
  }
 }
}finally{await b.close();}
writeFileSync(`${out}/report.json`, JSON.stringify({failures,cases},null,2));
console.log(JSON.stringify({failures,cases},null,2));
if(failures) process.exit(1);
