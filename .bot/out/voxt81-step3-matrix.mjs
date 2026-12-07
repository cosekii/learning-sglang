// Voxt-81 Step 3 entry/viewport matrix (EVAL.md animation matrix rule). For the
// changed ready step, cover English desktop, Chinese desktop and Chinese 390 px,
// reached by `?step=3` directly and by starting on Step 2 then pressing ArrowRight.
// Each combination saves two mechanism states (phase 2 = the quoted wrong-type slot,
// phase 5 = the six-row reset page) with DOM evidence: object visibility, values and
// computed colours, so a static combination cannot pass.
import { mkdirSync, writeFileSync } from 'node:fs';
import { launch, sleep } from '../../scripts/lib/browser.mjs';

const base = (process.env.BASE || 'http://127.0.0.1:4790/learning-sglang').replace(/\/$/, '');
const out = '.bot/out/voxt81-step3-matrix';
mkdirSync(out, { recursive: true });
const views = [
  { name: 'en-1440', lang: 'en', width: 1440, height: 900 },
  { name: 'zh-1440', lang: 'zh', width: 1440, height: 900 },
  { name: 'zh-390', lang: 'zh', width: 390, height: 844, mobile: true },
];
const STEP = 3;

const read = `(() => {
  const root = document.querySelector('.viz');
  if (!root) return { missing: true };
  const svg = root.querySelector('svg');
  const texts = [...svg.querySelectorAll('text')];
  const txt = (needle) => texts.find((t) => t.textContent.includes(needle));
  const fillOf = (el) => (el ? getComputedStyle(el).fill : null);
  const pairs = (sel) => {
    const node = svg.querySelector(sel);
    if (!node) return null;
    const o = {};
    for (const t of node.querySelectorAll('text')) {
      const s = t.textContent.trim();
      const i = s.indexOf(': ');
      if (i > 0) o[s.slice(0, i)] = s.slice(i + 2);
    }
    return o;
  };
  const bad = texts.find((t) => /^keepHistory: /.test(t.textContent.trim()) && t.textContent.includes('"'));
  const normal = texts.find((t) => /^keepAudio: /.test(t.textContent.trim()));
  return {
    step: Number(root.getAttribute('data-animation-step')),
    phase: Number(root.getAttribute('data-animation-phase')),
    finalPhase: Number(root.getAttribute('data-animation-final-phase')),
    badSlot: bad ? bad.textContent.trim() : null,
    badSlotFill: fillOf(bad),
    normalFill: fillOf(normal),
    warnRect: (() => { const r = [...svg.querySelectorAll('rect')].find((x) => x.getAttribute('fill') === 'var(--eos-soft)'); return r ? getComputedStyle(r).fill : null; })(),
    reset: pairs('#sp-defaults'),
    saveNote: Boolean(texts.find((t) => /^(next save writes these defaults back|the next save keeps these defaults|下次保存把默认值写回去|下次保存留着这些默认值)$/.test(t.textContent.trim()))),
    lossNote: Boolean(texts.find((t) => t.textContent.includes('model setups and the finished guide are lost') || t.textContent.includes('模型设置和做完的向导会丢'))),
  };
})()`;

async function waitFor(page, pred, ms = 22000) {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    const st = await page.evaluate(read);
    if (st && !st.missing && pred(st)) return st;
    await sleep(50);
  }
  return null;
}

const browser = await launch({ width: 1440, height: 900 });
const keepAlive = setInterval(() => {}, 1000);
const cases = [];
let failures = 0;
try {
  for (const view of views) {
    for (const entry of ['direct', 'previous']) {
      const page = await browser.tab({ width: view.width, height: view.height, mobile: !!view.mobile });
      const open = async (u) => {
        await page.goto(u);
        await page.evaluate(`localStorage.setItem('lang', '${view.lang}')`);
        await page.goto(u);
      };
      let startedAt = null;
      if (entry === 'direct') {
        await open(`${base}/voxt/ch/settings-page/?step=${STEP}`);
      } else {
        await open(`${base}/voxt/ch/settings-page/?step=${STEP - 1}`);
        const onPrev = await waitFor(page, (s) => s.step === STEP - 2 && s.phase >= 0, 15000);
        startedAt = onPrev?.step ?? null;
        await page.press('ArrowRight');
        const onStep = await waitFor(page, (s) => s.step === STEP - 1, 15000);
        if (!onStep) failures++;
      }
      const stateA = await waitFor(page, (s) => s.step === STEP - 1 && s.phase === 2, 22000);
      const shotA = stateA ? await page.screenshot() : null;
      const afterA = stateA ? await page.evaluate(read) : null;
      if (shotA) writeFileSync(`${out}/${view.name}-${entry}-p2.png`, shotA);
      const stateB = await waitFor(page, (s) => s.step === STEP - 1 && s.phase >= 5 && s.reset, 22000);
      const shotB = stateB ? await page.screenshot() : null;
      if (shotB) writeFileSync(`${out}/${view.name}-${entry}-p5.png`, shotB);
      await page.close();

      const problems = [];
      if (!stateA) problems.push('never caught phase 2');
      if (!stateB) problems.push('never caught phase 5 reset');
      if (stateA) {
        if (stateA.badSlot !== 'keepHistory: "false"') problems.push(`phase 2 bad slot is ${JSON.stringify(stateA.badSlot)}`);
        if (stateA.reset && Object.keys(stateA.reset).length) problems.push('phase 2 already shows reset rows');
        if (!stateA.warnRect) problems.push('phase 2 wrong-type highlight rect missing');
      }
      if (stateB) {
        if (!stateB.reset || !('windowTransparency' in stateB.reset)) problems.push('phase 5 reset lacks windowTransparency');
        if (stateB.reset?.windowTransparency !== '8') problems.push(`phase 5 windowTransparency is ${JSON.stringify(stateB.reset?.windowTransparency)}`);
        if (!stateB.saveNote) problems.push('phase 5 save note missing');
      }
      const changes = [
        { object: 'reset page (#sp-defaults)', from: stateA ? `${Object.keys(stateA.reset || {}).length} rows` : 'miss', to: stateB ? `${Object.keys(stateB.reset || {}).length} rows` : 'miss' },
        { object: 'wrong-type keepHistory', from: stateA?.badSlot ?? 'miss', to: stateB?.badSlot ?? 'miss', fill: stateA?.badSlotFill ?? null },
        { object: 'loss note', from: stateA?.lossNote ?? 'miss', to: stateB?.lossNote ?? 'miss' },
      ];
      if (problems.length) failures++;
      cases.push({ view: view.name, lang: view.lang, width: view.width, entry, startedAt, counter: stateB ? stateB.step + 1 : null, stateA: { phase: stateA?.phase ?? afterA?.phase ?? null, badSlot: stateA?.badSlot ?? null, resetRows: Object.keys(stateA?.reset || {}).length, badSlotFill: stateA?.badSlotFill ?? null, warnRect: stateA?.warnRect ?? null }, stateB: { phase: stateB?.phase ?? null, resetRows: Object.keys(stateB?.reset || {}).length, windowTransparency: stateB?.reset?.windowTransparency ?? null, saveNote: stateB?.saveNote ?? null }, changes, problems });
    }
  }
} finally {
  clearInterval(keepAlive);
  await browser.close();
}

writeFileSync(`${out}/report.json`, JSON.stringify({ step: STEP, failures, cases }, null, 2));
console.log(JSON.stringify({ failures, cases: cases.map((c) => ({ view: c.view, entry: c.entry, counter: c.counter, a: c.stateA.phase, b: c.stateB.phase, problems: c.problems })) }, null, 2));
if (failures) process.exit(1);
