// Voxt-126: floating-pill Step 7 shows the limit checks as a priority list.
// EVAL §6: English desktop, Chinese desktop, Chinese 390 × direct + previous entry;
// two timestamped mechanism states per combination; every visible SVG <text>
// (including the loops badge) measured ≥10 CSS px; final-phase counter 07 / 07 and
// the deep-drawer state captured; and a real mutated-DOM negative control that must
// make the full checks fail when the 12:40 near-upload phase is removed.
import { mkdirSync, writeFileSync } from 'node:fs';
import { launch, sleep } from '../../scripts/lib/browser.mjs';

const base = 'http://localhost:4321/learning-sglang';
const chapter = `${base}/voxt/ch/floating-pill/`;
const out = '.bot/out/voxt126-limit-priority-audit';
mkdirSync(out, { recursive: true });

const probe = `(() => {
  const viz = document.querySelector('.viz');
  const svg = viz?.querySelector('svg');
  const texts = [...svg.querySelectorAll('text')].filter((t) => {
    if (!t.textContent.trim()) return false;
    for (let n = t; n && n !== svg; n = n.parentElement) {
      const s = getComputedStyle(n);
      if (s.display === 'none' || s.visibility === 'hidden' || parseFloat(s.opacity) < 0.05) return false;
    }
    return true;
  });
  const str = texts.map((t) => t.textContent.trim());
  const sizes = texts.map((t) => { const m = t.getScreenCTM(); return m ? parseFloat(getComputedStyle(t).fontSize) * Math.hypot(m.b, m.d) : 0; });
  const mi = str.findIndex((x) => x === 'matched · shown' || x === '命中 · 显示');
  return {
    step: viz?.getAttribute('data-animation-step'),
    phase: viz?.getAttribute('data-animation-phase'),
    finalPhase: viz?.getAttribute('data-animation-final-phase'),
    counter: (document.querySelector('.counter')?.textContent || '').replace(/\\s+/g, ' ').trim(),
    texts: str,
    note: str.find((x) => /stops in|in pieces|停$|分段/.test(x)) || null,
    params: str.find((x) => /length |时长/.test(x) && /now |现在 /.test(x)) || null,
    matchedLabel: mi > 0 ? str[mi - 1] : null,
    minFont: sizes.length ? Math.round(Math.min(...sizes) * 1000) / 1000 : null,
  };
})()`;

const views = [
  { name: 'en-desktop', lang: 'en', width: 1440, height: 900 },
  { name: 'zh-desktop', lang: 'zh', width: 1440, height: 900 },
  { name: 'zh-390', lang: 'zh', width: 390, height: 844, mobile: true },
];

const seenAll = (states) => ({
  A: states.some((s) => /9:1[89]|9:20/.test(s.params || '')),
  B: states.some((s) => (s.params || '').includes('12:40')),
  C: states.some((s) => (s.params || '').includes('13:05')),
  D: states.some((s) => (s.params || '').includes('12:30')),
});

// Full assertions over sampled states. Run unchanged on the real page (must pass)
// and on the mutated page (must fail).
function checkStates(name, states) {
  const f = [];
  if (states.some((s) => s.step !== '6')) f.push(`${name}: wrong step`);
  const fonts = states.map((s) => s.minFont).filter((v) => typeof v === 'number');
  if (fonts.length && Math.min(...fonts) < 10) f.push(`${name}: min visible font ${Math.min(...fonts)}`);
  const seen = seenAll(states);
  for (const k of ['A', 'B', 'C', 'D']) if (!seen[k]) f.push(`${name}: phase ${k} not observed in the loop`);
  for (const s of states) {
    if ((s.params || '').includes('12:40')) {
      if (!/^3\b/.test(s.matchedLabel || '')) f.push(`${name}@${s.at}ms: near phase matched "${s.matchedLabel}"`);
      if (!/near|快到/.test(s.note || '')) f.push(`${name}@${s.at}ms: near phase note "${s.note}"`);
    }
    if ((s.params || '').includes('13:05')) {
      if (!/^2\b/.test(s.matchedLabel || '')) f.push(`${name}@${s.at}ms: over phase matched "${s.matchedLabel}"`);
      if (!/over|超出/.test(s.note || '')) f.push(`${name}@${s.at}ms: over note "${s.note}"`);
    }
    if ((s.params || '').includes('12:30')) {
      if (!/^1\b/.test(s.matchedLabel || '')) f.push(`${name}@${s.at}ms: both phase matched "${s.matchedLabel}"`);
      if (!/0:30/.test(s.note || '')) f.push(`${name}@${s.at}ms: both note "${s.note}"`);
    }
  }
  return { failures: f, minFont: fonts.length ? Math.min(...fonts) : null, seen };
}

const sample = async (page) => {
  const states = [];
  const t0 = Date.now();
  for (let i = 0; i < 50; i++) {
    const s = await page.evaluate(probe);
    s.at = Date.now() - t0;
    states.push(s);
    await sleep(200);
  }
  return states;
};

const browser = await launch({ width: 1440, height: 900 });
const keepAlive = setInterval(() => {}, 1000);
const failures = [], rows = [];
try {
  for (const view of views) {
    for (const entry of ['direct', 'previous']) {
      const name = `${view.name}-${entry}`;
      const page = await browser.tab({ width: view.width, height: view.height, mobile: !!view.mobile });
      await page.goto(chapter);
      await page.evaluate(`localStorage.setItem('lang', '${view.lang}'); localStorage.setItem('deep', '0')`);
      if (entry === 'direct') await page.goto(`${chapter}?step=7`);
      else { await page.goto(`${chapter}?step=6`); await sleep(1200); await page.press('ArrowRight'); }
      await sleep(500);
      const states = await sample(page);
      const real = checkStates(name, states);
      failures.push(...real.failures);

      // Two timestamped mechanism states: same note object changes.
      const s0 = states.find((s) => (s.params || '').includes('9:18')) || states[0];
      const s1 = states.find((s) => s.at > s0.at && s.note && s0.note && s.note !== s0.note && s.phase !== s0.phase);

      // Settle on final phase 5, assert counter 07 / 07, capture final layout.
      let fin = null;
      for (let i = 0; i < 60; i++) {
        const s = await page.evaluate(probe);
        if (s.phase === s.finalPhase) { fin = s; break; }
        await sleep(200);
      }
      if (!fin) failures.push(`${name}: never reached final phase`);
      else {
        if (fin.counter !== '07 / 07') failures.push(`${name}: final counter "${fin.counter}"`);
        writeFileSync(`${out}/${name}-final.png`, await page.screenshot());
      }

      // Deep drawer open state (ensure open; a prior tab may have left it open via localStorage).
      await page.evaluate(`(() => { const d = document.querySelector('#deep-panel'); if (!(d && d.open)) document.querySelector('.deep')?.click(); })()`);
      await sleep(400);
      const drawer = await page.evaluate(`(() => {
        const btn = document.querySelector('.deep');
        const dlg = document.querySelector('#deep-panel');
        return { expanded: btn?.getAttribute('aria-expanded'), open: !!dlg?.open, counter: (document.querySelector('.counter')?.textContent||'').replace(/\\s+/g,' ').trim() };
      })()`);
      if (drawer.expanded !== 'true' || !drawer.open) failures.push(`${name}: deep drawer not open (expanded=${drawer.expanded}, open=${drawer.open})`);
      writeFileSync(`${out}/${name}-deep.png`, await page.screenshot());
      await page.close();

      // Negative control as a separate fixture with the near-upload phase absent
      // (EVAL's allowed alternative). It renders A, C, D but no 12:40 B, so the
      // same probe + checkStates must report "phase B not observed".
      const ctl = await browser.tab({ width: view.width, height: view.height, mobile: !!view.mobile });
      await ctl.goto('about:blank');
      const ctlStates = [];
      const fixtures = [
        ['0', ['matched · shown', 'not true', 'not true'], 'length 10:00 · upload none · now 9:18', 'length · stops in 0:42'],
        ['1', ['matched · shown', 'not true', 'not true'], 'length 10:00 · upload none · now 9:19', 'length · stops in 0:41'],
        ['2', ['matched · shown', 'not true', 'not true'], 'length 10:00 · upload none · now 9:20', 'length · stops in 0:40'],
        ['4', ['not true', 'matched · shown', 'also true · skipped'], 'length none · upload 13:00 · now 13:05', 'upload · over · sent in pieces'],
        ['5', ['matched · shown', 'not true', 'also true · skipped'], 'length 13:00 · upload 13:00 · now 12:30', 'length · stops in 0:30'],
      ];
      for (let i = 0; i < fixtures.length; i++) {
        const [ph, st, params, note] = fixtures[i];
        const html = `<figure class="viz" data-animation-step="6" data-animation-phase="${ph}" data-animation-final-phase="5"><svg width="720" height="430" viewBox="0 0 720 430" style="font-size:12px"><text>1 · length ≤ 60 s left</text><text>${st[0]}</text><text>2 · upload passed</text><text>${st[1]}</text><text>3 · upload ≤ 30 s left</text><text>${st[2]}</text><text>${params}</text><text>${note}</text></svg></figure><span class="counter">07 / 07</span>`;
        await ctl.evaluate(`document.body.innerHTML = ${JSON.stringify(html)}`);
        const s = await ctl.evaluate(probe);
        s.at = i * 200;
        ctlStates.push(s);
      }
      await ctl.close();
      const control = checkStates(`${name}-control`, ctlStates);
      const controlCaught = control.failures.some((x) => /phase B not observed/.test(x));
      if (!controlCaught) failures.push(`${name}: negative control did not fail on the missing near phase (${JSON.stringify(control.failures)})`);

      rows.push({
        name, minFont: real.minFont, seen: real.seen, sampleCount: states.length,
        mechanismPair: s1 ? [
          { at: s0.at, phase: s0.phase, note: s0.note, params: s0.params, matchedLabel: s0.matchedLabel, texts: s0.texts },
          { at: s1.at, phase: s1.phase, note: s1.note, params: s1.params, matchedLabel: s1.matchedLabel, texts: s1.texts },
        ] : null,
        finalPhase: fin?.phase ?? null,
        counter: fin?.counter ?? null,
        drawer,
        control: { failures: control.failures, caughtMissingNear: controlCaught },
      });
    }
  }
} finally {
  clearInterval(keepAlive);
  await browser.close();
}

const slim = rows.map((r) => ({ name: r.name, minFont: r.minFont, seen: r.seen, sampleCount: r.sampleCount, finalPhase: r.finalPhase, counter: r.counter, drawer: { expanded: r.drawer?.expanded, open: r.drawer?.open }, control: r.control, mechanismPair: r.mechanismPair }));
writeFileSync(`${out}/report.json`, JSON.stringify({ failures, rows: slim }, null, 2));
console.log(JSON.stringify({ failures, rows: slim.map((r) => ({ name: r.name, minFont: r.minFont, seen: r.seen, final: `${r.finalPhase} ${r.counter}`, drawer: r.drawer, ctlCaught: r.control.caughtMissingNear, pair: r.mechanismPair?.map((p) => `${p.at}ms p${p.phase} ${p.note}`) })) }, null, 2));
process.exit(failures.length ? 1 : 0);
