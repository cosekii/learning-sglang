import { readFileSync, writeFileSync } from 'node:fs';
const inp=JSON.parse(readFileSync('.bot/out/voxt139-round4/coldread-input.json','utf8'));
const text=inp.steps.map(s=>s.text).join('\n\n');
const askOllama=async(model,prompt,images=[])=>{
  const res=await fetch('http://127.0.0.1:11434/api/generate',{method:'POST',body:JSON.stringify({model,prompt,images,stream:false,options:{temperature:0}})});
  if(!res.ok) throw new Error(`ollama ${res.status}`);
  return (await res.json()).response.trim();
};
const b64=(p)=>readFileSync(p).toString('base64');
const out={};
out.text = await askOllama('qwen3:4b-instruct-2507-q4_K_M',
  `你是只读过这本书前面章节的十二岁学生。下面是第 4 步的 transcript。只根据它回答：\n1) 用一句你自己的话说出第 4 步在做什么。\n2) 为什么两段语音会变成一个请求？一个请求要付什么？\n3) 图里的 wait／等 标记是什么意思？\n\n${text}`);
const en1=b64('.bot/out/voxt139-round4/s4-en-desktop-p1.png');
const en2=b64('.bot/out/voxt139-round4/s4-en-desktop-p2.png');
const zh1=b64('.bot/out/voxt139-round4/s4-zh-390-p1.png');
const zh2=b64('.bot/out/voxt139-round4/s4-zh-390-p2.png');
const finalEn=b64('.bot/out/voxt139-matrix/s4-en-desktop-direct.png');
const finalZh=b64('.bot/out/voxt139-matrix/s4-zh-390-direct.png');
out.imageChangeEn = await askOllama('qwen2.5vl:7b','这两张是同一张动画图的前后两个时刻。说出哪一个对象变了、怎样变；再说 wait 标记是什么意思。只写你真正看得见的东西。',[en1,en2]);
out.imageChangeZh = await askOllama('qwen2.5vl:7b','这两张是同一张动画图的前后两个时刻。说出哪一个对象变了、怎样变；再说「等」标记是什么意思。只写你真正看得见的东西。',[zh1,zh2]);
out.imageFinalEn = await askOllama('qwen2.5vl:7b','用一句十二岁孩子能说的话说出这一步在做什么；图里的数字和 wait 标记各表示什么。只写你真正看得见的东西。',[finalEn]);
out.imageFinalZh = await askOllama('qwen2.5vl:7b','用一句十二岁孩子能说的话说出这一步在做什么；图里的数字和「等」标记各表示什么。只写你真正看得见的东西。',[finalZh]);
const stamp=new Date().toISOString().replace(/[:.]/g,'-');
writeFileSync(`.bot/out/voxt139-round4/coldread-${stamp}.json`,JSON.stringify(out,null,2));
writeFileSync('.bot/out/voxt139-round4/coldread.json',JSON.stringify(out,null,2));
console.log(JSON.stringify(out,null,2));
