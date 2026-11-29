// Verdict-step round 2 audit: ch14 S3/S4/S5 (bracket snap, dedupe drop, anchor
// flip) and ch16 S1-S5 (dots land, sum completes, with/without lands, checks
// tick, strike lands). Needs the dev server; BASE env overrides.
// Run: BASE=http://localhost:4341/learning-sglang node .bot/out/voxt-verdict2-audit.mjs
// Matrix: 8 steps x {en-desktop, zh-desktop, zh-390} x direct, plus zh-desktop
// previous-step entry (skipped for a chapter's step 1); two mechanism states
// per combo (mid-lap and final phase). Assertions are per-target strings,
// counts, circle counts and the Authorization line's text-decoration.
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { launch, sleep } from '../../scripts/lib/browser.mjs';

const base = (process.env.BASE || 'http://localhost:4321/learning-sglang').replace(/\/$/, '');
const out = process.env.OUT || '.bot/out/voxt-verdict2-audit';
const targets = [
  // ch14 S3: 7 phases = 8.5 s lap. Early ~phase 2: request 2 flush at 2:00.
  { slug: 'meeting-speaker-labels', step: 3, t1: 2500, t2: 7900,
    earlyText: ['2:00–3:00'], absentEarly: ['1:59–3:00'], finalText: ['1:59–3:00'] },
  // ch14 S4: 6 phases = 7.6 s lap. Early ~phase 3: both lines full strength.
  { slug: 'meeting-speaker-labels', step: 4, t1: 3400, t2: 7000,
    earlyText: ['[S02] sounds right'], counts: [{ text: 'heard before', lang: 'en', early: 0 }, { text: '听过', lang: 'zh', early: 0 }] },
  // ch14 S5: 5 phases = 6.7 s lap. Early ~phase 1: [S01] tags; final: s2.
  { slug: 'meeting-speaker-labels', step: 5, t1: 1600, t2: 6100,
    earlyText: ['[S01] sounds right'], absentEarly: ['s2 sounds right'], finalText: ['s2 sounds right'] },
  // ch16 S1: 6 phases = 7.6 s lap. Early ~phase 2: one dot on the bar.
  { slug: 'logs-tests-and-evaluation', step: 1, t1: 2500, t2: 7000, noPrevious: true,
    circles: { early: 1, final: 3 } },
  // ch16 S2: 6 phases = 7.6 s lap. Early ~phase 3: formula, no result yet.
  { slug: 'logs-tests-and-evaluation', step: 2, t1: 3400, t2: 7000,
    counts: [{ text: '= 515', early: 0 }], finalText: ['= 515'] },
  // ch16 S3: 5 phases = 6.7 s lap. Early ~phase 2: with-dictionary only.
  { slug: 'logs-tests-and-evaluation', step: 3, t1: 2500, t2: 6100,
    earlyText: ['7 / 10'], absentEarly: ['without', '+3'], finalText: ['without', '+3'], finalTextZh: ['没有', '+3'] },
  // ch16 S4: 6 phases = 7.6 s lap. Early ~phase 1: untried cards.
  { slug: 'logs-tests-and-evaluation', step: 4, t1: 1600, t2: 7000,
    counts: [{ text: '✓', early: 0 }, { text: '□', early: 4, land: false }], finalCounts: [{ text: '✓', count: 4 }, { text: '□', count: 0 }] },
  // ch16 S5: 6 phases = 7.6 s lap. Early ~phase 3: line whole, no strike.
  { slug: 'logs-tests-and-evaluation', step: 5, t1: 3400, t2: 7000, strike: true,
    counts: [{ text: 'never reach the diary', lang: 'en', early: 0 }, { text: '永远进不了日记', lang: 'zh', early: 0 }] },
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
  const visible = (el) => {
    for (let node = el; node && node !== svg; node = node.parentElement) {
      const style = getComputedStyle(node);
      if (style.display === 'none' || style.visibility === 'hidden') return false;
    }
    return true;
  };
  const texts = [...svg.querySelectorAll('text')].filter((el) => el.textContent.trim() && visible(el));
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
  const auth = texts.find((el) => el.textContent.includes('Authorization'));
  return {
    step: root.getAttribute('data-animation-step'),
    phase: root.getAttribute('data-animation-phase'),
    finalPhase: root.getAttribute('data-animation-final-phase'),
    counter: document.querySelector('.counter')?.textContent.trim().replace(/\\s+/g, ' '),
    lang: document.documentElement.dataset.lang,
    body: texts.map((el) => el.textContent.trim()).join('\\n'),
    circles: [...svg.querySelectorAll('circle')].filter(visible).length,
    strike: auth ? (auth.getAttribute('text-decoration') || '').includes('line-through') : null,
    minFont: sizes.length ? Math.round(Math.min(...sizes) * 1000) / 1000 : null,
    overlaps, overflow,
  };
})()`;

const count = (body, s) => body.split(s).length - 1;
const browser = await launch({ width: 1440, height: 900 });
const keepAlive = setInterval(() => {}, 1000);
try {
  for (const tgt of targets) {
    const chapter = `${base}/voxt/ch/${tgt.slug}/`;
    const s = tgt.step;
    for (const view of views) {
      for (const entry of view.name === 'zh-desktop' && !tgt.noPrevious ? ['direct', 'previous'] : ['direct']) {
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
        }
        const [a, b] = states;
        if (!a.missing && !b.missing) {
          if (Number(a.phase) < 1) failures.push(`${name}: phase not started at ${tgt.t1}ms (${a.phase})`);
          if (b.phase !== b.finalPhase) failures.push(`${name}: not final phase at ${tgt.t2}ms (${b.phase}/${b.finalPhase})`);
          for (const want of tgt.earlyText ?? []) if (!a.body.includes(want)) failures.push(`${name}: early state missing "${want}"`);
          for (const bad of tgt.absentEarly ?? []) if (a.body.includes(bad)) failures.push(`${name}: early state already has "${bad}"`);
          const finalWants = view.lang === 'zh' && tgt.finalTextZh ? tgt.finalTextZh : (tgt.finalText ?? []);
          for (const want of finalWants) if (!b.body.includes(want)) failures.push(`${name}: final state missing "${want}"`);
          for (const c of tgt.counts ?? []) {
            if (c.lang && c.lang !== view.lang) continue;
            const got = count(a.body, c.text);
            if (got !== c.early) failures.push(`${name}: early count of "${c.text}" = ${got}, want ${c.early}`);
            if (c.land !== false && count(b.body, c.text) <= got) failures.push(`${name}: verdict "${c.text}" did not land (${got} -> ${count(b.body, c.text)})`);
          }
          for (const c of tgt.finalCounts ?? []) {
            const got = count(b.body, c.text);
            if (got !== c.count) failures.push(`${name}: final count of "${c.text}" = ${got}, want ${c.count}`);
          }
          if (tgt.circles) {
            if (a.circles !== tgt.circles.early) failures.push(`${name}: early circles ${a.circles}, want ${tgt.circles.early}`);
            if (b.circles !== tgt.circles.final) failures.push(`${name}: final circles ${b.circles}, want ${tgt.circles.final}`);
          }
          if (tgt.strike) {
            if (a.strike !== false) failures.push(`${name}: early strike ${a.strike}, want false`);
            if (b.strike !== true) failures.push(`${name}: final strike ${b.strike}, want true`);
          }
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
