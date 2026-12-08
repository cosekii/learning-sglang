// Assert Voxt Ch.19 Step 1 plays the card's exits on the same card: copy (2 s), insert
// (hides, then returns unconfirmed), try again (result changes language), follow-up
// (turn 2 still writing), close (the card is cleared and its follow-up cancelled); and
// the settled final state shows a separate recap, never the reopened closed card.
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
    texts: texts.map((o) => o.s), chain: texts.map((o) => o.s).join(' | '), over, overlaps };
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
  ? { status: '✓ 已复制', inserting: '卡片 A · 插入中', cardTitle: '答案卡', paste: '粘贴没确认',
      again: '另一种语言', follow: '还在写', close: '取消', closed: '卡片已关闭', recap: '回顾',
      resultBefore: '结果 · 答案', resultAfter: '结果 · 答案，换成另一种语言' }
  : { status: '✓ copied', inserting: 'CARD A · INSERTING', cardTitle: 'ANSWER CARD', paste: 'paste not confirmed',
      again: 'another language', follow: 'still writing', close: 'cancel', closed: 'CARD CLOSED', recap: 'RECAP',
      resultBefore: 'result · the answer', resultAfter: 'result · the answer, in another language' };
const hasCard = (texts, w) => texts.some((s) => s.includes(w.cardTitle));
const near = (ms) => ms >= 1800 && ms <= 2400;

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
        while (Date.now() - started < 18000 && !done) {
          const st = await page.evaluate(stateNow);
          if (st.step !== 0) { await sleep(60); continue; }
          const key = st.phase === st.final ? 'final' : st.phase;
          if (!seen.has(key)) {
            if (st.phase === 6) t6 = Date.now();
            if (st.phase === 7 && t6 != null) copyMs = Date.now() - t6;
            seen.set(key, st);
            if ([6, 7, 8, 9, 10, 11].includes(st.phase) || key === 'final') {
              const tag = key === 'final' ? 'final' : `p${st.phase}`;
              writeFileSync(`${OUT}/${name}-${tag}.png`, await page.screenshot());
            }
            if (key === 'final') done = true;
          }
          await sleep(60);
        }
        results.push({ name, entry, lang: c.lang, viewport: `${c.width}x${c.height}`, expect: c.expect, copyMs,
          p5: seen.get(5), copy: seen.get(6), insert: seen.get(7), ret: seen.get(8),
          again: seen.get(9), follow: seen.get(10), close: seen.get(11), final: seen.get('final') });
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
  for (const [k, ph] of [['phase 5', r.p5], ['phase 6', r.copy], ['phase 7', r.insert], ['phase 8', r.ret],
    ['phase 9', r.again], ['phase 10', r.follow], ['phase 11', r.close], ['final', r.final]]) a(!!ph, `reached ${k}`);
  if (r.p5) a(!r.p5.chain.includes(w.status), `phase 5 has no copy status yet (found "${w.status}")`);
  if (r.copy) a(r.copy.texts.some((s) => s.includes(w.status)), `phase 6 shows the exact copy status "${w.status}"`);
  if (r.insert) {
    a(!r.insert.chain.includes(w.status), `phase 7 dropped the copy status "${w.status}"`);
    a(r.insert.chain.includes(w.inserting), `phase 7 shows the inserting card "${w.inserting}"`);
    a(!hasCard(r.insert.texts, w), `phase 7 hides the answer card "${w.cardTitle}"`);
  }
  if (r.ret) {
    a(!r.ret.chain.includes(w.inserting), `phase 8 dropped the inserting card "${w.inserting}"`);
    a(hasCard(r.ret.texts, w), `phase 8 shows the answer card back "${w.cardTitle}"`);
    a(r.ret.chain.includes(w.paste), `phase 8 says the paste is unconfirmed "${w.paste}"`);
    a(r.ret.texts.includes(w.resultBefore) && !r.ret.texts.includes(w.resultAfter), 'phase 8 still shows the original result line');
  }
  if (r.again) {
    a(hasCard(r.again.texts, w), 'phase 9 still has the card (it is not closed yet)');
    a(r.again.texts.includes(w.resultAfter), `phase 9 changed the result line to "${w.resultAfter}"`);
    a(!r.again.texts.includes(w.resultBefore), 'phase 9 no longer shows the original result line');
  }
  if (r.follow) a(r.follow.chain.includes(w.follow), `phase 10 shows the follow-up still writing "${w.follow}"`);
  if (r.close) {
    a(!hasCard(r.close.texts, w), `phase 11 removed the card "${w.cardTitle}"`);
    a(!r.close.texts.includes(w.resultAfter), 'phase 11 no longer shows the translated result');
    a(r.close.texts.includes(w.closed), `phase 11 says the card is closed "${w.closed}"`);
    a(r.close.chain.includes(w.close), `phase 11 says the follow-up is cancelled "${w.close}"`);
  }
  if (r.final) {
    a(!!r.expect && r.final.texts.includes(r.expect), `final recap keeps the chain "${r.expect}"`);
    a(!hasCard(r.final.texts, w), `final does not reopen the closed card "${w.cardTitle}"`);
    a(!r.final.texts.includes(w.resultAfter), 'final does not show the closed card\'s result');
    a(r.final.texts.some((t) => t.includes(w.recap)), `final shows a separate recap "${w.recap}"`);
    a(r.final.phase === r.final.final, `captured at the final phase ${r.final.final} (got ${r.final.phase})`);
  }
  a(r.copyMs !== null && near(r.copyMs), `copy mark held ~2 s (got ${r.copyMs} ms, want 1800–2400)`);
  for (const [label, st] of [['copy', r.copy], ['insert', r.insert], ['return', r.ret], ['again', r.again],
    ['follow', r.follow], ['close', r.close], ['final', r.final]]) {
    if (!st) continue;
    a(st.over.length === 0, `${label} phase has no text past the stage edge (got ${JSON.stringify(st.over)})`);
    a(st.overlaps === 0, `${label} phase has no text overlap (got ${st.overlaps})`);
  }
}
// Controls: the two-second window and the close check must both reject the wrong case.
const en = words('en');
assertions.push({ combo: 'control', ok: !near(900), msg: 'negative control: a 900 ms copy hold fails the two-second window' });
assertions.push({ combo: 'control', ok: !near(3000), msg: 'negative control: a 3000 ms copy hold fails the two-second window' });
assertions.push({ combo: 'control', ok: near(2000), msg: 'sanity: a 2000 ms copy hold passes the window' });
assertions.push({ combo: 'control', ok: hasCard([en.cardTitle, en.resultAfter], en), msg: 'negative control: a kept card trips the close check' });

const failures = assertions.filter((x) => !x.ok);
writeFileSync(`${OUT}/matrix.json`, JSON.stringify({ results, assertions, failures }, null, 2));
console.log(`assertions ${assertions.length - failures.length}/${assertions.length}, failures ${failures.length}`);
for (const r of results) console.log(`${r.name}: copy ${r.copyMs} ms`);
if (failures.length) {
  console.log(failures.map((f) => `${f.combo}: ${f.msg}`).join('\n'));
  process.exit(1);
}
