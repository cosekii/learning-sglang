// Measure phone vertical budget for update-checks Steps 1-2: SVG bounds, caption top,
// controls bottom, document height, and the minimum visible SVG font size.
import { launch, sleep } from '../../scripts/lib/browser.mjs';
import { writeFileSync, mkdirSync } from 'node:fs';

const base = process.env.BASE || 'http://localhost:4324/learning-sglang';
const out = '.bot/out/d13-uc43-review';
mkdirSync(out, { recursive: true });

const browser = await launch({ port: 9334 });
const rows = {};
try {
  for (const lang of ['en', 'zh']) {
    for (const width of [360, 390, 430]) {
      const page = await browser.tab({ width, height: 844, mobile: true, scale: 1 });
      await page.goto(`${base}/voxt/ch/update-checks/?step=1`);
      await page.evaluate(`localStorage.setItem('lang','${lang}')`);
      for (const step of [1, 2]) {
        await page.goto(`${base}/voxt/ch/update-checks/?step=${step}`);
        let ok = false;
        for (let i = 0; i < 120; i++) {
          const st = await page.evaluate(`(()=>{const c=document.querySelector('.counter');const v=document.querySelector('.viz');return {counter:c?c.innerText.replace(/\\s+/g,' ').trim():'',step:v?+v.dataset.animationStep:null,phase:v?+v.dataset.animationPhase:null,final:v?+v.dataset.animationFinalPhase:null};})()`);
          const n = Number((st.counter.match(/\d+/) || [])[0]);
          if (n === step && st.step === step - 1 && st.phase === st.final && st.final >= 0) { ok = true; break; }
          await sleep(100);
        }
        if (!ok) throw new Error(`not at final ${lang} ${width} s${step}`);
        await sleep(150);
        const m = await page.evaluate(`(()=>{
          const svg=document.querySelector('.viz svg');
          const sv=svg.getBoundingClientRect();
          const cap=document.querySelector('.caption');
          const cv=cap?cap.getBoundingClientRect():null;
          const ctl=document.querySelector('.controls')||document.querySelector('.step-controls');
          const cb=ctl?ctl.getBoundingClientRect():null;
          let minFont=1e9;
          for (const t of svg.querySelectorAll('text')) {
            const r=t.getBoundingClientRect();
            if (r.width===0&&r.height===0) continue;
            const fs=parseFloat(getComputedStyle(t).fontSize);
            const scaleY=sv.height/svg.viewBox.baseVal.height;
            const css=fs*scaleY;
            if (css<minFont) minFont=css;
          }
          return {svgTop:sv.top,svgBottom:sv.bottom,svgH:sv.height,captionTop:cv?cv.top:null,captionBottom:cv?cv.bottom:null,controlsTop:cb?cb.top:null,controlsBottom:cb?cb.bottom:null,docHeight:document.documentElement.scrollHeight,viewport:innerHeight,minFont};
        })()`);
        rows[`${lang}-${width}-s${step}`] = m;
        console.log(`${lang} ${width} s${step}`, JSON.stringify(m));
        const capLimit = process.env.NEG ? 400 : 844;
        if (m.captionTop > capLimit) throw new Error(`caption below ${capLimit}: ${lang} ${width} s${step} ${m.captionTop}`);
        if (m.controlsBottom > 844) throw new Error(`controls below 844: ${lang} ${width} s${step} ${m.controlsBottom}`);
        if (m.svgBottom > 844) throw new Error(`stage below 844: ${lang} ${width} s${step} ${m.svgBottom}`);
        if (m.minFont < 10) throw new Error(`font under 10 CSS px: ${lang} ${width} s${step} ${m.minFont}`);
        if (!process.env.NEG) writeFileSync(`${out}/geometry.json`, JSON.stringify(rows, null, 2));
      }
      page.close();
    }
  }
} finally {
  browser.close();
}
if (!process.env.NEG) writeFileSync(`${out}/geometry.json`, JSON.stringify(rows, null, 2));
console.log('DONE');
