// Voxt 05 animation matrix: 18 entries = 3 views x 2 entries x 3 steps.
// Samples every 40 ms through one lap. Checks moving-card clipping, card-card and
// card-text collisions, and the Step 6 key's paint order with elementFromPoint.
// usage: node .bot/out/voxt05-matrix.mjs <baseUrl>
import { launch, sleep } from '../../scripts/lib/browser.mjs';

const base = (process.argv[2] ?? 'http://localhost:4321/learning-sglang').replace(/\/$/, '');
const url = `${base}/voxt/ch/language-model-connection/`;

const PROBE = `(() => {
  const root = document.querySelector('.viz');
  const svg = root?.querySelector('svg');
  if (!svg) return null;
  const norm = (s) => s.replace(/\\s+/g, ' ').trim();
  const shown = (e) => { let o = 1; for (let n = e; n && n !== document.documentElement; n = n.parentElement) { const cs = getComputedStyle(n); if (cs.display === 'none' || cs.visibility === 'hidden') return false; o *= Number(cs.opacity); if (o < 0.05) return false; } return true; };
  const phase = Number(root.getAttribute('data-animation-phase'));
  const svgR = svg.getBoundingClientRect();
  const isInside = (el, box) => el !== box && box.contains(el);
  const moves = [...svg.querySelectorAll('[data-move]')].filter(shown).map((g) => ({ name: g.getAttribute('data-move'), r: g.getBoundingClientRect(), g }));
  const texts = [...svg.querySelectorAll('text')].filter((t) => !t.closest('foreignObject') && norm(t.textContent) && shown(t)).map((t) => ({ s: norm(t.textContent), r: t.getBoundingClientRect(), t }));
  const solid = [...svg.querySelectorAll('rect')].filter((r) => shown(r) && !r.closest('defs') && !r.closest('[data-move]') && !r.hasAttribute('data-container') && !(r.getAttribute('stroke-dasharray') || '').trim())
    .map((r) => ({ s: 'rect', r: r.getBoundingClientRect() }));
  const freeTexts = texts.filter((t) => !t.t.closest('[data-move]'));
  const area = (a, b) => Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left)) * Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));
  const clip = [];
  const moveHits = [];
  const textHits = [];
  const solidHits = [];
  for (const m of moves) {
    if (m.r.left < svgR.left - 0.5 || m.r.right > svgR.right + 0.5 || m.r.top < svgR.top - 0.5 || m.r.bottom > svgR.bottom + 0.5)
      clip.push({ move: m.name, left: Math.round(m.r.left - svgR.left), right: Math.round(m.r.right - svgR.right), top: Math.round(m.r.top - svgR.top), bottom: Math.round(m.r.bottom - svgR.bottom) });
    for (const o of moves) if (o !== m && o.name > m.name) { const a = area(m.r, o.r); if (a > 1) moveHits.push({ a: Math.round(a), pair: m.name + '×' + o.name }); }
    for (const t of freeTexts) { const a = area(m.r, t.r); if (a > 1) textHits.push({ a: Math.round(a), move: m.name, text: t.s.slice(0, 40) }); }
    for (const s of solid) { const a = area(m.r, s.r); if (a > 1) solidHits.push({ a: Math.round(a), move: m.name }); }
  }
  let paintFail = 0, paintSamples = 0;
  const key = moves.find((m) => m.name === 'key');
  if (key) {
    const text = [...key.g.querySelectorAll('text')][0];
    if (text && shown(text)) {
      const r = text.getBoundingClientRect();
      for (const fx of [0.25, 0.5, 0.75]) {
        const x = r.left + r.width * fx, y = r.top + r.height * 0.55;
        if (x < 0 || y < 0 || x >= innerWidth || y >= innerHeight) continue;
        paintSamples++;
        const top = document.elementFromPoint(x, y);
        const ok = top === text || text.contains(top) || (top && top.tagName === 'text' && top.textContent === text.textContent);
        if (!ok) paintFail++;
      }
    }
  }
  const overlaps = [];
  for (let i = 0; i < texts.length; i++) for (let j = i + 1; j < texts.length; j++) { const a = area(texts[i].r, texts[j].r); if (a > 1) overlaps.push(texts[i].s.slice(0, 30) + '×' + texts[j].s.slice(0, 30)); }
  const overall = [...texts.map((t) => t.r), ...solid.map((s) => s.r)];
  const clippedText = texts.filter((t) => t.r.left < svgR.left - 0.5 || t.r.right > svgR.right + 0.5).map((t) => t.s);
  return { phase, moves: moves.length, clip, moveHits, textHits, solidHits, paintFail, paintSamples, overlaps: overlaps.slice(0, 4), clippedText };
})()`;

const browser = await launch({ port: 9470 });
const views = [
  { name: 'en-desk', vp: {}, lang: 'en' },
  { name: 'zh-desk', vp: {}, lang: 'zh' },
  { name: 'zh-390', vp: { width: 390, height: 844, mobile: true }, lang: 'zh' },
];
const report = { generatedAt: new Date().toISOString(), base, entries: [] };
for (const view of views) {
  for (const step of [2, 5, 6]) {
    for (const entry of ['direct', 'prev']) {
      const page = await browser.tab(view.vp);
      const start = entry === 'prev' ? step - 1 : step;
      await page.goto(`${url}?step=${start}`);
      for (let i = 0; i < 100; i++) {
        const ok = await page.evaluate(`document.querySelector('.viz')?.getAttribute('data-animation-step') === '${start - 1}'`);
        if (ok) break;
        await sleep(100);
      }
      if (view.lang === 'zh') {
        await page.evaluate(`document.documentElement.dataset.lang='zh'; window.dispatchEvent(new CustomEvent('langchange',{detail:'zh'}))`);
        await sleep(250);
      }
      if (entry === 'prev') {
        await page.press('ArrowRight');
        for (let i = 0; i < 100; i++) {
          const ok = await page.evaluate(`document.querySelector('.viz')?.getAttribute('data-animation-step') === '${step - 1}'`);
          if (ok) break;
          await sleep(100);
        }
        await sleep(200);
      }
      const final = await page.evaluate(`Number(document.querySelector('.viz').getAttribute('data-animation-final-phase'))`);
      const dur = (final + 1) * 900 + 2300;
      const samples = [];
      const t0 = Date.now();
      while (Date.now() - t0 < dur + 800) {
        const m = await page.evaluate(PROBE);
        if (m) samples.push(m);
        await sleep(40);
      }
      const byPhase = new Map();
      for (const s of samples) {
        const b = byPhase.get(s.phase) ?? { n: 0, clip: [], moveHits: [], textHits: [], solidHits: [], paintFail: 0, paintSamples: 0, overlaps: [], clippedText: [] };
        b.n++;
        b.clip.push(...s.clip);
        b.moveHits.push(...s.moveHits);
        b.textHits.push(...s.textHits);
        b.solidHits.push(...s.solidHits);
        b.paintFail += s.paintFail;
        b.paintSamples += s.paintSamples;
        b.overlaps.push(...s.overlaps);
        b.clippedText.push(...s.clippedText);
        byPhase.set(s.phase, b);
      }
      const summary = [...byPhase.entries()].sort((a, b) => a[0] - b[0]).map(([phase, b]) => ({
        phase,
        samples: b.n,
        clipFailures: b.clip.length,
        maxClipPx: b.clip.length ? Math.max(...b.clip.map((c) => Math.max(0, -c.left, c.right, -c.top, c.bottom))) : 0,
        cardCardHits: b.moveHits.length,
        maxCardCardArea: b.moveHits.length ? Math.max(...b.moveHits.map((h) => h.a)) : 0,
        cardTextHits: b.textHits.length,
        maxCardTextArea: b.textHits.length ? Math.max(...b.textHits.map((h) => h.a)) : 0,
        cardSolidHits: b.solidHits.length,
        paintFail: b.paintFail,
        paintSamples: b.paintSamples,
        textOverlapSamples: b.overlaps.length,
        textClipSamples: b.clippedText.length,
      }));
      const phasesSeen = summary.map((s) => s.phase);
      const allPhases = [...Array(final + 1).keys()];
      const entryResult = {
        view: view.name, step, entry, phases: phasesSeen,
        missingPhases: allPhases.filter((p) => !phasesSeen.includes(p)),
        phases: summary,
      };
      report.entries.push(entryResult);
      console.log(`${view.name} step ${step} ${entry}: phases ${phasesSeen.join(',')} missing ${entryResult.missingPhases.join(',') || '-'} ` +
        `clipFail=${summary.reduce((n, s) => n + s.clipFailures, 0)} ` +
        `cardCard=${summary.reduce((n, s) => n + s.cardCardHits, 0)} ` +
        `cardText=${summary.reduce((n, s) => n + s.cardTextHits, 0)} ` +
        `cardSolid=${summary.reduce((n, s) => n + s.cardSolidHits, 0)} ` +
        `paintFail=${summary.reduce((n, s) => n + s.paintFail, 0)} ` +
        `textOverlap=${summary.reduce((n, s) => n + s.textOverlapSamples, 0)} ` +
        `textClip=${summary.reduce((n, s) => n + s.textClipSamples, 0)}`);
      if (summary.some((s) => s.clipFailures || s.cardCardHits || s.cardTextHits || s.cardSolidHits || s.paintFail || s.textOverlapSamples || s.textClipSamples))
        console.log('  detail', JSON.stringify(summary));
      await page.close();
    }
  }
}
await browser.close();
try {
  const { writeFileSync } = await import('node:fs');
  writeFileSync('.bot/out/voxt05-matrix.json', JSON.stringify(report, null, 2));
  console.log('wrote .bot/out/voxt05-matrix.json');
} catch (e) { console.error('write failed', e.message); }
