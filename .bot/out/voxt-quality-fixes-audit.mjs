// Quality-findings round audit: Voxt 12 Step 7 (? pills persist, no Speaker labels)
// and Voxt 15 Step 2 (stored line switches raw -> fixed at the answer phase).
// Needs the dev server; BASE env overrides. Run: BASE=http://localhost:4336/learning-sglang node .bot/out/voxt-quality-fixes-audit.mjs
// Matrix: 2 steps x {en-desktop, zh-desktop, zh-390} x direct, plus zh-desktop
// previous-step entry; two mechanism states per combo (mid-lap and final phase).
// Also asserts the mechanism itself: no "Speaker 1/2" tag on ch12 step 7 at any
// phase, and ch15 step 2 line 1 reads Preeya early, Priya at the final phase.
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { launch, sleep } from '../../scripts/lib/browser.mjs';

const base = (process.env.BASE || 'http://localhost:4321/learning-sglang').replace(/\/$/, '');
const out = process.env.OUT || '.bot/out/voxt-quality-fixes-audit';
const targets = [
  // 4 phases x 900 ms + 2.2 s rest = 5.8 s lap; final phase holds 2.7-5.8 s
  { slug: 'meeting-capture-modes', step: 7, t1: 2000, t2: 4700, finalText: ['?'], absent: ['Speaker 1', 'Speaker 2'] },
  // 5 phases x 900 ms + 2.2 s rest = 6.7 s lap; final phase holds 3.6-6.7 s
  { slug: 'meeting-summary-and-export', step: 2, t1: 2000, t2: 6200, earlyText: ['can Preeya join'], finalText: ['can Priya join Thursday'], absentEarly: ['can Priya join Thursday'] },
];
const views = [
  { name: 'en-desktop', lang: 'en', width: 1440, height: 900, mobile: false, gateFont: true },
  { name: 'zh-desktop', lang: 'zh', width: 1440, height: 900, mobile: false, gateFont: true },
  { name: 'zh-390', lang: 'zh', width: 390, height: 844, mobile: true, gateFont: false },
];
const failures = [];
const rows = [];
mkdirSync(out, { recursive: true });

const readState = `(() => {
  const root = document.querySelector('.viz');
  const svg = root?.querySelector('svg');
  if (!root || !svg) return { missing: true };
  const texts = [...svg.querySelectorAll('text')].filter((el) => {
    if (!el.textContent.trim()) return false;
    for (let node = el; node && node !== svg; node = node.parentElement) {
      const style = getComputedStyle(node);
      if (style.display === 'none' || style.visibility === 'hidden') return false;
    }
    return true;
  });
  const sizes = texts.filter((el) => !/^(loops|循环)$/.test(el.textContent.trim())).map((el) => {
    const ctm = el.getScreenCTM();
    return ctm ? parseFloat(getComputedStyle(el).fontSize) * Math.hypot(ctm.b, ctm.d) : 0;
  });
  const boxes = texts.map((el) => ({ el, rect: el.getBoundingClientRect() }));
  const overlaps = [];
  for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) {
    const a = boxes[i].rect, b = boxes[j].rect;
    if (Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1)
      overlaps.push([boxes[i].el.textContent.trim().slice(0, 30), boxes[j].el.textContent.trim().slice(0, 30)]);
  }
  const svgRect = svg.getBoundingClientRect();
  const overflow = boxes.filter(({ rect }) => rect.left < svgRect.left - 1 || rect.right > svgRect.right + 1)
    .map(({ el }) => el.textContent.trim().slice(0, 40));
  return {
    step: root.getAttribute('data-animation-step'),
    phase: root.getAttribute('data-animation-phase'),
    finalPhase: root.getAttribute('data-animation-final-phase'),
    counter: document.querySelector('.counter')?.textContent.trim().replace(/\\s+/g, ' '),
    lang: document.documentElement.dataset.lang,
    body: texts.map((el) => el.textContent.trim()).join('\\n'),
    minFont: sizes.length ? Math.round(Math.min(...sizes) * 1000) / 1000 : null,
    overlaps, overflow,
  };
})()`;

const browser = await launch({ width: 1440, height: 900 });
const keepAlive = setInterval(() => {}, 1000);
try {
  for (const tgt of targets) {
    const chapter = `${base}/voxt/ch/${tgt.slug}/`;
    const s = tgt.step;
    for (const view of views) {
      for (const entry of view.name === 'zh-desktop' ? ['direct', 'previous'] : ['direct']) {
        const name = `${tgt.slug}-${view.name}-${entry}-s${s}`;
        const page = await browser.tab({ width: view.width, height: view.height, mobile: view.mobile });
        await page.goto(chapter);
        await page.evaluate(`localStorage.setItem('lang', '${view.lang}')`);
        if (entry === 'direct') {
          await page.goto(`${chapter}?step=${s}`);
        } else {
          await page.goto(`${chapter}?step=${s - 1}`);
          await sleep(1200);
          await page.press('ArrowRight');
        }
        const states = [];
        for (const [idx, wait] of [tgt.t1, tgt.t2 - tgt.t1].entries()) {
          await sleep(wait);
          const st = await page.evaluate(readState);
          st.clock = idx === 0 ? tgt.t1 : tgt.t2;
          states.push(st);
          writeFileSync(join(out, `${name}-p${idx + 1}.png`), await page.screenshot());
        }
        await page.close();
        for (const st of states) {
          const tag = `${name}@${st.clock}`;
          if (st.missing) { failures.push(`${tag}: viz missing`); continue; }
          if (Number(st.step) !== s - 1) failures.push(`${tag}: step attr ${st.step} != ${s - 1}`);
          if (!st.counter?.startsWith(`0${s} /`)) failures.push(`${tag}: counter "${st.counter}"`);
          if (st.lang !== view.lang) failures.push(`${tag}: lang ${st.lang}`);
          if (view.gateFont && st.minFont !== null && st.minFont < 10) failures.push(`${tag}: minFont ${st.minFont}`);
          if (st.overlaps.length) failures.push(`${tag}: overlaps ${JSON.stringify(st.overlaps.slice(0, 3))}`);
          if (st.overflow.length) failures.push(`${tag}: overflow ${JSON.stringify(st.overflow.slice(0, 3))}`);
          for (const bad of tgt.absent ?? []) if (st.body.includes(bad)) failures.push(`${tag}: forbidden "${bad}" on stage`);
        }
        const [a, b] = states;
        if (!a.missing && !b.missing) {
          if (Number(a.phase) < 1) failures.push(`${name}: phase not started at ${tgt.t1}ms (${a.phase})`);
          if (b.phase !== b.finalPhase) failures.push(`${name}: not final phase at ${tgt.t2}ms (${b.phase}/${b.finalPhase})`);
          for (const want of tgt.earlyText ?? []) if (!a.body.includes(want)) failures.push(`${name}: early state missing "${want}"`);
          for (const bad of tgt.absentEarly ?? []) if (a.body.includes(bad)) failures.push(`${name}: early state already has "${bad}"`);
          for (const want of tgt.finalText ?? []) if (!b.body.includes(want)) failures.push(`${name}: final state missing "${want}"`);
          rows.push({ name, phase1: a.phase, phase2: b.phase, minFont: Math.min(a.minFont ?? 99, b.minFont ?? 99) });
        }
      }
    }
  }
} finally {
  clearInterval(keepAlive);
  await browser.close();
}
writeFileSync(join(out, 'report.json'), JSON.stringify({ rows, failures }, null, 2));
console.log(`states: ${rows.length * 2}, failures: ${failures.length}`);
for (const f of failures) console.log(`FAIL ${f}`);
console.log(`min desktop font: ${Math.min(...rows.filter((r) => !r.name.includes('390')).map((r) => r.minFont))}`);
