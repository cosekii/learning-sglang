// Mechanism-state matrix for Voxt Ch.16 Step 4 (the manual checklist record).
// Direct (?step=4) and previous-step entry, English/Chinese desktop and Chinese 390 px.
// Saves p0, p1 and pf; asserts the SAME record persists and gains named entries while
// its NOT RUN status stays. NEGATIVE=1 flips the expectations so the assertions fail.
import { mkdirSync, writeFileSync } from 'node:fs';
import { launch, sleep } from '../../scripts/lib/browser.mjs';

const base = process.env.BASE || 'http://localhost:4357/learning-sglang';
const slugUrl = `${base}/voxt/ch/logs-tests-and-evaluation/`;
const outDir = '.bot/out/ch16s4-states';
const NEGATIVE = process.env.NEGATIVE === '1';
mkdirSync(outDir, { recursive: true });

const browser = await launch({ port: 9482 });
const readState = (page) => page.evaluate(`(() => {
  const f = document.querySelector('figure.viz');
  const svg = f ? f.querySelector('svg') : null;
  const counter = document.querySelector('.counter');
  const rec = f ? f.querySelector('[data-role="manual-record"]') : null;
  const status = f ? f.querySelector('[data-role="manual-status"]') : null;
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
    aria: svg ? svg.getAttribute('aria-label') : null,
    text: svg ? svg.textContent.replace(/\\s+/g, ' ').trim() : null,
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
  for (let i = 0; i < 140; i++) {
    const s = await page.evaluate(`(() => { const f = document.querySelector('figure.viz'); return f ? Number(f.dataset.animationPhase) : null; })()`);
    if (s === zeroBased) return true;
    await sleep(100);
  }
  return false;
}
async function waitFinal(page) {
  for (let i = 0; i < 140; i++) {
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
const failures = [];
const written = [];
const check = (label, got, want) => { if (got !== want) failures.push(`${label}: got ${JSON.stringify(got)}, want ${JSON.stringify(want)}`); };
const truth = (b) => (NEGATIVE ? !b : b);
const expected = (n) => (NEGATIVE ? [0, 1, 4].map((x, i) => (i === 0 ? 99 : x)).reverse() : [0, 1, 4]);

for (const c of configs) {
  const page = await browser.tab({ width: c.width, height: c.height, mobile: c.width < 600 });
  for (const e of entries) {
    const tag = `${c.name}-${e.name}`;
    await open(page, c.lang, e.via);
    const states = [];
    for (const [label, wait] of [['p0', () => waitPhase(page, 0)], ['p1', () => waitPhase(page, 1)], ['pf', () => waitFinal(page)]]) {
      const ok = await wait();
      check(`${tag} ${label} reached`, ok, true);
      const st = await readState(page);
      const file = `${outDir}/${tag}-${label}.png`;
      writeFileSync(file, await page.screenshot());
      states.push({ label, file, ...st });
      check(`${tag} ${label} step`, st.step, NEGATIVE ? 99 : 3);
      check(`${tag} ${label} counter`, st.counter, NEGATIVE ? '99 / 07' : '04 / 07');
      // The SAME record must exist in every phase.
      check(`${tag} ${label} record`, st.record, truth(true));
      check(`${tag} ${label} record status attr`, st.recordStatus, truth('not-run') ? 'not-run' : 'run');
    }
    const [p0, p1, pf] = states;
    const want = expected();
    check(`${tag} p0 entries attr`, p0.entriesAttr, NEGATIVE ? 99 : want[0]);
    check(`${tag} p1 entries attr`, p1.entriesAttr, NEGATIVE ? 99 : want[1]);
    check(`${tag} pf entries attr`, pf.entriesAttr, NEGATIVE ? 99 : want[2]);
    check(`${tag} p0 entry nodes`, p0.entries, NEGATIVE ? 99 : want[0]);
    check(`${tag} p1 entry nodes`, p1.entries, NEGATIVE ? 99 : want[1]);
    check(`${tag} pf entry nodes`, pf.entries, NEGATIVE ? 99 : want[2]);
    // The NOT RUN badge stays in every phase.
    for (const st of states) check(`${tag} ${st.label} status`, st.statusText, NEGATIVE ? 'RUN' : (c.lang === 'zh' ? '没跑' : 'NOT RUN'));
    const has = (st, s) => st.text.includes(s);
    check(`${tag} p0 qualifier`, has(p0, 'downloads excluded') || has(p0, '不含模型下载'), truth(true));
    check(`${tag} p0 first entry hidden`, has(p0, 'REAL MICROPHONE') || has(p0, '真麦克风'), truth(false));
    check(`${tag} p1 first entry`, has(p1, 'REAL MICROPHONE') || has(p1, '真麦克风'), truth(true));
    check(`${tag} p1 last entry hidden`, has(p1, 'READING OTHER APPS') || has(p1, '读别的 app'), truth(false));
    for (const [en, zh] of [['REAL MICROPHONE', '真麦克风'], ['PERMISSION DIALOGS', '权限弹窗'], ['THE KEY LISTENER', '按键监听'], ['READING OTHER APPS', '读别的 app']]) check(`${tag} pf ${en}`, has(pf, en) || has(pf, zh), truth(true));
    // The old separate ideas are gone from the stage.
    check(`${tag} pf no scripts`, /mac-e2e|mac-regress|mac-2e2/.test(pf.text), truth(false));
    check(`${tag} pf no fake-helper line`, /fake helper|假 helper/.test(pf.text), truth(false));
    written.push({ config: c.name, entry: e.name, states });
  }
  await page.close();
}
writeFileSync(`${outDir}/manifest.json`, JSON.stringify({ negative: NEGATIVE, written, failures }, null, 2));
await browser.close();
if (failures.length) { console.error(`FAIL ${failures.length} assertion(s)\n` + failures.slice(0, 20).join('\n')); process.exit(1); }
console.log(`all clear: ${written.length} entries x 3 states asserted`);
