import { launch, sleep } from '../../scripts/lib/browser.mjs';
const base = 'http://localhost:4328/learning-sglang/voxt/ch/meeting-live-and-final/?step=1';
const settle = `(() => {
  const root = document.querySelector('figure.viz');
  const wantStep = '0', want = root.getAttribute('data-animation-final-phase');
  const deadline = Date.now() + 15000;
  return new Promise((resolve) => {
    const check = () => {
      if (root.getAttribute('data-animation-step') === wantStep && root.getAttribute('data-animation-phase') === want) return resolve(true);
      if (Date.now() > deadline) return resolve(false);
      setTimeout(check, 50);
    };
    check();
  });
})()`;
const browser = await launch({ port: 9339 });
const out = [];
for (const cfg of [{name:'en-desktop', width:1440, height:900, mobile:false, lang:'en'}, {name:'zh-desktop', width:1440, height:900, mobile:false, lang:'zh'}, {name:'zh-390', width:390, height:844, mobile:true, lang:'zh'}]) {
  const tab = await browser.tab({ width: cfg.width, height: cfg.height, mobile: cfg.mobile });
  await tab.goto(base);
  if (cfg.lang === 'zh') { await tab.evaluate(`document.documentElement.dataset.lang = 'zh'; window.dispatchEvent(new CustomEvent('langchange', { detail: 'zh' }))`); await sleep(250); }
  const ok = await tab.evaluate(settle);
  const r = await tab.evaluate(`(() => {
    const svg = document.querySelector('figure.viz svg');
    const texts = [...svg.querySelectorAll('text')].map(t => ({s: t.textContent.replace(/\\s+/g,' ').trim(), r: t.getBoundingClientRect()}));
    const find = (needle) => texts.find(x => x.s.includes(needle));
    const panels = [...svg.querySelectorAll('rect')].map(r => r.getBoundingClientRect());
    const key = [${cfg.lang === 'zh' ? "'存下的行不再改','只读人声'" : "'saved lines do not change','speech only'"}].map(n => find(n)).filter(Boolean);
    const inside = (a,b) => a.left >= b.left-1 && a.right <= b.right+1 && a.top >= b.top-1 && a.bottom <= b.bottom+1;
    const panelOf = (t) => panels.filter(b => b.width > 200 && b.height > 60 && inside(t.r, b)).sort((x,y)=>x.height-y.height)[0];
    const cap = document.querySelector('.caption').getBoundingClientRect();
    const ctl = document.querySelector('.controls')?.getBoundingClientRect();
    const docH = document.documentElement.scrollHeight, docW = document.documentElement.scrollWidth;
    return { phase: document.querySelector('figure.viz').getAttribute('data-animation-phase'), keys: key.map(t => ({s:t.s, inPanel: !!panelOf(t), r:{l:Math.round(t.r.left),t:Math.round(t.r.top),r:Math.round(t.r.right),b:Math.round(t.r.bottom)}})), cap:{t:Math.round(cap.top),b:Math.round(cap.bottom)}, ctl: ctl && {t:Math.round(ctl.top),b:Math.round(ctl.bottom)}, docH, docW, winW: innerWidth };
  })()`);
  out.push({name: cfg.name, settled: ok, ...r});
  await tab.close();
}
browser.close();
console.log(JSON.stringify(out, null, 2));
