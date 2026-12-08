// Assert Voxt Ch.19 Step 1 plays the card's copy and insert exits on the same card,
// the copy check mark stays up for the real two seconds, and the card actually comes
// back (phase 8) before the settled final state keeps the causal chain.
// Six entry groups: English desktop, Chinese desktop, Chinese 390 px, each by
// ?step=1 (direct) and by ?step=2 -> ArrowLeft (previous entry).
// usage: node scripts/voxt-ch19-step1-audit.mjs [outDir]
// Needs a dev server on the base URL and Node 22+; finds Chrome itself.
import { mkdirSync, writeFileSync } from 'node:fs';
import { launch, sleep } from './lib/browser.mjs';

const BASE = process.env.LS_BASE ?? 'http://localhost:4321/learning-sglang/voxt/ch/answer-cards-and-sessions/';
const OUT = process.argv[2] ?? '.bot/out/voxt-ch19-step1';
mkdirSync(OUT, { recursive: true });

const stateNow = `(() => {
  const r = document.querySelector('figure.viz');
  const svg = r?.querySelector('svg');
  const vb = svg?.viewBox?.baseVal;
  const W = vb?.width ?? 0;
  const texts = [...(svg?.querySelectorAll('text') ?? [])].map((t) => {
    const b = t.getBBox();
    return { s: (t.textContent || '').trim(), x: b.x, y: b.y, w: b.width, h: b.height };
  }).filter((o) => o.s);
  let over = texts.filter((o) => o.x + o.w > W + 1).map((o) => o.s);
  let overlaps = 0;
  for (let a = 0; a < texts.length; a++) for (let b = a + 1; b < texts.length; b++) {
    const A = texts[a], B = texts[b];
    const ox = Math.min(A.x + A.w, B.x + B.w) - Math.max(A.x, B.x);
    const oy = Math.min(A.y + A.h, B.y + B.h) - Math.max(A.y, B.y);
    if (ox > 1 && oy > 1) overlaps++;
  }
  return { phase: Number(r?.dataset.animationPhase), step: Number(r?.dataset.animationStep),
    final: Number(r?.dataset.animationFinalPhase), lang: document.documentElement.dataset.lang,
    chain: texts.map((o) => o.s).join(' | '), over, overlaps };
})()`;

const combos = [
  { name: 'en-desktop', lang: 'en', width: 1200, height: 900, mobile: false,
    expect: 'copy ✓ 2 s → insert hides card → paste unconfirmed → back' },
  { name: 'zh-desktop', lang: 'zh', width: 1200, height: 900, mobile: false,
    expect: '复制 ✓ 2 秒 → 插入时卡先藏 → 没确认 → 回来' },
  { name: 'zh-390', lang: 'zh', width: 390, height: 844, mobile: true,
    expect: '复制 ✓ 2 秒 → 藏起 → 没确认 → 回来' },
];
const words = (lang) => lang === 'zh'
  ? { status: '✓ 已复制', inserting: '卡片 A · 插入中', answerCard: '答案卡 · 在 Mail 里改写', paste: '粘贴没确认' }
  : { status: '✓ copied', inserting: 'CARD A · INSERTING', answerCard: 'ANSWER CARD · REWRITE', paste: 'paste not confirmed' };

let browser;
const results = [];
try {
  browser = await launch({ port: 9381 });
  for (const c of combos) {
    for (const entry of ['direct', 'prev']) {
      const name = `${c.name}-${entry}`;
      const page = await browser.tab({ width: c.width, height: c.height, mobile: c.mobile });
      try {
        await page.goto(BASE + '?step=1');
        await page.evaluate(`localStorage.setItem('lang', '${c.lang}')`);
        if (entry === 'direct') {
          await page.goto(BASE + '?step=1');
        } else {
          await page.goto(BASE + '?step=2');
          await sleep(600);
          await page.press('ArrowLeft');
        }
        const seen = new Map();
        const started = Date.now();
        let t6 = null, copyMs = null, done = false;
        while (Date.now() - started < 15000 && !done) {
          const st = await page.evaluate(stateNow);
          if (st.step !== 0) { await sleep(70); continue; }
          if (st.phase === 5 && !seen.has(5)) seen.set(5, st);
          if (st.phase === 6 && !seen.has(6)) {
            t6 = Date.now();
            seen.set(6, st);
            writeFileSync(`${OUT}/${name}-copy.png`, await page.screenshot());
          }
          if (st.phase === 7 && !seen.has(7)) {
            if (t6 != null) copyMs = Date.now() - t6;
            seen.set(7, st);
            writeFileSync(`${OUT}/${name}-insert.png`, await page.screenshot());
          }
          if (st.phase === 8 && !seen.has(8)) {
            seen.set(8, st);
            writeFileSync(`${OUT}/${name}-return.png`, await page.screenshot());
          }
          if (st.phase === 9 && !seen.has(9)) {
            seen.set(9, st);
            writeFileSync(`${OUT}/${name}-final.png`, await page.screenshot());
            done = true;
          }
          await sleep(60);
        }
        results.push({ name, entry, lang: c.lang, viewport: `${c.width}x${c.height}`, copyMs,
          p5: seen.get(5), copy: seen.get(6), insert: seen.get(7), ret: seen.get(8), final: seen.get(9) });
      } finally {
        await page.close();
      }
    }
  }
} finally {
  browser?.close();
}

const assertions = [];
for (const r of results) {
  const a = (ok, msg) => assertions.push({ combo: r.name, ok, msg });
  const w = words(r.lang);
  a(!!r.p5, 'reached phase 5 before the copy mark');
  a(!!r.copy, 'reached the copy phase 6');
  a(!!r.insert, 'reached the insert phase 7');
  a(!!r.ret, 'reached the return phase 8');
  a(!!r.final, 'reached the final phase 9');
  if (r.p5) a(!r.p5.chain.includes(w.status), `phase 5 has no copy status yet (found "${w.status}")`);
  if (r.copy) a(r.copy.chain.includes(w.status), `phase 6 shows the exact copy status "${w.status}"`);
  if (r.insert) {
    a(!r.insert.chain.includes(w.status), `phase 7 has dropped the copy status "${w.status}"`);
    a(r.insert.chain.includes(w.inserting), `phase 7 shows the inserting card "${w.inserting}"`);
    a(!r.insert.chain.includes(w.answerCard), `phase 7 hides the answer card "${w.answerCard}"`);
  }
  if (r.ret) {
    a(!r.ret.chain.includes(w.inserting), `phase 8 has dropped the inserting card "${w.inserting}"`);
    a(r.ret.chain.includes(w.answerCard), `phase 8 shows the answer card back "${w.answerCard}"`);
    a(r.ret.chain.includes(w.paste), `phase 8 says the paste is unconfirmed "${w.paste}"`);
  }
  if (r.final) {
    a(r.final.chain.includes(combos.find((c) => c.lang === r.lang && c.viewport === r.viewport)?.expect ?? ''), `final state keeps the chain`);
    a(r.final.final === 9, `final phase is 9 (got ${r.final.final})`);
  }
  a(r.copyMs !== null && r.copyMs >= 1800, `copy mark held ~2 s before insert (got ${r.copyMs} ms)`);
  for (const [label, st] of [['copy', r.copy], ['insert', r.insert], ['return', r.ret], ['final', r.final]]) {
    if (!st) continue;
    a(st.over.length === 0, `${label} phase has no text past the stage edge (got ${JSON.stringify(st.over)})`);
    a(st.overlaps === 0, `${label} phase has no text overlap (got ${st.overlaps})`);
  }
}

const failures = assertions.filter((x) => !x.ok);
writeFileSync(`${OUT}/matrix.json`, JSON.stringify({ results, assertions, failures }, null, 2));
console.log(`assertions ${assertions.length - failures.length}/${assertions.length}, failures ${failures.length}`);
for (const r of results) console.log(`${r.name}: copy ${r.copyMs} ms`);
if (failures.length) {
  console.log(failures.map((f) => `${f.combo}: ${f.msg}`).join('\n'));
  process.exit(1);
}
