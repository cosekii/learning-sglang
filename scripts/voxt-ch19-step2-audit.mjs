// Assert Voxt Ch.19 Step 2 closes Voxt-115 correctly:
//  - the covering session is a Translate/Rewrite that is not a follow-up (an ordinary
//    dictation leaves the card alone: session_control.go:121-125), not a dictation;
//  - the rule says only a newer waiting card takes the older card's place, with no
//    "Try clears the waiting slot" claim (a Try leaves an existing waiter in place);
//  - a separate demo shows a real before/after on ONE waiting slot, proved by geometry:
//    the same slot bounds at phase 5 and 6, Card 2 outside the slot before and inside
//    it after;
//  - the final state keeps the causal chain (Card A waits → covering Translate leaves
//    no card → Card A returns) and still shows the replacement after-state.
// Also checks the Step 2 deep drawer at 360/390/430 px.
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
  const box = (e) => { if (!e) return null; const b = e.getBBox(); return { x: b.x, y: b.y, w: b.width, h: b.height }; };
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
  const vis = (el) => { let n = el; while (n) { const st = getComputedStyle(n); if (st.display === 'none' || st.visibility === 'hidden' || Number(st.opacity) === 0) return false; n = n.parentElement; } return true; };
  let minFont = Infinity; const svgOver = [];
  if (svg) {
    const srect = svg.getBoundingClientRect();
    for (const el of svg.querySelectorAll('text')) {
      if (!vis(el) || !el.textContent.trim()) continue;
      const ctm = el.getScreenCTM(); if (!ctm) continue;
      const size = parseFloat(getComputedStyle(el).fontSize) * Math.hypot(ctm.b, ctm.d);
      if (size < minFont) minFont = size;
      const rr = el.getBoundingClientRect();
      if (rr.left < srect.left - 1 || rr.right > srect.right + 1) svgOver.push(el.textContent.trim().slice(0, 40));
    }
  }
  return { phase: Number(r?.dataset.animationPhase), step: Number(r?.dataset.animationStep),
    final: Number(r?.dataset.animationFinalPhase),
    texts: texts.map((o) => o.s), chain: texts.map((o) => o.s).join(' | '),
    over, overlaps,
    slot: box(svg?.querySelector('[data-slot="waiting"]')),
    card2: box(svg?.querySelector('[data-card2="1"]')),
    aria: (svg?.getAttribute('aria-label') || '').trim(),
    caption: (document.querySelector('.caption')?.textContent || '').trim(),
    minFont: minFont === Infinity ? null : Math.round(minFont * 100) / 100, svgOver };
})()`;

const drawerState = `(() => {
  const d = document.querySelector('#deep-panel'); const btn = document.querySelector('button.deep');
  const body = document.querySelector('.deep-body');
  const cap = document.querySelector('.caption'); const span = cap?.querySelector('span');
  const captionClipped = !!(cap && span && span.getBoundingClientRect().height > cap.getBoundingClientRect().height + 1);
  const svg = document.querySelector('.viz svg');
  const vis = (el) => { let n = el; while (n) { const st = getComputedStyle(n); if (st.display === 'none' || st.visibility === 'hidden' || Number(st.opacity) === 0) return false; n = n.parentElement; } return true; };
  let minFont = Infinity; const svgOver = [];
  if (svg) {
    const srect = svg.getBoundingClientRect();
    for (const el of svg.querySelectorAll('text')) {
      if (!vis(el) || !el.textContent.trim()) continue;
      const ctm = el.getScreenCTM(); if (!ctm) continue;
      const size = parseFloat(getComputedStyle(el).fontSize) * Math.hypot(ctm.b, ctm.d);
      if (size < minFont) minFont = size;
      const rr = el.getBoundingClientRect();
      if (rr.left < srect.left - 1 || rr.right > srect.right + 1) svgOver.push(el.textContent.trim().slice(0, 40));
    }
  }
  return { open: !!d?.open, expanded: btn?.getAttribute('aria-expanded'),
    activeInDialog: !!(d && d.open && d.contains(document.activeElement)),
    focusOnLauncher: document.activeElement === btn,
    pageOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    bodyOverflow: body ? body.scrollWidth - body.clientWidth : -1,
    captionClipped, svgOver, minFont: minFont === Infinity ? null : Math.round(minFont * 100) / 100,
    step: Number(document.querySelector('figure.viz')?.dataset.animationStep),
    phase: Number(document.querySelector('figure.viz')?.dataset.animationPhase),
    final: Number(document.querySelector('figure.viz')?.dataset.animationFinalPhase),
    counter: (document.querySelector('.counter')?.textContent || '').replace(/\s+/g, ' ').trim() };
})()`;

const phaseProbe = `(() => {
  const r = document.querySelector('figure.viz');
  return { step: Number(r?.dataset.animationStep), phase: Number(r?.dataset.animationPhase),
    final: Number(r?.dataset.animationFinalPhase),
    counter: (document.querySelector('.counter')?.textContent || '').replace(/\\s+/g, ' ').trim() };
})()`;
// Wait until step 02/06 is at its final phase before extracting drawer content (EVAL.md:100).
async function waitFinal(page) {
  const t0 = Date.now();
  while (Date.now() - t0 < 22000) {
    const st = await page.evaluate(phaseProbe);
    if (st.step === 1 && st.phase === st.final && /02\s*\/\s*06/.test(st.counter)) return st;
    await sleep(120);
  }
  return null;
}

const combos = [
  { name: 'en-desktop', lang: 'en', width: 1440, height: 900, mobile: false },
  { name: 'zh-desktop', lang: 'zh', width: 1440, height: 900, mobile: false },
  { name: 'zh-390', lang: 'zh', width: 390, height: 844, mobile: true },
];
const words = (lang) => lang === 'zh'
  ? { cardA: '卡片 A', covering: '翻译', forbCover: ['听写'],
      cardAWaiting: '卡片 A · 等待中', cardADropped: '卡片 A · 被丢掉',
      olderInSlot: '同一张卡占着唯一的等待位', newerNotInSlot: '还没进等待位',
      newerInSlot: '卡片 B · 现在占着等待位',
      rule: '只留一张', oneHere: '这个会话只留一张等待卡', ariaOneHere: '这个会话只留一张等待卡', captionHere: '这个会话', notFollow: '不是追问',
      ariaCover: '翻译', ariaForb: ['试一试', '听写'],
      replRule: '顶掉', q: '一段在 Mail',
      recap: ['卡片 A 进等待位', '没留下卡', '卡片 A 回来', '顶掉卡片 A'],
      removed: ['试一试', '等待位空了', '什么都不留', '等待卡 1', '卡 2'] }
  : { cardA: 'CARD A', covering: 'TRANSLATE', forbCover: ['dictation'],
      cardAWaiting: 'CARD A · WAITING', cardADropped: 'CARD A · DROPPED',
      olderInSlot: 'the same card sits in the only waiting slot', newerNotInSlot: 'not in a slot yet',
      newerInSlot: 'CARD B · NOW IN THE SLOT',
      rule: 'ONLY ONE WAITS', oneHere: 'ONLY ONE WAITS IN THIS SESSION', ariaOneHere: 'waits in this session', captionHere: 'in this session', notFollow: 'NOT A FOLLOW-UP',
      ariaCover: 'Translate', ariaForb: ['Try', 'dictation', 'settings Try'],
      replRule: 'takes the older', q: 'one in Mail',
      recap: ['Card A waits', 'leaves no card', 'Card A returns', 'replaces Card A'],
      removed: ['Try', 'slot empty', 'nothing parked', 'WAITING CARD 1', 'CARD 2 ·'] };

// The replaced (older) card must be Card A itself, not a generic Card 1.
const replaced = (texts, w) => texts.some((s) => s.includes(w.cardADropped)) && texts.some((s) => s.includes(w.newerInSlot));
const hasAny = (texts, list) => list.some((w) => texts.some((s) => s.includes(w)));
const sameRect = (a, b, tol = 1) => !!a && !!b && Math.abs(a.x - b.x) <= tol && Math.abs(a.y - b.y) <= tol && Math.abs(a.w - b.w) <= tol && Math.abs(a.h - b.h) <= tol;
const insideRect = (inner, outer, tol = 1) => !!inner && !!outer && inner.x >= outer.x - tol && inner.y >= outer.y - tol && inner.x + inner.w <= outer.x + outer.w + tol && inner.y + inner.h <= outer.y + outer.h + tol;
// The demo is proved only when the labels say it AND Card 2's rectangle is inside the slot.
const demonstrates = (texts, card2, slot, w) => replaced(texts, w) && insideRect(card2, slot);
const recapOrdered = (chain, w) => {
  const idx = w.recap.map((p) => chain.indexOf(p));
  return idx.every((i) => i >= 0) && idx[0] < idx[1] && idx[1] < idx[2];
};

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
            if ([0, 2, 4, 5, 6].includes(st.phase) || key === 'final') {
              const tag = key === 'final' ? 'final' : `p${st.phase}`;
              writeFileSync(`${OUT}/${name}-${tag}.png`, await page.screenshot());
            }
            if (key === 'final') done = true;
          }
          await sleep(60);
        }
        results.push({ name, entry, lang: c.lang, mobile: c.mobile, viewport: `${c.width}x${c.height}`,
          aria: seen.get(0)?.aria ?? '', caption: seen.get(0)?.caption ?? '',
          p0: seen.get(0), p2: seen.get(2), p4: seen.get(4), p5: seen.get(5), p6: seen.get(6), final: seen.get('final') });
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
        await waitFinal(page);
        await page.evaluate(`document.querySelector('button.deep')?.click()`);
        await sleep(300);
        await waitFinal(page);
        const opened = await page.evaluate(drawerState);
        writeFileSync(`${OUT}/${nm}-open.png`, await page.screenshot());
        await page.press('Escape');
        await sleep(400);
        const closed = await page.evaluate(drawerState);
        drawer.push({ name: nm, lang, width, desktop: false, opened, closed });
      } finally {
        await page.close();
      }
    }
  }
  // Desktop open-drawer: caption and SVG checks (EVAL.md:101), at 1440x900.
  for (const lang of ['en', 'zh']) {
    const nm = `drawer-${lang}-desktop`;
    const page = await browser.tab({ width: 1440, height: 900, mobile: false });
    try {
      await page.goto(BASE + '?step=2');
      await page.evaluate(`localStorage.setItem('lang', '${lang}')`);
      await page.goto(BASE + '?step=2');
      await waitFinal(page);
      await page.evaluate(`document.querySelector('button.deep')?.click()`);
      await sleep(300);
      await waitFinal(page);
      const opened = await page.evaluate(drawerState);
      writeFileSync(`${OUT}/${nm}-open.png`, await page.screenshot());
      await page.press('Escape');
      await sleep(400);
      const closed = await page.evaluate(drawerState);
      drawer.push({ name: nm, lang, width: 1440, desktop: true, opened, closed });
    } finally {
      await page.close();
    }
  }
} finally {
  browser?.close();
}

const assertions = [];
for (const r of results) {
  const a = (ok, msg) => assertions.push({ combo: r.name, ok, msg });
  const w = words(r.lang);
  const stages = [['phase 0', r.p0], ['phase 2', r.p2], ['phase 4', r.p4], ['phase 5', r.p5], ['phase 6', r.p6], ['final', r.final]];
  for (const [k, ph] of stages) a(!!ph, `reached ${k}`);
  a(!!r.aria, 'aria-label is present and non-empty');
  a(r.aria.includes(w.ariaCover), `aria-label names the covering ${w.ariaCover}`);
  a(r.aria.includes(w.ariaOneHere), 'aria-label scopes "one waits here"');
  a(!hasAny([r.aria], w.ariaForb), `aria-label does not narrate an undrawn Try or dictation ${JSON.stringify(w.ariaForb)}`);
  a(r.caption.includes(w.captionHere), `caption scopes the rule "${w.captionHere}"`);
  if (r.p0) a(r.p0.chain.includes(w.cardA), 'phase 0 shows the story card A (the demo is a separate example)');
  if (r.p2) {
    a(r.p2.chain.includes(w.covering), `phase 2 uses a covering ${w.covering}, not a dictation`);
    a(r.p2.chain.includes(w.notFollow), `phase 2 keeps the "${w.notFollow}" scope on both desktop and phone`);
    a(!hasAny(r.p2.texts, w.forbCover), `phase 2 has no ordinary dictation covering the card (got one)`);
  }
  if (r.p4) {
    a(r.p4.chain.includes(w.rule), `phase 4 shows the "only one waits" rule "${w.rule}"`);
    a(r.p4.chain.includes(w.oneHere), `phase 4 scopes the rule "${w.oneHere}"`);
    a(r.p4.chain.includes(w.replRule), 'phase 4 says the newer card takes the older one\'s place');
    a(!hasAny(r.p4.texts, ['Try', '试一试']), 'phase 4 makes no Try claim (a Try leaves a waiting card in place)');
  }
  if (r.p5) {
    a(r.p5.chain.includes(w.cardAWaiting), `phase 5 (before) shows Card A itself waiting "${w.cardAWaiting}"`);
    a(r.p5.chain.includes(w.olderInSlot), `phase 5 puts Card A in the only slot "${w.olderInSlot}"`);
    a(r.p5.chain.includes(w.newerNotInSlot), `phase 5 keeps the newer card out of a slot yet "${w.newerNotInSlot}"`);
    a(!!r.p5.slot && !!r.p5.card2, 'phase 5 draws the slot and the newer card');
    a(!insideRect(r.p5.card2, r.p5.slot), 'phase 5 keeps the newer card outside the waiting slot');
    a(!replaced(r.p5.texts, w), 'phase 5 (before) is not the after state by labels');
  }
  if (r.p6) {
    a(!!r.p6.slot && !!r.p6.card2, 'phase 6 draws the slot and the newer card');
    a(sameRect(r.p5?.slot, r.p6.slot), 'phases 5 and 6 use the same waiting-slot bounds');
    a(insideRect(r.p6.card2, r.p6.slot), 'phase 6 moves the newer card into the same waiting slot');
    a(replaced(r.p6.texts, w) && demonstrates(r.p6.texts, r.p6.card2, r.p6.slot, w), 'phase 6 replaces Card A itself with the newer card (labels and geometry)');
    a(r.p6.chain.includes(w.cardADropped), `phase 6 drops Card A itself "${w.cardADropped}"`);
    a(!r.p6.chain.includes(w.olderInSlot), 'phase 6 no longer keeps Card A in the waiting slot');
  }
  if (r.final) {
    a(r.final.phase === r.final.final, `captured at the final phase ${r.final.final} (got ${r.final.phase})`);
    a(replaced(r.final.texts, w) && demonstrates(r.final.texts, r.final.card2, r.final.slot, w), 'final keeps Card A being replaced (labels and geometry)');
    a(recapOrdered(r.final.chain, w), `final keeps the ordered recap "${w.recap.join(' → ')}"`);
    a(r.final.chain.includes(w.q), `final keeps the question "${w.q}"`);
    a(!hasAny(r.final.texts, w.removed), `final has none of the wrong/removed claims ${JSON.stringify(w.removed)}`);
    a(!hasAny(r.final.texts, w.forbCover), 'final shows no ordinary dictation covering the card');
  }
  for (const [label, st] of stages) {
    if (!st) continue;
    a(st.over.length === 0, `${label} has no text past the stage edge (got ${JSON.stringify(st.over)})`);
    a(st.overlaps === 0, `${label} has no text overlap (got ${st.overlaps})`);
    a(st.minFont !== null && st.minFont >= 10, `${label} keeps visible SVG text ≥10 CSS px (got ${st.minFont})`);
    a(st.svgOver.length === 0, `${label} keeps SVG text inside its frame (got ${JSON.stringify(st.svgOver)})`);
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
  a(d.opened.step === 1, `drawer captured at step 2 (got step ${d.opened.step})`);
  a(d.opened.phase === d.opened.final, `drawer captured at the final phase (phase ${d.opened.phase}, final ${d.opened.final})`);
  a(/02\s*\/\s*06/.test(d.opened.counter), `drawer captured at counter 02 / 06 (got "${d.opened.counter}")`);
  if (d.desktop) {
    a(d.opened.captionClipped === false, 'desktop open drawer does not clip the caption');
    a(d.opened.svgOver.length === 0, `desktop open drawer keeps SVG text inside its frame (got ${JSON.stringify(d.opened.svgOver)})`);
    a(d.opened.minFont !== null && d.opened.minFont >= 10, `desktop open drawer keeps SVG text ≥10 CSS px (got ${d.opened.minFont})`);
  }
}
// ARIA parity: same step, same language, direct vs previous entry must read the same label.
const byBase = new Map();
for (const r of results) {
  const base = r.name.replace(/-(direct|prev)$/, '');
  if (!byBase.has(base)) byBase.set(base, []);
  byBase.get(base).push(r);
}
for (const [base, rs] of byBase) {
  if (rs.length === 2) assertions.push({ combo: base, ok: rs[0].aria === rs[1].aria && !!rs[0].aria, msg: `direct and previous entry share the same aria-label (got "${rs[0].aria}" vs "${rs[1].aria}")` });
}

// Controls.
const en = words('en');
const slot = { x: 20, y: 66, w: 320, h: 150 };
const after = ['CARD B · NOW IN THE SLOT', 'CARD A · DROPPED'];
const before = ['CARD A · WAITING', 'the same card sits in the only waiting slot', 'CARD B · NEWER', 'not in a slot yet'];
assertions.push({ combo: 'control', ok: !replaced(['CARD 1 · DROPPED', 'CARD 2 · NOW IN THE SLOT'], en), msg: 'negative control: the old separate Card 1/Card 2 substitution fails the Card-A replacement check' });
assertions.push({ combo: 'control', ok: replaced(after, en), msg: 'sanity: replacing Card A passes the replacement check' });
assertions.push({ combo: 'control', ok: !demonstrates(after, { x: 390, y: 108, w: 130, h: 78 }, slot, en), msg: 'negative control: "NOW IN THE SLOT" with the newer card outside the slot fails the geometry check' });
assertions.push({ combo: 'control', ok: demonstrates(after, { x: 36, y: 80, w: 288, h: 120 }, slot, en), msg: 'sanity: the newer card inside the slot passes' });
assertions.push({ combo: 'control', ok: !replaced(before, en), msg: 'negative control: the before labels fail the replacement check' });
assertions.push({ combo: 'control', ok: hasAny(['a Try in a Settings page clears it'], ['Try']), msg: 'guard: any leftover Try claim is detected' });
assertions.push({ combo: 'control', ok: !recapOrdered('Card A returns | Card A waits | leaves no card | replaces Card A', en), msg: 'negative control: an out-of-order recap fails the ordered check' });

const failures = assertions.filter((x) => !x.ok);
writeFileSync(`${OUT}/matrix.json`, JSON.stringify({ results, drawer, assertions, failures }, null, 2));
console.log(`assertions ${assertions.length - failures.length}/${assertions.length}, failures ${failures.length}`);
if (failures.length) {
  console.log(failures.map((f) => `${f.combo}: ${f.msg}`).join('\n'));
  process.exit(1);
}
