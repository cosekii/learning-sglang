// Phase matrix for Voxt Ch.16 Step 4 (the manual checklist record).
// Captures every phase (0..4) for English desktop, Chinese desktop and Chinese 390 px,
// via both ?step=4 and the previous-step entry. Screenshots are stage-only (the SVG box),
// taken 300 ms after the phase is observed so the 240 ms focus transition has settled.
import { mkdirSync, writeFileSync } from 'node:fs';
import { launch, sleep } from '../../scripts/lib/browser.mjs';

const base = process.env.BASE || 'http://localhost:4357/learning-sglang';
const slugUrl = `${base}/voxt/ch/logs-tests-and-evaluation/`;
const outDir = '.bot/out/ch16s4-states';
mkdirSync(outDir, { recursive: true });
const browser = await launch({ port: 9482 });

const readState = (page) => page.evaluate(`(() => {
  const f = document.querySelector('figure.viz');
  const svg = f ? f.querySelector('svg') : null;
  const counter = document.querySelector('.counter');
  const rec = f ? f.querySelector('[data-role="manual-record"]') : null;
  const status = f ? f.querySelector('[data-role="manual-status"]') : null;
  const r = svg ? svg.getBoundingClientRect() : null;
  return {
    step: f ? Number(f.dataset.animationStep) : null,
    phase: f ? Number(f.dataset.animationPhase) : null,
    final: f ? Number(f.dataset.animationFinalPhase) : null,
    counter: counter ? counter.textContent.replace(/\\s+/g, ' ').trim() : null,
    record: !!rec,
    entriesAttr: rec ? Number(rec.getAttribute('data-entries')) : null,
    entries: f ? f.querySelectorAll('[data-entry]').length : 0,
    recordStatus: rec ? rec.getAttribute('data-status') : null,
    statusText: status ? status.textContent.trim() : null,
    loops: !!(f && f.querySelector('text.loops')),
    text: svg ? svg.textContent.replace(/\\s+/g, ' ').trim() : null,
    aria: svg ? svg.getAttribute('aria-label') : null,
    box: r ? { x: Math.max(0, Math.floor(r.x)), y: Math.max(0, Math.floor(r.y)), width: Math.ceil(r.width), height: Math.ceil(r.height) } : null,
  };
})()`);
async function waitStep(page, zeroBased) {
  for (let i = 0; i < 80; i++) {
    const s = await page.evaluate(`(() => { const f = document.querySelector('figure.viz'); return f ? Number(f.dataset.animationStep) : null; })()`);
    if (s === zeroBased) return true;
    await sleep(100);
  }
  return false;
}
async function waitPhase(page, zeroBased) {
  for (let i = 0; i < 160; i++) {
    const s = await page.evaluate(`(() => { const f = document.querySelector('figure.viz'); return f ? Number(f.dataset.animationPhase) : null; })()`);
    if (s === zeroBased) return true;
    await sleep(100);
  }
  return false;
}
async function waitFinal(page) {
  for (let i = 0; i < 160; i++) {
    const st = await page.evaluate(`(() => { const f = document.querySelector('figure.viz'); if (!f) return null; return { p: Number(f.dataset.animationPhase), f: Number(f.dataset.animationFinalPhase) }; })()`);
    if (st && Number.isFinite(st.p) && Number.isFinite(st.f) && st.p === st.f) return true;
    await sleep(100);
  }
  return false;
}
async function open(page, lang, viaPrevious) {
  const go = async (url) => {
    await page.goto(url);
    await page.evaluate(`localStorage.setItem('lang', '${lang}')`);
    await page.goto(url);
  };
  if (viaPrevious) {
    await go(`${slugUrl}?step=3`);
    await waitFinal(page);
    await sleep(400);
    await page.press('ArrowRight');
    await waitStep(page, 3);
  } else {
    await go(`${slugUrl}?step=4`);
    await waitStep(page, 3);
  }
}

const configs = [
  { name: 'en-desktop', width: 1440, height: 900, lang: 'en' },
  { name: 'zh-desktop', width: 1440, height: 900, lang: 'zh' },
  { name: 'zh-390', width: 390, height: 844, lang: 'zh' },
];
const entries = [{ name: 'direct', via: false }, { name: 'prev', via: true }];
const phases = [0, 1, 2, 3, 4];
const failures = [];
const written = [];
const check = (label, got, want) => { if (got !== want) failures.push(`${label}: got ${JSON.stringify(got)}, want ${JSON.stringify(want)}`); };

for (const c of configs) {
  const page = await browser.tab({ width: c.width, height: c.height, mobile: c.width < 600 });
  for (const e of entries) {
    const tag = `${c.name}-${e.name}`;
    await open(page, c.lang, e.via);
    const states = [];
    for (const ph of phases) {
      // Phase 0 is present on load; later phases arrive on the timer. After phase 4 the
      // reveal restarts, so phase 0 can also be re-observed there.
      const ok = await waitPhase(page, ph);
      check(`${tag} p${ph} reached`, ok, true);
      await sleep(300); // settle the 240 ms focus transition before the screenshot
      const st = await readState(page);
      const file = `${outDir}/${tag}-p${ph}.png`;
      writeFileSync(file, await page.screenshot({ ...st.box, scale: 1 }));
      states.push({ label: `p${ph}`, file, ...st });
      check(`${tag} p${ph} step`, st.step, 3);
      check(`${tag} p${ph} counter`, st.counter, '04 / 07');
      check(`${tag} p${ph} record`, st.record, true);
      check(`${tag} p${ph} record status attr`, st.recordStatus, 'not-run');
      check(`${tag} p${ph} entries attr`, st.entriesAttr, Math.min(ph, 4));
      check(`${tag} p${ph} entry nodes`, st.entries, Math.min(ph, 4));
      check(`${tag} p${ph} status`, st.statusText, c.lang === 'zh' ? '没跑' : 'NOT RUN');
      check(`${tag} p${ph} loops badge`, st.loops, true);
    }
    const p0 = states[0], pf = states[4];
    const has = (st, s) => st.text.includes(s);
    check(`${tag} p0 required`, has(p0, 'required part') || has(p0, '必做部分'), true);
    check(`${tag} p0 comparison`, has(p0, '40-minute classes') || (has(p0, '40 分钟') && has(p0, '两节')), true);
    check(`${tag} p0 qualifier`, has(p0, 'downloads excluded') || has(p0, '不含模型下载'), true);
    check(`${tag} p0 not-run statement`, has(p0, 'RAN NONE') || has(p0, '本书没有跑'), true);
    check(`${tag} p0 first entry hidden`, has(p0, 'REAL MICROPHONE') || has(p0, '真麦克风'), false);
    check(`${tag} p1 first entry`, has(states[1], 'REAL MICROPHONE') || has(states[1], '真麦克风'), true);
    check(`${tag} p1 last entry hidden`, has(states[1], 'READING OTHER APPS') || has(states[1], '读别的 app'), false);
    for (const [en, zh] of [['REAL MICROPHONE', '真麦克风'], ['PERMISSION DIALOGS', '权限弹窗'], ['THE KEY LISTENER', '按键监听'], ['READING OTHER APPS', '读别的 app']]) check(`${tag} pf ${en}`, has(pf, en) || has(pf, zh), true);
    check(`${tag} pf legend`, (has(pf, "this book's result") && has(pf, 'current focus')) || (has(pf, '本书的结果') && has(pf, '当前高亮')), true);
    check(`${tag} pf no scripts`, /mac-e2e|mac-regress|mac-2e2/.test(pf.text), false);
    check(`${tag} pf no fake-helper line`, /fake helper|假 helper/.test(pf.text), false);
    written.push({ config: c.name, entry: e.name, states });
  }
  await page.close();
}
writeFileSync(`${outDir}/manifest.json`, JSON.stringify({ written, failures }, null, 2));
await browser.close();
if (failures.length) { console.error(`FAIL ${failures.length} assertion(s)\n` + failures.slice(0, 20).join('\n')); process.exit(1); }
console.log(`all clear: ${written.length} entries x ${phases.length} phases asserted`);
