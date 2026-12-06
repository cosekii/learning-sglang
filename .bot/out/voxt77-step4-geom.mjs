import { mkdirSync } from 'node:fs';
import { launch, sleep } from '../../scripts/lib/browser.mjs';

const base = (process.env.BASE || 'http://localhost:4321/learning-sglang').replace(/\/$/, '');
const url = `${base}/voxt/ch/models-and-app-updates/?step=4`;
const cards = {
  desktop: [[20,258,158,64],[193,258,158,64],[366,258,158,64],[539,258,158,64],
            [20,330,330,70],[370,330,330,70],[20,410,680,44]],
  phone: [[15,538,130,52],[155,538,130,52],[15,598,130,52],[155,598,130,52],
          [15,662,130,100],[155,662,130,100],[15,778,270,64]],
};
const views = [
  { name: 'en-desktop', lang: 'en', w: 1440, h: 900, mobile: false, kind: 'desktop' },
  { name: 'zh-desktop', lang: 'zh', w: 1440, h: 900, mobile: false, kind: 'desktop' },
  { name: 'en-390', lang: 'en', w: 390, h: 844, mobile: true, kind: 'phone' },
  { name: 'zh-390', lang: 'zh', w: 390, h: 844, mobile: true, kind: 'phone' },
];
for (const v of views) {
  const browser = await launch({ width: v.w, height: v.h });
  const page = await browser.tab({ width: v.w, height: v.h, mobile: v.mobile });
  try {
    await page.goto(url);
    await page.evaluate(`localStorage.setItem('lang','${v.lang}')`);
    await page.goto(url);
    await sleep(1400);
    const r = await page.evaluate(`(() => {
      const root = document.querySelector('.viz');
      const svg = root.querySelector('svg');
      const vb = svg.viewBox.baseVal;
      const cardRects = ${JSON.stringify(cards[v.kind])};
      const texts = [...svg.querySelectorAll('text')].filter(t => {
        const cs = getComputedStyle(t);
        if (cs.display === 'none' || cs.visibility === 'hidden') return false;
        return t.getBBox().width > 0;
      }).map(t => {
        const b = t.getBBox();
        const ctm = t.getScreenCTM();
        const scale = Math.hypot(ctm.a, ctm.b);
        const fsCss = parseFloat(getComputedStyle(t).fontSize) * scale;
        return { s: (t.textContent||'').trim(), x:b.x, y:b.y, w:b.width, h:b.height, cx:b.x+b.width/2, cy:b.y+b.height/2, fsCss };
      });
      return { step: Number(root.getAttribute('data-animation-step')), phase: Number(root.getAttribute('data-animation-phase')),
               counter: document.querySelector('.counter')?.textContent.trim().replace(/\\s+/g,' '), vb:[vb.x,vb.y,vb.width,vb.height], texts, cardRects };
    })()`);
    const fails = [];
    if (r.step !== 3) fails.push(`step ${r.step}`);
    if (r.counter !== '04 / 06') fails.push(`counter ${r.counter}`);
    const minFs = Math.min(...r.texts.map(t => t.fsCss));
    if (minFs < 10) fails.push(`min font ${minFs.toFixed(2)} < 10`);
    for (const t of r.texts) {
      if (t.x < -0.5 || t.y < -0.5 || t.x + t.w > r.vb[2] + 0.5 || t.y + t.h > r.vb[3] + 0.5) fails.push(`out of stage: ${t.s} [${t.x.toFixed(1)},${t.y.toFixed(1)},${t.w.toFixed(1)},${t.h.toFixed(1)}]`);
    }
    for (const c of r.cardRects) {
      const [x,y,w,h] = c;
      for (const t of r.texts) {
        if (t.cx > x && t.cx < x+w && t.cy > y && t.cy < y+h) {
          if (t.x < x-0.5 || t.y < y-0.5 || t.x+t.w > x+w+0.5 || t.y+t.h > y+h+0.5)
            fails.push(`text past card: ${t.s} text[${t.x.toFixed(1)},${t.y.toFixed(1)},${t.w.toFixed(1)}] card[${x},${y},${w},${h}]`);
        }
      }
    }
    for (let i=0;i<r.texts.length;i++) for (let j=i+1;j<r.texts.length;j++) {
      const a=r.texts[i], b=r.texts[j];
      const ox = Math.min(a.x+a.w,b.x+b.w)-Math.max(a.x,b.x);
      const oy = Math.min(a.y+a.h,b.y+b.h)-Math.max(a.y,b.y);
      if (ox > 0.5 && oy > 0.5) fails.push(`text overlap: "${a.s}" / "${b.s}" (${ox.toFixed(1)}x${oy.toFixed(1)})`);
    }
    console.log(`${v.name}: ${fails.length ? 'FAIL' : 'ok'}  minFont ${minFs.toFixed(2)} CSS px  texts ${r.texts.length}`);
    for (const f of fails) console.log('  - ' + f);
  } finally { await page.close(); browser.close(); }
}
