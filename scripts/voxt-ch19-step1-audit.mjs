// Assert Voxt Ch.19 Step 1 plays the card's exits on the same card: copy (2 s), insert
// (hides, then returns unconfirmed), try again (result changes language), follow-up
// (turn 2 still writing), close (this card is cleared, its follow-up cancelled); the
// recap and chapter map each appear in their own highlighted phase, and the settled
// final state never reopens the closed card. Also checks the Step 1 deep drawer:
// aria-expanded, focus entry/return and body/page overflow at 360/390/430 px.
// Six entry groups for the shape, plus six drawer groups.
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
  const el = document.querySelector('.motion-focus');
  const fb = el ? el.getBBox() : null;
  return { phase: Number(r?.dataset.animationPhase), step: Number(r?.dataset.animationStep),
    final: Number(r?.dataset.animationFinalPhase), lang: document.documentElement.dataset.lang,
    texts: texts.map((o) => o.s), boxes: texts, chain: texts.map((o) => o.s).join(' | '), over, overlaps,
    focus: fb ? { x: fb.x, y: fb.y, w: fb.width, h: fb.height } : null };
})()`;

const drawerState = `(() => {
  const d = document.querySelector('#deep-panel'); const btn = document.querySelector('button.deep');
  const body = document.querySelector('.deep-body');
  return { open: !!d?.open, expanded: btn?.getAttribute('aria-expanded'),
    activeInDialog: !!(d && d.open && d.contains(document.activeElement)),
    focusOnLauncher: document.activeElement === btn,
    pageOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    bodyOverflow: body ? body.scrollWidth - body.clientWidth : -1 };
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
  ? { status: '✓ 已复制', inserting: '卡片 A · 插入中', cardTitle: '答案卡 · 在 Mail 里改写', paste: '粘贴没确认',
      again: '另一种语言', follow: '还在写', close: '取消', closed: '卡片已关闭', recap: '回顾',
      resultBefore: '结果 · 答案', resultAfter: '结果 · 答案，换成另一种语言', map: '（2）', next: '下一个例子' }
  : { status: '✓ copied', inserting: 'CARD A · INSERTING', cardTitle: 'ANSWER CARD', paste: 'paste not confirmed',
      again: 'another language', follow: 'still writing', close: 'cancel', closed: 'CARD CLOSED', recap: 'RECAP',
      resultBefore: 'result · the answer', resultAfter: 'result · the answer, in another language', map: '(2)', next: 'next: a fresh' };
const cardGone = (texts, w) => !texts.some((s) => s.includes(w.cardTitle));
const inside = (focus, b, tol = 3) => !!focus && !!b && b.x >= focus.x - tol && b.y >= focus.y - tol &&
  b.x + b.w <= focus.x + focus.w + tol && b.y + b.h <= focus.y + focus.h + tol;
const near = (ms) => ms >= 1800 && ms <= 2400;

let browser;
const results = [];
const drawer = [];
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
        await page.evaluate(`(() => { const s = document.createElement('style'); s.textContent = '.motion-focus{transition:none !important}'; document.head.appendChild(s); })()`);
        const seen = new Map();
        const started = Date.now();
        let t6 = null, copyMs = null, done = false;
        while (Date.now() - started < 19000 && !done) {
          const st = await page.evaluate(stateNow);
          if (st.step !== 0) { await sleep(60); continue; }
          const key = st.phase === st.final ? 'final' : st.phase;
          if (!seen.has(key)) {
            if (st.phase === 6) t6 = Date.now();
            if (st.phase === 7 && t6 != null) copyMs = Date.now() - t6;
            seen.set(key, st);
            if ([6, 7, 8, 9, 10, 11, 12].includes(st.phase) || key === 'final') {
              const tag = key === 'final' ? 'final' : `p${st.phase}`;
              writeFileSync(`${OUT}/${name}-${tag}.png`, await page.screenshot());
            }
            if (key === 'final') done = true;
          }
          await sleep(60);
        }
        results.push({ name, entry, lang: c.lang, viewport: `${c.width}x${c.height}`, expect: c.expect, copyMs,
          p5: seen.get(5), copy: seen.get(6), insert: seen.get(7), ret: seen.get(8), again: seen.get(9),
          follow: seen.get(10), close: seen.get(11), recap: seen.get(12), final: seen.get('final') });
      } finally {
        await page.close();
      }
    }
  }
  // Drawer: open the Step 1 deep dive, then Escape back.
  for (const lang of ['en', 'zh']) {
    for (const width of [360, 390, 430]) {
      const name = `drawer-${lang}-${width}`;
      const page = await browser.tab({ width, height: width === 360 ? 780 : width === 390 ? 844 : 900, mobile: true });
      try {
        await page.goto(BASE + '?step=1');
        await page.evaluate(`localStorage.setItem('lang', '${lang}')`);
        await page.goto(BASE + '?step=1');
        await sleep(700);
        await page.evaluate(`document.querySelector('button.deep')?.click()`);
        await sleep(500);
        const opened = await page.evaluate(drawerState);
        writeFileSync(`${OUT}/${name}-open.png`, await page.screenshot());
        await page.press('Escape');
        await sleep(400);
        const closed = await page.evaluate(drawerState);
        drawer.push({ name, lang, width, opened, closed });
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
    ['phase 9', r.again], ['phase 10', r.follow], ['phase 11', r.close], ['phase 12', r.recap], ['final', r.final]]) a(!!ph, `reached ${k}`);
  if (r.p5) a(!r.p5.chain.includes(w.status), `phase 5 has no copy status yet (found "${w.status}")`);
  if (r.copy) a(r.copy.texts.some((s) => s.includes(w.status)), `phase 6 shows the exact copy status "${w.status}"`);
  if (r.insert) {
    a(!r.insert.chain.includes(w.status), `phase 7 dropped the copy status "${w.status}"`);
    a(r.insert.chain.includes(w.inserting), `phase 7 shows the inserting card "${w.inserting}"`);
    a(cardGone(r.insert.texts, w), `phase 7 hides the answer card "${w.cardTitle}"`);
  }
  if (r.ret) {
    a(!r.ret.chain.includes(w.inserting), `phase 8 dropped the inserting card "${w.inserting}"`);
    a(!cardGone(r.ret.texts, w), `phase 8 shows the answer card back "${w.cardTitle}"`);
    a(r.ret.chain.includes(w.paste), `phase 8 says the paste is unconfirmed "${w.paste}"`);
    a(r.ret.texts.includes(w.resultBefore) && !r.ret.texts.includes(w.resultAfter), 'phase 8 still shows the original result line');
  }
  if (r.again) {
    a(!cardGone(r.again.texts, w), 'phase 9 still has the card (not closed yet)');
    a(r.again.texts.includes(w.resultAfter), `phase 9 changed the result line to "${w.resultAfter}"`);
    a(!r.again.texts.includes(w.resultBefore), 'phase 9 no longer shows the original result line');
  }
  if (r.follow) a(r.follow.chain.includes(w.follow), `phase 10 shows the follow-up still writing "${w.follow}"`);
  if (r.close) {
    a(cardGone(r.close.texts, w), `phase 11 cleared the card "${w.cardTitle}"`);
    a(!r.close.texts.includes(w.resultAfter), 'phase 11 no longer shows the translated result');
    a(r.close.texts.some((s) => s.includes(w.closed)), `phase 11 says the card is closed "${w.closed}"`);
    a(r.close.chain.includes(w.close), `phase 11 says the follow-up is cancelled "${w.close}"`);
  }
  if (r.recap) {
    a(r.recap.texts.includes(r.expect), `recap phase keeps the chain "${r.expect}"`);
    a(cardGone(r.recap.texts, w), `recap phase has no answer card "${w.cardTitle}"`);
    const title = r.recap.boxes.find((b) => b.s.includes(w.recap));
    a(inside(r.recap.focus, title), 'recap phase highlights the recap box');
  }
  if (r.final) {
    a(r.final.texts.includes(r.expect), `final keeps the recap chain "${r.expect}"`);
    a(cardGone(r.final.texts, w), `final does not reopen the closed card "${w.cardTitle}"`);
    a(!r.final.texts.includes(w.resultAfter), 'final does not show the closed card\'s result');
    a(r.final.texts.some((s) => s.includes(w.recap)), `final shows a separate recap "${w.recap}"`);
    const map = r.final.boxes.find((b) => b.s.includes(w.map));
    const next = r.final.boxes.find((b) => b.s.includes(w.next));
    a(inside(r.final.focus, map) && inside(r.final.focus, next), 'final phase highlights the chapter map and question');
    a(r.final.phase === r.final.final, `captured at the final phase ${r.final.final} (got ${r.final.phase})`);
  }
  a(r.copyMs !== null && near(r.copyMs), `copy mark held ~2 s (got ${r.copyMs} ms, want 1800–2400)`);
  for (const [label, st] of [['copy', r.copy], ['insert', r.insert], ['return', r.ret], ['again', r.again],
    ['follow', r.follow], ['close', r.close], ['recap', r.recap], ['final', r.final]]) {
    if (!st) continue;
    a(st.over.length === 0, `${label} phase has no text past the stage edge (got ${JSON.stringify(st.over)})`);
    a(st.overlaps === 0, `${label} phase has no text overlap (got ${st.overlaps})`);
  }
}
for (const d of drawer) {
  const a = (ok, msg) => assertions.push({ combo: d.name, ok, msg });
  a(d.opened.open === true, 'drawer opens');
  a(d.opened.expanded === 'true', `launcher aria-expanded is true (got ${d.opened.expanded})`);
  a(d.opened.activeInDialog === true, 'focus enters the drawer');
  a(d.opened.pageOverflow <= 0, `open drawer: no page overflow (got ${d.opened.pageOverflow})`);
  a(d.opened.bodyOverflow <= 0, `open drawer: no body overflow (got ${d.opened.bodyOverflow})`);
  a(d.closed.open === false, 'Escape closes the drawer');
  a(d.closed.expanded === 'false', `launcher aria-expanded is false after Escape (got ${d.closed.expanded})`);
  a(d.closed.focusOnLauncher === true, 'focus returns to the launcher after Escape');
}
// Controls: the two-second window and the cleared-card predicate must reject wrong cases.
const en = words('en');
assertions.push({ combo: 'control', ok: !near(900), msg: 'negative control: a 900 ms copy hold fails the two-second window' });
assertions.push({ combo: 'control', ok: !near(3000), msg: 'negative control: a 3000 ms copy hold fails the two-second window' });
assertions.push({ combo: 'control', ok: near(2000), msg: 'sanity: a 2000 ms copy hold passes the window' });
assertions.push({ combo: 'control', ok: !cardGone([en.cardTitle, en.resultAfter], en), msg: 'negative control: the old kept-card sequence fails the cleared-card check' });

const failures = assertions.filter((x) => !x.ok);
writeFileSync(`${OUT}/matrix.json`, JSON.stringify({ results, drawer, assertions, failures }, null, 2));
console.log(`assertions ${assertions.length - failures.length}/${assertions.length}, failures ${failures.length}`);
for (const r of results) console.log(`${r.name}: copy ${r.copyMs} ms`);
if (failures.length) {
  console.log(failures.map((f) => `${f.combo}: ${f.msg}`).join('\n'));
  process.exit(1);
}
