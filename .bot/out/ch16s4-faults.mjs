// Targeted fault injection for Voxt Ch.16 Step 4's positive assertions.
// Each fault is applied to the final stage of a fresh load; the named positive check
// must pass before the fault and fail after it. Exit 0 only if every fault is caught.
import { launch, sleep } from '../../scripts/lib/browser.mjs';

const base = process.env.BASE || 'http://localhost:4357/learning-sglang';
const url = `${base}/voxt/ch/logs-tests-and-evaluation/?step=4`;
const browser = await launch({ port: 9483 });

const read = (page) => page.evaluate(`(() => {
  const f = document.querySelector('figure.viz');
  const svg = f ? f.querySelector('svg') : null;
  const rec = f ? f.querySelector('[data-role="manual-record"]') : null;
  const status = f ? f.querySelector('[data-role="manual-status"]') : null;
  return {
    record: !!rec,
    entriesAttr: rec ? Number(rec.getAttribute('data-entries')) : null,
    entries: f ? f.querySelectorAll('[data-entry]').length : 0,
    status: status ? status.textContent.trim() : null,
    recordStatus: rec ? rec.getAttribute('data-status') : null,
    loops: !!(f && f.querySelector('text.loops')),
    text: svg ? svg.textContent.replace(/\\s+/g, ' ').trim() : '',
  };
})()`);
const checks = (st) => ({
  record: st.record === true,
  entriesAttr: st.entriesAttr === 4,
  entries: st.entries === 4,
  status: st.status === 'NOT RUN' && st.recordStatus === 'not-run',
  loops: st.loops === true,
  noScripts: !/mac-e2e|mac-regress|mac-2e2/.test(st.text),
});
async function loadFinal(page) {
  await page.goto(url);
  await page.evaluate(`localStorage.setItem('lang', 'en')`);
  await page.goto(url);
  for (let i = 0; i < 160; i++) {
    const st = await page.evaluate(`(() => { const f = document.querySelector('figure.viz'); if (!f) return null; return { p: Number(f.dataset.animationPhase), f: Number(f.dataset.animationFinalPhase) }; })()`);
    if (st && st.p === st.f) return true;
    await sleep(100);
  }
  return false;
}
const faults = [
  { name: 'record removed', target: 'record', apply: `document.querySelector('[data-role="manual-record"]').remove()` },
  { name: 'entries attr wrong', target: 'entriesAttr', apply: `document.querySelector('[data-role="manual-record"]').setAttribute('data-entries','2')` },
  { name: 'status badge removed', target: 'status', apply: `document.querySelector('[data-role="manual-status"]').remove()` },
  { name: 'status text changed', target: 'status', apply: `document.querySelector('[data-role="manual-status"]').textContent='RUN'` },
  { name: 'one entry removed', target: 'entries', apply: `document.querySelector('[data-entry]').remove()` },
  { name: 'old script text added', target: 'noScripts', apply: `(() => { const t=document.createElementNS('http://www.w3.org/2000/svg','text'); t.textContent='mac-e2e.sh'; document.querySelector('figure.viz svg').appendChild(t); })()` },
];

const page = await browser.tab({ width: 1440, height: 900 });
const caught = [];
const failures = [];
for (const fault of faults) {
  const ok = await loadFinal(page);
  if (!ok) { failures.push(`${fault.name}: final phase not reached`); continue; }
  const before = await read(page);
  const b = checks(before);
  if (Object.values(b).some((v) => !v)) failures.push(`${fault.name}: positive check not clean before fault: ${JSON.stringify(b)}`);
  await page.evaluate(fault.apply);
  const after = await read(page);
  const a = checks(after);
  if (a[fault.target] === false) caught.push(fault.name);
  else failures.push(`${fault.name}: target ${fault.target} stayed true`);
}
await page.close();
await browser.close();
console.log(`caught ${caught.length}/${faults.length}: ${caught.join(', ')}`);
if (failures.length) { console.error('FAIL\n' + failures.join('\n')); process.exit(1); }
