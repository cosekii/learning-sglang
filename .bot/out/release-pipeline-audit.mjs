import { launch, sleep } from '../../scripts/lib/browser.mjs';

const base = 'http://localhost:4321/learning-sglang/voxt/ch/release-pipeline/';
const browser = await launch({ port: 9387, width: 1440, height: 900 });
const failures = [];
const seen = [];
const states = ['draft', 'public', 'checked', 'withdrawn'];

const views = {
  'en-desktop': { lang: 'en', width: 1440, height: 900 },
  'zh-desktop': { lang: 'zh', width: 1440, height: 900 },
  'en-360': { lang: 'en', width: 360, height: 780, mobile: true },
  'en-390': { lang: 'en', width: 390, height: 844, mobile: true },
  'en-430': { lang: 'en', width: 430, height: 932, mobile: true },
  'zh-360': { lang: 'zh', width: 360, height: 780, mobile: true },
  'zh-390': { lang: 'zh', width: 390, height: 844, mobile: true },
  'zh-430': { lang: 'zh', width: 430, height: 932, mobile: true },
};

const read = `(() => {
  const f = document.querySelector('figure.viz');
  const s = f.querySelector('svg');
  const r = s.getBoundingClientRect();
  const texts = [...s.querySelectorAll('text')].filter(t => t.getClientRects().length);
  const out = texts.map(t => { const b = t.getBoundingClientRect(); return { text: t.textContent.trim(), l: b.left - r.left, rr: b.right - r.right }; }).filter(o => o.l < -1 || o.rr > 1);
  return { phase: f.dataset.animationPhase, state: f.dataset.releaseState,
    text: s.textContent.replace(/\\s+/g, ' ').trim(), out,
    minFont: Math.min(...texts.map(t => parseFloat(getComputedStyle(t).fontSize))) };
})()`;

async function load(tab, lang, step) {
  await tab.goto(base + '?step=' + step);
  await tab.evaluate(`localStorage.setItem('lang', '${lang}'); localStorage.setItem('deep', '0')`);
  await tab.goto(base + '?step=' + step);
}

try {
  for (const [name, v] of Object.entries(views)) {
    for (const step of [1, 2, 3, 4, 5, 6, 7]) {
      const tab = await browser.tab({ width: v.width, height: v.height, mobile: !!v.mobile });
      await load(tab, v.lang, step);
      await sleep(500);
      const early = await tab.evaluate(read);
      if (step === 6) {
        const seq = [early.state];
        for (let i = 1; i < 4; i++) { await sleep(1250); seq.push((await tab.evaluate(read)).state); }
        const late = await tab.evaluate(read);
        seen.push({ id: `${name}-s${step}`, seq: seq.join('>'), minFont: late.minFont, out: late.out.length });
        if (seq.join('>') !== states.join('>')) failures.push(`${name}-s6: states ${seq.join('>')} != ${states.join('>')}`);
        if (late.out.length) failures.push(`${name}-s6: ${late.out.length} text outside svg`);
      } else {
        await sleep(3800);
        const late = await tab.evaluate(read);
        seen.push({ id: `${name}-s${step}`, early: early.phase, late: late.phase, minFont: late.minFont, out: late.out.length, changed: early.text !== late.text });
        if (early.phase === late.phase) failures.push(`${name}-s${step}: phase did not advance`);
        if (early.text === late.text) failures.push(`${name}-s${step}: stage text did not change`);
        if (late.out.length) failures.push(`${name}-s${step}: ${late.out.length} text outside svg: ${late.out.map(o => o.text).join(' | ')}`);
        if (v.width >= 1440 && late.minFont < 10) failures.push(`${name}-s${step}: font ${late.minFont}px < 10`);
      }
      // Deep drawer, once per step for the two representative views.
      if ((name === 'en-desktop' || name === 'zh-390')) {
        await tab.evaluate("document.querySelector('button.deep')?.click()");
        await sleep(300);
        const drawer = await tab.evaluate(`(() => {
          const p = document.querySelector('#deep-panel'); const b = p.querySelector('.deep-body');
          const btn = document.querySelector('button.deep');
          return { open: !!p.open, expanded: btn.getAttribute('aria-expanded'), bodyOverflow: b.scrollWidth - b.clientWidth,
            pageOverflow: document.documentElement.scrollWidth - window.innerWidth };
        })()`);
        seen.push({ id: `${name}-s${step}-deep`, ...drawer });
        if (!drawer.open || drawer.expanded !== 'true') failures.push(`${name}-s${step}: deep drawer did not open`);
        if (drawer.bodyOverflow > 1) failures.push(`${name}-s${step}: deep body overflows ${drawer.bodyOverflow}px`);
        if (drawer.pageOverflow > 1) failures.push(`${name}-s${step}: page overflows ${drawer.pageOverflow}px`);
        await tab.evaluate("document.querySelector('#deep-panel')?.close()");
      }
      await tab.close();
    }
  }
  // Previous-step entry: step N-1 then ArrowRight, for one desktop and one phone.
  for (const [name, v] of [['en-desktop', views['en-desktop']], ['zh-390', views['zh-390']]]) {
    for (const step of [2, 3, 4, 5, 6, 7]) {
      const tab = await browser.tab({ width: v.width, height: v.height, mobile: !!v.mobile });
      await load(tab, v.lang, step - 1);
      await sleep(400);
      await tab.press('ArrowRight');
      await sleep(4200);
      const late = await tab.evaluate(read);
      seen.push({ id: `${name}-prev-to-s${step}`, phase: late.phase, state: late.state, out: late.out.length });
      if (Number(late.phase) !== 3) failures.push(`${name}-prev-to-s${step}: phase ${late.phase}, expected 3`);
      if (late.out.length) failures.push(`${name}-prev-to-s${step}: text outside svg`);
      await tab.close();
    }
  }
} finally {
  await browser.close();
}
console.log(JSON.stringify({ failures, seenCount: seen.length, seen }, null, 1));
process.exit(failures.length ? 1 : 0);
