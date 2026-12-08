// Assert Voxt Ch.19 Step 2 closes Voxt-115 correctly: (1) the rule says only a
// newer waiting card takes the older card's place — no "a Try clears it" claim,
// because a Try leaves an existing waiting card in place; (2) a separate demo shows
// a real before/after on ONE waiting slot: before, an older waiting card sits in the
// only slot and a newer card is not yet in a slot; after, the newer card is in that
// same slot and the older card is dropped. It also checks the Step 2 deep drawer.
// usage: node scripts/voxt-ch19-step2-audit.mjs [baseUrl] [outDir]
// Needs a dev server on the base URL and Node 22+; finds Chrome itself.
import { mkdirSync, writeFileSync } from 'node:fs';
import { launch, sleep } from './lib/browser.mjs';

const BASE = (process.env.LS_BASE ?? process.argv[2] ?? 'http://localhost:4321/learning-sglang') + '/voxt/ch/answer-cards-and-sessions/';
const OUT = process.env.OUT ?? process.argv[3] ?? '.bot/out/voxt-ch19-step2';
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
  const slots = [...(svg?.querySelectorAll('rect') ?? [])]
    .filter((e) => (e.getAttribute('stroke-dasharray') || '').includes('6 5'));
  return { phase: Number(r?.dataset.animationPhase), step: Number(r?.dataset.animationStep),
    final: Number(r?.dataset.animationFinalPhase),
    texts: texts.map((o) => o.s), chain: texts.map((o) => o.s).join(' | '),
    over, overlaps, slotRects: slots.length };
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
  { name: 'en-desktop', lang: 'en', width: 1200, height: 900, mobile: false },
  { name: 'zh-desktop', lang: 'zh', width: 1200, height: 900, mobile: false },
  { name: 'zh-390', lang: 'zh', width: 390, height: 844, mobile: true },
];
const words = (lang) => lang === 'zh'
  ? { card1: '等待卡 1', olderInSlot: '占着唯一的等待位', card2: '卡 2',
      newerNotInSlot: '还没进等待位', newerInSlot: '占着等待位', olderDropped: '被丢掉',
      rule: '只留一张', replRule: '顶掉', q: '一段在 Mail', cardA: '卡片 A',
      removed: ['试一试', '等待位空了', '什么都不留'] }
  : { card1: 'WAITING CARD 1', olderInSlot: 'sits in the only waiting slot', card2: 'CARD 2',
      newerNotInSlot: 'not in a slot yet', newerInSlot: 'NOW IN THE SLOT', olderDropped: 'DROPPED',
      rule: 'ONLY ONE WAITS', replRule: 'takes the older', q: 'one in Mail', cardA: 'CARD A',
      removed: ['Try', 'slot empty', 'nothing parked'] };
// A replacement is only shown when the newer card is IN the slot AND the older is dropped.
const replaced = (texts, w) => texts.some((s) => s.includes(w.newerInSlot)) && texts.some((s) => s.includes(w.olderDropped));
const hasAny = (texts, list) => list.some((w) => texts.some((s) => s.includes(w)));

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
        await page.goto(BASE + '?step=2');
        await page.evaluate(`localStorage.setItem('lang', '${c.lang}')`);
        if (entry === 'direct') {
          await page.goto(BASE + '?step=2');
        } else {
          await page.goto(BASE + '?step=3');
          await sleep(600);
          await page.press('ArrowLeft');
        }
        const seen = new Map();
        const started = Date.now();
        let done = false;
        while (Date.now() - started < 17000 && !done) {
          const st = await page.evaluate(stateNow);
          if (st.step !== 1) { await sleep(60); continue; }
          const key = st.phase === st.final ? 'final' : st.phase;
          if (!seen.has(key)) {
            seen.set(key, st);
            if ([0, 4, 5, 6].includes(st.phase) || key === 'final') {
              const tag = key === 'final' ? 'final' : `p${st.phase}`;
              writeFileSync(`${OUT}/${name}-${tag}.png`, await page.screenshot());
            }
            if (key === 'final') done = true;
          }
          await sleep(60);
        }
        results.push({ name, entry, lang: c.lang, mobile: c.mobile, viewport: `${c.width}x${c.height}`,
          p0: seen.get(0), p4: seen.get(4), p5: seen.get(5), p6: seen.get(6), final: seen.get('final') });
      } finally {
        await page.close();
      }
    }
  }
  for (const lang of ['en', 'zh']) {
    for (const width of [360, 390, 430]) {
      const nm = `drawer-${lang}-${width}`;
      const page = await browser.tab({ width, height: width === 360 ? 780 : width === 390 ? 844 : 900, mobile: true });
      try {
        await page.goto(BASE + '?step=2');
        await page.evaluate(`localStorage.setItem('lang', '${lang}')`);
        await page.goto(BASE + '?step=2');
        await sleep(700);
        await page.evaluate(`document.querySelector('button.deep')?.click()`);
        await sleep(500);
        const opened = await page.evaluate(drawerState);
        writeFileSync(`${OUT}/${nm}-open.png`, await page.screenshot());
        await page.press('Escape');
        await sleep(400);
        const closed = await page.evaluate(drawerState);
        drawer.push({ name: nm, lang, width, opened, closed });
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
  for (const [k, ph] of [['phase 0', r.p0], ['phase 4', r.p4], ['phase 5', r.p5], ['phase 6', r.p6], ['final', r.final]]) a(!!ph, `reached ${k}`);
  if (r.p0) a(r.p0.chain.includes(w.cardA), 'phase 0 shows the story card A (the demo is a separate example)');
  if (r.p4) {
    a(r.p4.chain.includes(w.rule), `phase 4 shows the "only one waits" rule "${w.rule}"`);
    a(r.p4.chain.includes(w.replRule), `phase 4 says the newer card takes the older's place`);
    a(!hasAny(r.p4.texts, ['Try', '试一试']), 'phase 4 makes no Try claim (a Try leaves a waiting card in place)');
  }
  if (r.p5) {
    a(r.p5.chain.includes(w.card1), `phase 5 (before) shows the older waiting card "${w.card1}"`);
    a(r.p5.chain.includes(w.olderInSlot), `phase 5 puts the older card in the only slot "${w.olderInSlot}"`);
    a(r.p5.chain.includes(w.card2), `phase 5 shows the newer card "${w.card2}"`);
    a(r.p5.chain.includes(w.newerNotInSlot), `phase 5 keeps the newer card out of a slot yet "${w.newerNotInSlot}"`);
    a(!replaced(r.p5.texts, w), 'phase 5 (before) is not yet the after state');
  }
  if (r.p6) {
    a(r.p6.chain.includes(w.newerInSlot), `phase 6 (after) puts the newer card in the same slot "${w.newerInSlot}"`);
    a(r.p6.chain.includes(w.olderDropped), `phase 6 (after) drops the older card "${w.olderDropped}"`);
    a(!r.p6.chain.includes(w.olderInSlot), 'phase 6 no longer keeps the older card in the waiting slot');
    a(replaced(r.p6.texts, w), 'phase 6 (after) is the real replacement state');
    a(r.p5.slotRects >= 1 && r.p6.slotRects >= 1, `both demo phases draw the waiting slot (p5 ${r.p5.slotRects}, p6 ${r.p6.slotRects})`);
  }
  if (r.final) {
    a(r.final.chain.includes(w.q), `final keeps the question "${w.q}"`);
    a(r.final.phase === r.final.final, `captured at the final phase ${r.final.final} (got ${r.final.phase})`);
    a(!hasAny(r.final.texts, w.removed), `final has none of the wrong/removed claims ${JSON.stringify(w.removed)}`);
  }
  for (const [label, st] of [['phase 4', r.p4], ['phase 5', r.p5], ['phase 6', r.p6], ['final', r.final]]) {
    if (!st) continue;
    a(st.over.length === 0, `${label} has no text past the stage edge (got ${JSON.stringify(st.over)})`);
    a(st.overlaps === 0, `${label} has no text overlap (got ${st.overlaps})`);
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
// Controls: the replacement predicate must reject a before state and accept an after state.
const en = words('en');
assertions.push({ combo: 'control', ok: !replaced(['CARD 2 · NEWER', 'not in a slot yet', 'WAITING CARD 1 · OLDER', 'sits in the only waiting slot'], en), msg: 'negative control: the before state fails the replacement check' });
assertions.push({ combo: 'control', ok: replaced(['CARD 2 · NOW IN THE SLOT', 'CARD 1 · DROPPED'], en), msg: 'sanity: the after state passes the replacement check' });
assertions.push({ combo: 'control', ok: hasAny(['a Try in a Settings page clears it'], ['Try']), msg: 'guard: any leftover Try claim is detected (removed-content check finds it)' });

const failures = assertions.filter((x) => !x.ok);
writeFileSync(`${OUT}/matrix.json`, JSON.stringify({ results, drawer, assertions, failures }, null, 2));
console.log(`assertions ${assertions.length - failures.length}/${assertions.length}, failures ${failures.length}`);
if (failures.length) {
  console.log(failures.map((f) => `${f.combo}: ${f.msg}`).join('\n'));
  process.exit(1);
}
