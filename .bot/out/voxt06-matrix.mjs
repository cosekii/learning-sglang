// Voxt 06 same-object matrix: 3 views x 2 entries x Steps 2/4/5/7/8.
// Records one settled snapshot per phase (700 ms after the phase starts), then
// checks text collisions, clipping, and the per-step mechanism on the same object.
// usage: node .bot/out/voxt06-matrix.mjs <baseUrl>
import { launch, sleep } from '../../scripts/lib/browser.mjs';

const base = (process.argv[2] ?? 'http://localhost:4321/learning-sglang').replace(/\/$/, '');
const url = `${base}/voxt/ch/compose-and-cleanup/`;

const SNAP = `(() => {
  const root = document.querySelector('.viz');
  const svg = root?.querySelector('svg');
  if (!svg) return null;
  const norm = (s) => s.replace(/\\s+/g, ' ').trim();
  const shown = (e) => { let o = 1; for (let n = e; n && n !== document.documentElement; n = n.parentElement) { const cs = getComputedStyle(n); if (cs.display === 'none' || cs.visibility === 'hidden') return false; o *= Number(cs.opacity); if (o < 0.05) return false; } return true; };
  const phase = Number(root.getAttribute('data-animation-phase'));
  const svgR = svg.getBoundingClientRect();
  const rel = (r) => ({ x: Math.round(r.left - svgR.left), y: Math.round(r.top - svgR.top), w: Math.round(r.width), h: Math.round(r.height) });
  const texts = [...svg.querySelectorAll('text')].filter((t) => !t.closest('foreignObject') && norm(t.textContent) && shown(t))
    .map((t) => ({ s: norm(t.textContent), r: t.getBoundingClientRect() }));
  const area = (a, b) => Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left)) * Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));
  const overlaps = [];
  for (let i = 0; i < texts.length; i++) for (let j = i + 1; j < texts.length; j++) { const a = area(texts[i].r, texts[j].r); if (a > 1) overlaps.push(texts[i].s.slice(0, 30) + '×' + texts[j].s.slice(0, 30)); }
  const clipped = texts.filter((t) => t.r.left < svgR.left - 0.5 || t.r.right > svgR.right + 0.5 || t.r.top < svgR.top - 0.5 || t.r.bottom > svgR.bottom + 0.5).map((t) => t.s);
  const move = [...svg.querySelectorAll('[data-move]')].filter(shown).map((g) => ({ name: g.getAttribute('data-move'), r: rel(g.getBoundingClientRect()) }));
  return { phase, texts: texts.map((t) => ({ s: t.s, r: rel(t.r) })), overlaps: overlaps.slice(0, 6), clipped, move };
})()`;

const STEPS = [2, 4, 5, 7, 8];
const browser = await launch({ port: 9480 });
const views = [
  { name: 'en-desk', vp: {}, lang: 'en' },
  { name: 'zh-desk', vp: {}, lang: 'zh' },
  { name: 'zh-390', vp: { width: 390, height: 844, mobile: true }, lang: 'zh' },
];
const report = { generatedAt: new Date().toISOString(), base, entries: [] };
let failures = 0;
const has = (snap, s) => snap.texts.some((t) => t.s === s);
const one = (snap, s) => snap.texts.filter((t) => t.s === s).length === 1;

for (const view of views) {
  for (const step of STEPS) {
    for (const entry of ['direct', 'prev']) {
      const page = await browser.tab(view.vp);
      const start = entry === 'prev' ? step - 1 : step;
      await page.goto(`${url}?step=${start}`);
      for (let i = 0; i < 120; i++) {
        const ok = await page.evaluate(`document.querySelector('.viz')?.getAttribute('data-animation-step') === '${start - 1}'`);
        if (ok) break;
        await sleep(100);
      }
      if (view.lang === 'zh') {
        await page.evaluate(`document.documentElement.dataset.lang='zh'; window.dispatchEvent(new CustomEvent('langchange',{detail:'zh'}))`);
        await sleep(250);
      }
      if (entry === 'prev') {
        const want = String(step - 1);
        for (let tries = 0; tries < 4; tries++) {
          const cur = Number(await page.evaluate(`document.querySelector('.viz')?.getAttribute('data-animation-step')`));
          if (String(cur) === want) break;
          await page.press(cur > Number(want) ? 'ArrowLeft' : 'ArrowRight');
          await sleep(350);
        }
        await sleep(200);
      }
      const final = await page.evaluate(`Number(document.querySelector('.viz').getAttribute('data-animation-final-phase'))`);
      const dur = (final + 1) * 900 + 2600;
      const snaps = new Map();
      const t0 = Date.now();
      let last = -1;
      while (Date.now() - t0 < dur) {
        const p = await page.evaluate(`Number(document.querySelector('.viz')?.getAttribute('data-animation-phase'))`);
        if (p !== last) {
          last = p;
          await sleep(650);
          const snap = await page.evaluate(SNAP);
          if (snap) snaps.set(snap.phase, snap);
        }
        await sleep(60);
      }
      const phases = [...snaps.keys()].sort((a, b) => a - b);
      const miss = [...Array(final + 1).keys()].filter((p) => !snaps.has(p));
      let overlap = 0, clipped = 0;
      for (const s of snaps.values()) { overlap += s.overlaps.length; clipped += s.clipped.length; }
      const at = (p) => snaps.get(p);
      const checks = {};
      if (step === 2) {
        checks.meeting = has(at(4) ?? {}, '“Meeting at noon.”') && one(at(4) ?? {}, '“Meeting at noon.”');
        checks.greeting = has(at(3) ?? {}, '“Good morning.”');
        checks.stable = at(4) ? at(4).texts.some((t) => t.s === 'role · task · output rules' || t.s === '角色 · 任务 · 输出约定') : false;
      } else if (step === 4) {
        checks.raw = has(at(1) ?? {}, '<output>Hi.</output>');
        checks.kept = has(at(2) ?? {}, 'Hi.') && !has(at(2) ?? {}, '<output>Hi.</output>');
        checks.tagsKept = has(at(4) ?? {}, '“<output>”');
      } else if (step === 5) {
        checks.grow = has(at(5) ?? {}, 'Good') && has(at(6) ?? {}, 'Good morning,') && has(at(7) ?? {}, 'Good morning, all.');
      } else if (step === 7) {
        checks.echo1 = has(at(1) ?? {}, '“Good morning.”');
        checks.waiting = has(at(2) ?? {}, '…');
        checks.echo2 = has(at(3) ?? {}, '“Good morning.”');
      } else if (step === 8) {
        const a = (at(1)?.move.find((m) => m.name === 'trunc')?.r) ?? null;
        const b = (at(4)?.move.find((m) => m.name === 'trunc')?.r) ?? null;
        checks.moved = a && b ? Math.abs(a.x - b.x) + Math.abs(a.y - b.y) > 120 : false;
        checks.move = { from: a, to: b };
      }
      const ok = miss.length === 0 && overlap === 0 && clipped === 0 && Object.entries(checks).filter(([k]) => k !== 'move').every(([, v]) => v === true);
      if (!ok) failures++;
      report.entries.push({ view: view.name, step, entry, phases, miss, overlap, clipped, ok, checks });
      console.log(`${view.name} step ${step} ${entry}: phases ${phases.join(',')} miss ${miss.join(',') || '-'} overlap=${overlap} clip=${clipped} ` +
        Object.entries(checks).filter(([k]) => k !== 'move').map(([k, v]) => `${k}=${v}`).join(' ') + (ok ? ' OK' : ' FAIL'));
      if (step === 8 && !checks.moved) console.log('  move', JSON.stringify(checks.move));
      await page.close();
    }
  }
}
await browser.close();
const { writeFileSync } = await import('node:fs');
writeFileSync('.bot/out/voxt06-matrix.json', JSON.stringify({ ...report, failures }, null, 2));
console.log(`wrote .bot/out/voxt06-matrix.json · failures=${failures}`);
process.exit(failures ? 1 : 0);
