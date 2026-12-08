import { launch, sleep } from '../../scripts/lib/browser.mjs';
const base = (process.env.BASE || 'http://localhost:4832/learning-sglang').replace(/\/$/, '');
const b = await launch({ port: 9343, width: 390, height: 844 });
for (const lang of ['en','zh']) {
  for (const s of [4,5,6]) {
    const tab = await b.tab({ width: 390, height: 844, mobile: true });
    const url = `${base}/voxt/ch/models-and-app-updates/?step=${s}`;
    await tab.goto(url);
    await tab.evaluate(`localStorage.setItem('lang', ${JSON.stringify(lang)})`);
    await tab.goto(url); await sleep(800);
    await tab.evaluate(`(() => { const x=document.querySelector('button.deep'); if (x && x.getAttribute('aria-expanded')!=='true') x.click(); })()`);
    await sleep(600);
    const r = await tab.evaluate(`(() => [...document.querySelectorAll('.deep-body .katex-display')].map(d => d.innerText.replace(/\\s+/g,' ').trim().slice(0,80)))()`);
    await tab.close();
    console.log(lang, 's'+s, 'displays='+r.length);
    r.forEach((t,i)=>console.log('   '+(i+1)+': '+t));
  }
}
b.close();
