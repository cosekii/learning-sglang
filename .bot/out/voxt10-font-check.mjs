// Desktop font gate for the animated Ch.10 steps: every visible SVG <text> at
// 1440x900 must render at >=10 CSS px (EVAL §6). Also checks zh desktop.
import { launch, sleep } from '../../scripts/lib/browser.mjs';
const base = (process.env.BASE || 'http://localhost:4324/learning-sglang').replace(/\/$/, '');
const steps = [1, 2, 3, 5, 6, 7, 8, 9, 10, 11];
const read = `(() => {
  const svg = document.querySelector('.viz svg');
  const opacity = (el) => { let v = 1; for (let n = el; n && n !== svg; n = n.parentElement) { const s = getComputedStyle(n); if (s.display==='none'||s.visibility==='hidden') return 0; v *= Number(s.opacity); } return v; };
  const xs = [...svg.querySelectorAll('text')].filter((e) => e.textContent.trim() && opacity(e) >= 0.05).map((e) => { const c = e.getScreenCTM(); return c ? { px: parseFloat(getComputedStyle(e).fontSize) * Math.hypot(c.b, c.d), t: e.textContent.trim().replace(/\\s+/g,' ') } : null; }).filter(Boolean);
  xs.sort((a,b)=>a.px-b.px);
  return xs[0] ? { min: Math.round(xs[0].px*1000)/1000, text: xs[0].t } : { min: null };
})()`;
const browser = await launch({});
const keep = setInterval(() => {}, 1000);
let fails = 0;
try {
  for (const lang of ['en', 'zh']) {
    for (const n of steps) {
      const page = await browser.tab({ width: 1440, height: 900 });
      await page.goto(`${base}/voxt/ch/file-transcription/`);
      await page.evaluate(`localStorage.setItem('lang','${lang}'); localStorage.setItem('deep','0');`);
      await page.goto(`${base}/voxt/ch/file-transcription/?step=${n}`);
      await sleep(1500);
      // sample a few phases to catch late-phase text
      let worst = { min: 999 };
      for (let i = 0; i < 6; i++) {
        const r = await page.evaluate(read);
        if (r.min != null && r.min < worst.min) worst = r;
        await sleep(700);
      }
      const ok = worst.min >= 10;
      if (!ok) fails++;
      console.log(`${lang} step ${n}: ${ok ? 'OK' : 'FAIL'} min=${worst.min} «${worst.text}»`);
      await page.close();
    }
  }
} finally {
  clearInterval(keep);
  await browser.close();
}
console.log(`\n${fails} desktop font failures`);
process.exit(fails ? 1 : 0);
