// Voxt-136 Step 3 scoped visual read with the local vision model (raw answers recorded, not a pass claim).
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
const dir='.bot/out/voxt136-audit'; const out='.bot/out/voxt136-vlm'; mkdirSync(out,{recursive:true});
const b64=(p)=>readFileSync(p).toString('base64');
const img=(v,p)=>b64(`${dir}/step3-${v}-direct-p${p}.png`);
const ask=async(images,prompt)=>{const r=await fetch('http://127.0.0.1:11434/api/generate',{method:'POST',body:JSON.stringify({model:process.env.VLM||'qwen2.5vl:7b',prompt,images,stream:false,options:{temperature:0}})});if(!r.ok)throw new Error('ollama '+r.status);return (await r.json()).response.trim();};
const reviews=[];
for(const view of ['en-desktop','zh-390']){
  const zh=view==='zh-390'; const a={};
  a.retell=await ask([img(view,6)], zh?'这是一课的一步。用一两句话说出：如果先读的那条音轨失败，这一遍还会不会读另一条？最后哪条音轨的存档被换、哪条保留直播行？只描述看得见的。':'This is one step of a tutorial. In one or two sentences: if the first track fails, does the pass still read the other? At the end, which track\'s store changed and which kept live lines? Only describe what you can see.');
  a.errorContinue=await ask([img(view,2),img(view,3)], zh?'这两张是先后两个时刻。第一张里麦克风音轨怎么了？第二张里系统音轨有没有开始读（说明这一遍继续了）？只根据图回答。':'These are two moments. In the first, what happened to the mic track? In the second, did the system track start reading (showing the pass continued)? Answer only from the images.');
  a.finalStores=await ask([img(view,5)], zh?'看这张：左边（麦克风）和右边（系统）的存档各写什么？哪个换成了终稿，哪个还是直播行？':'Look at this frame: what does each store say, the mic on the left and system on the right? Which swapped to final, which is still live lines?');
  a.layout=await ask([img(view,6)], zh?'看这张最终画面：有没有文字互相盖住、超出方框、或小到读不清？逐项回答有或没有并指出位置。':'Look at this final frame: does any text overlap, leave its box, or get too small to read? Answer yes/no and name the location.');
  reviews.push({view,answers:a}); console.log(JSON.stringify({view,...a},null,2));
}
const fit=await ask([img('zh-390',6)],'这是手机截图。整段小舞台、下面的说明文字、以及可点的前后箭头按钮，能在这张截图里同时看到吗？底部有没有被截掉？只根据这张截图回答。');
reviews.push({view:'zh-390',phoneFit:fit}); console.log(JSON.stringify({view:'zh-390',phoneFit:fit},null,2));
writeFileSync(`${out}/coldread.json`,JSON.stringify({model:process.env.VLM||'qwen2.5vl:7b',reviews},null,2));
console.log('wrote',`${out}/coldread.json`);
