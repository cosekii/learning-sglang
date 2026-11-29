// Verdict-step round audit: ch1 S3/S4, ch2 S2/S3 verdicts land as events,
// ch3 S1 frame labels without ' ms'. Needs the dev server; BASE env overrides.
// Run: BASE=http://localhost:4341/learning-sglang node .bot/out/voxt-verdict-audit.mjs
// Matrix: 5 steps x {en-desktop, zh-desktop, zh-390} x direct, plus zh-desktop
// previous-step entry; two mechanism states per combo (mid-lap and final phase).
// Mechanism assertions: at the early state the gate/check is shown but its
// verdict has NOT landed (count of the verdict substring is at its base
// level); at the final state every verdict is present.
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { launch, sleep } from '../../scripts/lib/browser.mjs';

const base = (process.env.BASE || 'http://localhost:4321/learning-sglang').replace(/\/$/, '');
const out = process.env.OUT || '.bot/out/voxt-verdict-audit';
const targets = [
  // ch1 S3: 8 phases x 900 ms + 2.2 s rest = 9.4 s lap. Early ~phase 2:
  // row A's check shows only its question; 'A ≠ B' has not landed.
  { slug: 'one-dictation', step: 3, t1: 2500, t2: 8800,
    counts: [{ text: '≠', early: 0 }], finalText: ['A ≠ B', 'B = B'] },
  // ch1 S4: 8 phases = 9.4 s lap. Early ~phase 2: source 0's card arrived,
  // its cancelled mark has not landed; only 'A = CANCELLED'/'A = 已取消' shows.
  { slug: 'one-dictation', step: 4, t1: 2500, t2: 8800,
    counts: [{ text: 'cancelled', lang: 'en', early: 0 }, { text: '已取消', lang: 'zh', early: 1 }], finalText: [] },
  // ch2 S2: 11 phases = 12.1 s lap. Early ~phase 2: gate neutral. The panel
  // title 'ACCESSIBILITY: OFF' holds one OFF in en; the gate verdict adds one.
  { slug: 'helper-permissions-hotkeys', step: 2, t1: 2500, t2: 11300,
    counts: [{ text: 'OFF', lang: 'en', early: 1 }, { text: 'OFF', lang: 'zh', early: 0 },
      { text: 'ON', lang: 'en', early: 1 }, { text: 'ON', lang: 'zh', early: 0 }],
    finalText: ['0 key messages', '1 key message'], finalTextZh: ['0 条按键消息', '1 条按键消息'] },
  // ch2 S3: 7 phases = 8.5 s lap. Early ~phase 2: microphone neutral, no
  // verdict text yet.
  { slug: 'helper-permissions-hotkeys', step: 3, t1: 2500, t2: 7700,
    counts: [{ text: 'permission_denied', early: 0 }],
    finalText: ['permission_denied', 'recording starts'], finalTextZh: ['permission_denied', '录音开始'] },
  // ch3 S1: 12 phases = 13 s lap. Frame cards now read '900–1000' (no ' ms').
  { slug: 'microphone-to-voice-frames', step: 1, t1: 2500, t2: 12200, noPrevious: true,
    counts: [{ text: '900–1000 ms', early: 0, land: false }], finalText: ['900–1000'] },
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
          for (const c of tgt.counts ?? []) {
            if (c.lang && c.lang !== view.lang) continue;
            const got = count(a.body, c.text);
            if (got !== c.early) failures.push(`${name}: early count of "${c.text}" = ${got}, want ${c.early}`);
            if (c.land !== false && count(b.body, c.text) <= got) failures.push(`${name}: verdict "${c.text}" did not land (${got} -> ${count(b.body, c.text)})`);
          }
          const wants = view.lang === 'zh' && tgt.finalTextZh ? tgt.finalTextZh : (tgt.finalText ?? []);
          for (const want of wants) if (!b.body.includes(want)) failures.push(`${name}: final state missing "${want}"`);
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
