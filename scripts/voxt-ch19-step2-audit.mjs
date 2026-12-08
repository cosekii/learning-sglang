// Assert Voxt Ch.19 Step 2 closes Voxt-115's two content holes: the final rule no
// longer only says "a newer one takes its place" but a demo phase shows a newer
// Card B actually replacing the older Card A, and "a Try" is explained as a sample
// run from a Settings page that clears the waiting slot. Also checks the Step 2 deep
// drawer: aria-expanded, focus entry/return and body/page overflow at 360/390/430 px.
// Six entry groups for the shape, plus six drawer groups.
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
  return { phase: Number(r?.dataset.animationPhase), step: Number(r?.dataset.animationStep),
    final: Number(r?.dataset.animationFinalPhase), lang: document.documentElement.dataset.lang,
    texts: texts.map((o) => o.s), chain: texts.map((o) => o.s).join(' | '), over, overlaps };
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
  ? { rule: '只留一张', tryWord: '试一试', tryExplain: '设置页', replTitle: '顶掉旧',
      cardB: '卡片 B', cardA: '卡片 A', dropped: '被丢掉', slotEmpty: '等待位空了', q: '一段在 Mail',
      old: '更新的顶掉它' }
  : { rule: 'ONLY ONE WAITS', tryWord: 'Try', tryExplain: 'Settings page', replTitle: 'A NEWER CARD REPLACES IT',
      cardB: 'CARD B', cardA: 'CARD A', dropped: 'dropped', slotEmpty: 'slot empty', q: 'one in Mail',
      old: 'a newer one takes its place' };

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
        while (Date.now() - started < 16000 && !done) {
          const st = await page.evaluate(stateNow);
          if (st.step !== 1) { await sleep(60); continue; }
          const key = st.phase === st.final ? 'final' : st.phase;
          if (!seen.has(key)) {
            seen.set(key, st);
            if ([0, 4, 5].includes(st.phase) || key === 'final') {
              const tag = key === 'final' ? 'final' : `p${st.phase}`;
              writeFileSync(`${OUT}/${name}-${tag}.png`, await page.screenshot());
            }
            if (key === 'final') done = true;
          }
          await sleep(60);
        }
        results.push({ name, entry, lang: c.lang, mobile: c.mobile, viewport: `${c.width}x${c.height}`,
          p0: seen.get(0), p4: seen.get(4), p5: seen.get(5), final: seen.get('final') });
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

const explainsTry = (texts, w) => texts.some((s) => s.includes(w.tryWord)) && texts.some((s) => s.includes(w.tryExplain));
const assertions = [];
for (const r of results) {
  const a = (ok, msg) => assertions.push({ combo: r.name, ok, msg });
  const w = words(r.lang);
  for (const [k, ph] of [['phase 0', r.p0], ['phase 4', r.p4], ['phase 5', r.p5], ['final', r.final]]) a(!!ph, `reached ${k}`);
  if (r.p4) {
    a(r.p4.chain.includes(w.rule), `phase 4 shows the "only one waits" rule "${w.rule}"`);
    a(explainsTry(r.p4.texts, w), `phase 4 explains what a Try is ("${w.tryWord}" with "${w.tryExplain}")`);
    a(!r.p4.chain.includes(w.old), `phase 4 dropped the unexplained line "${w.old}"`);
  }
  if (r.p5) {
    a(r.p5.chain.includes(w.replTitle), `phase 5 shows the replacement panel "${w.replTitle}"`);
    a(r.p5.texts.some((s) => s.includes(w.cardB)), `phase 5 shows the newer card "${w.cardB}"`);
    a(r.p5.texts.some((s) => s.includes(w.cardA)), `phase 5 shows the older card "${w.cardA}"`);
    a(r.p5.chain.includes(w.dropped), `phase 5 says the older card is dropped "${w.dropped}"`);
    if (!r.mobile) a(r.p5.chain.includes(w.slotEmpty), `phase 5 shows the Try left the slot empty "${w.slotEmpty}"`);
    a(explainsTry(r.p5.texts, w), `phase 5 keeps a Try explanation ("${w.tryWord}" with "${w.tryExplain}")`);
  }
  if (r.final) {
    a(r.final.chain.includes(w.q), `final keeps the question "${w.q}"`);
    a(r.final.phase === r.final.final, `captured at the final phase ${r.final.final} (got ${r.final.phase})`);
  }
  for (const [label, st] of [['phase 4', r.p4], ['phase 5', r.p5], ['final', r.final]]) {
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
// Controls: the Try explanation predicate must reject the old unexplained line.
const en = words('en');
assertions.push({ combo: 'control', ok: !explainsTry(['a Try in Settings clears it'], en), msg: 'negative control: "a Try in Settings clears it" alone fails the Try-explanation check' });
assertions.push({ combo: 'control', ok: explainsTry(['a Try — a sample run from a Settings page — clears it'], en), msg: 'sanity: "a sample run from a Settings page" passes the Try-explanation check' });

const failures = assertions.filter((x) => !x.ok);
writeFileSync(`${OUT}/matrix.json`, JSON.stringify({ results, drawer, assertions, failures }, null, 2));
console.log(`assertions ${assertions.length - failures.length}/${assertions.length}, failures ${failures.length}`);
if (failures.length) {
  console.log(failures.map((f) => `${f.combo}: ${f.msg}`).join('\n'));
  process.exit(1);
}
