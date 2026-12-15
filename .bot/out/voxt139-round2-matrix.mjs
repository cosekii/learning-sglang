import { launch, sleep } from '../../scripts/lib/browser.mjs';
import { writeFileSync, mkdirSync } from 'node:fs';

const BASE = process.env.BASE ?? 'http://localhost:4328/learning-sglang/voxt/ch/meeting-live-and-final/';
const OUT = process.env.OUT ?? '.bot/out/voxt139-round2';
mkdirSync(`${OUT}/shots`, { recursive: true });
const browser = await launch({ port: Number(process.env.CDP_PORT ?? 9330) });
const configs = [
  { name: 'en-desktop', width: 1440, height: 900, mobile: false, lang: 'en' },
  { name: 'zh-desktop', width: 1440, height: 900, mobile: false, lang: 'zh' },
  { name: 'zh-390', width: 390, height: 844, mobile: true, lang: 'zh' },
];
const stepSpecs = [
  { step: 1, states: [1, 3] },
  { step: 2, states: [3, 5] },
  { step: 3, states: [2, 6] },
  { step: 4, states: [1, 3] },
];

const waitPhase = (stepIndex, phase, timeout = 20000) => `new Promise((resolve, reject) => {
  const root = document.querySelector('figure.viz');
  const deadline = Date.now() + ${timeout};
  const tick = () => {
    if (!root) return reject(new Error('no viz'));
    const c = (document.querySelector('.counter')?.textContent || '').replace(/\\s+/g,' ').trim();
    if (root.getAttribute('data-animation-step') === '${stepIndex}' && root.getAttribute('data-animation-phase') === '${phase}' && c.startsWith('0${stepIndex + 1}')) return resolve(true);
    if (Date.now() > deadline) return reject(new Error('phase ${phase} not reached; now ' + root.getAttribute('data-animation-phase') + ' / ' + c));
    setTimeout(tick, 40);
  };
  tick();
})`;

const SNAPSHOT = `(() => {
  const norm = s => s.replace(/\\s+/g,' ').trim();
  const svg = document.querySelector('figure.viz svg');
  const root = document.querySelector('figure.viz');
  const shown = el => { const r = el.getBoundingClientRect(); const cs = getComputedStyle(el); return r.width > 0 && r.height > 0 && cs.display !== 'none' && cs.visibility !== 'hidden' && Number(cs.opacity) > 0.05; };
  const roles = {};
  for (const el of document.querySelectorAll('[data-role]')) {
    if (!shown(el)) continue;
    const r = el.getBoundingClientRect();
    roles[el.getAttribute('data-role')] = { text: norm(el.textContent), x: +r.x.toFixed(1), y: +r.y.toFixed(1), w: +r.width.toFixed(1), h: +r.height.toFixed(1) };
  }
  const svgTexts = [...svg.querySelectorAll('text')].filter(t => shown(t) && norm(t.textContent)).map(t => { const r = t.getBoundingClientRect(); return { text: norm(t.textContent), x: +r.x.toFixed(1), y: +r.y.toFixed(1), w: +r.width.toFixed(1), h: +r.height.toFixed(1) }; });
  const ctm = svg.getScreenCTM();
  const fonts = [...svg.querySelectorAll('text')].filter(shown).map(t => parseFloat(getComputedStyle(t).fontSize) * (ctm ? ctm.a : 1)).filter(Number.isFinite);
  const cap = document.querySelector('.caption'); const span = cap?.querySelector('span');
  const lh = cap ? parseFloat(getComputedStyle(cap).lineHeight) : 0;
  const capLines = span && lh ? Math.round(span.getBoundingClientRect().height / lh) : 0;
  const ctl = document.querySelector('.controls')?.getBoundingClientRect();
  const stage = svg.getBoundingClientRect();
  return {
    counter: norm(document.querySelector('.counter')?.textContent || ''),
    phase: root.getAttribute('data-animation-phase'),
    finalPhase: root.getAttribute('data-animation-final-phase'),
    aria: svg.getAttribute('aria-label'),
    roles, svgTexts, capLines,
    minFont: fonts.length ? +Math.min(...fonts).toFixed(2) : null,
    stage: { x: +stage.x.toFixed(1), y: +stage.y.toFixed(1), w: +stage.width.toFixed(1), h: +stage.height.toFixed(1) },
    controlsBottom: ctl ? +ctl.bottom.toFixed(1) : null,
    docW: document.documentElement.scrollWidth, docH: document.documentElement.scrollHeight, winW: innerWidth, winH: innerHeight,
  };
})()`;

const diff = (a, b) => {
  const keys = [...new Set([...Object.keys(a.roles), ...Object.keys(b.roles)])];
  const out = [];
  for (const k of keys) {
    const x = a.roles[k], y = b.roles[k];
    if (!x || !y) out.push({ role: k, from: x?.text ?? '(absent)', to: y?.text ?? '(absent)', kind: 'appear/disappear' });
    else if (x.text !== y.text && k !== 'final-causal') out.push({ role: k, from: x.text, to: y.text, kind: 'text' });
    else if (Math.abs(x.x-y.x) + Math.abs(x.y-y.y) + Math.abs(x.w-y.w) + Math.abs(x.h-y.h) > 1) out.push({ role: k, from: x.text, to: y.text, kind: 'box' });
  }
  if (!out.length) {
    const ta = a.svgTexts.map(t=>t.text).join(' | '), tb = b.svgTexts.map(t=>t.text).join(' | ');
    if (ta !== tb) out.push({ role: '(svg texts)', from: ta.slice(0,180), to: tb.slice(0,180), kind: 'text' });
  }
  return out;
};

const matrix = [];
for (const spec of stepSpecs) {
  for (const cfg of configs) {
    const entries = spec.step === 1 ? ['direct'] : ['direct', 'previous'];
    for (const entry of entries) {
      const tab = await browser.tab({ width: cfg.width, height: cfg.height, mobile: cfg.mobile });
      await tab.goto(BASE + '?step=1');
      await tab.evaluate(`localStorage.setItem('lang','${cfg.lang}'); localStorage.setItem('deep','0')`);
      const idx = spec.step - 1;
      if (entry === 'direct') {
        await tab.goto(BASE + '?step=' + spec.step);
        await sleep(1500);
      } else {
        await tab.goto(BASE + '?step=' + (spec.step - 1));
        await sleep(1800);
        await tab.press('ArrowRight');
        await sleep(400);
      }
      const record = { step: spec.step, config: cfg.name, entry, states: [] };
      for (const ph of spec.states) {
        await tab.evaluate(waitPhase(idx, ph));
        const snap = await tab.evaluate(SNAPSHOT);
        const png = await tab.screenshot();
        const name = `s${spec.step}-${cfg.name}-${entry}-p${ph}.png`;
        writeFileSync(`${OUT}/shots/${name}`, png);
        const st = snap.stage;
        const clip = await tab.screenshot({ x: st.x, y: st.y, width: st.w, height: st.h, scale: 2 });
        const cname = `s${spec.step}-${cfg.name}-${entry}-p${ph}-stage.png`;
        writeFileSync(`${OUT}/shots/${cname}`, clip);
        record.states.push({ phase: Number(ph), snapshot: snap, png: `${OUT}/shots/${name}`, stagePng: `${OUT}/shots/${cname}` });
      }
      record.changed = diff(record.states[0].snapshot, record.states[1].snapshot);
      record.mechanism = record.changed.length ? 'changed' : 'static';
      matrix.push(record);
      console.log(`${cfg.name} s${spec.step} ${entry}: ${record.mechanism} ${record.changed.map(c=>c.role).join(',')}`);
      await tab.close();
    }
  }
}

// deep drawer checks
const deep = [];
for (const spec of stepSpecs) {
  for (const cfg of configs) {
    const tab = await browser.tab({ width: cfg.width, height: cfg.height, mobile: cfg.mobile });
    await tab.goto(BASE + '?step=' + spec.step);
    await tab.evaluate(`localStorage.setItem('lang','${cfg.lang}'); localStorage.setItem('deep','0')`);
    await tab.evaluate(waitPhase(spec.step - 1, Number(await tab.evaluate(`document.querySelector('figure.viz').getAttribute('data-animation-final-phase')`))));
    await tab.evaluate(`document.querySelector('.deep').click()`);
    await sleep(350);
    const before = await tab.evaluate(`(() => {
      const d = document.querySelector('.deep-panel'); const b = document.querySelector('.deep-body');
      const svg = document.querySelector('figure.viz svg'); const ctm = svg.getScreenCTM();
      const fonts = [...svg.querySelectorAll('text')].filter(t => { const r=t.getBoundingClientRect(); const cs=getComputedStyle(t); return r.width>0&&r.height>0&&cs.display!=='none'&&cs.visibility!=='hidden'&&Number(cs.opacity)>0.05; }).map(t => parseFloat(getComputedStyle(t).fontSize) * (ctm?ctm.a:1));
      const cap = document.querySelector('.caption'); const span = cap?.querySelector('span'); const lh = parseFloat(getComputedStyle(cap).lineHeight);
      return { open: d.open, expanded: document.querySelector('.deep').getAttribute('aria-expanded'), activeIn: d.contains(document.activeElement), dialog: d.getBoundingClientRect().toJSON(), bodyScroll: b.scrollWidth, bodyClient: b.clientWidth, minFont: fonts.length?+Math.min(...fonts).toFixed(2):null, capLines: Math.round(span.getBoundingClientRect().height / lh) };
    })()`);
    const tabs = [];
    for (let i=0;i<5;i++) { await tab.press('Tab'); tabs.push(await tab.evaluate(`document.querySelector('.deep-panel').contains(document.activeElement)`)); }
    await tab.press('Escape'); await sleep(250);
    const after = await tab.evaluate(`({ open: document.querySelector('.deep-panel').open, focusLauncher: document.activeElement === document.querySelector('.deep'), expanded: document.querySelector('.deep').getAttribute('aria-expanded') })`);
    deep.push({ step: spec.step, config: cfg.name, before, tabs, after });
    console.log(`deep ${cfg.name} s${spec.step}: open=${before.open} activeIn=${before.activeIn} scroll=${before.bodyScroll}/${before.bodyClient} tabs=${tabs.join(',')} after=${after.open}/${after.focusLauncher}`);
    await tab.close();
  }
}
browser.close();

const failures = [];
for (const record of matrix) {
  if (record.mechanism !== 'changed') failures.push(`${record.config} s${record.step} ${record.entry}: static mechanism`);
  for (const state of record.states) {
    const s = state.snapshot;
    const bottomLimit = record.config === 'zh-390' ? 844 : 900;
    if (s.controlsBottom > bottomLimit) failures.push(`${record.config} s${record.step} ${record.entry} p${state.phase}: controls bottom ${s.controlsBottom} > ${bottomLimit}`);
    if (s.minFont < 10) failures.push(`${record.config} s${record.step} ${record.entry} p${state.phase}: font ${s.minFont} < 10`);
    if (s.docW > s.winW + 1) failures.push(`${record.config} s${record.step} ${record.entry} p${state.phase}: horizontal overflow ${s.docW - s.winW}`);
    for (const text of s.svgTexts) {
      if (text.x < s.stage.x - 1 || text.y < s.stage.y - 1 || text.x + text.w > s.stage.x + s.stage.w + 1 || text.y + text.h > s.stage.y + s.stage.h + 1) failures.push(`${record.config} s${record.step} ${record.entry} p${state.phase}: text outside stage: ${text.text}`);
    }
    for (let i = 0; i < s.svgTexts.length; i++) for (let j = i + 1; j < s.svgTexts.length; j++) {
      const a = s.svgTexts[i], b = s.svgTexts[j];
      const w = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
      const h = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
      if (w > 1 && h > 1) failures.push(`${record.config} s${record.step} ${record.entry} p${state.phase}: text overlap ${w.toFixed(1)}×${h.toFixed(1)}: ${a.text} / ${b.text}`);
    }
    if (record.config !== 'zh-390' && s.capLines > 3) failures.push(`${record.config} s${record.step} ${record.entry} p${state.phase}: ${s.capLines} caption lines`);
  }
}
const step1 = matrix.find((record) => record.step === 1 && record.config === 'en-desktop');
const finalTexts = step1?.states.at(-1).snapshot.svgTexts.map((text) => text.text) ?? [];
for (const expected of ['Ch. 4 Step 3 · streaming', 'Ch. 4 Step 2 · file']) {
  if (!finalTexts.includes(expected)) failures.push(`Step 1 missing ${expected}`);
}
for (const d of deep) {
  if (!d.before.open || d.before.expanded !== 'true' || !d.before.activeIn) failures.push(`deep ${d.config} s${d.step}: did not open with focus inside`);
  if (d.before.bodyScroll > d.before.bodyClient + 1) failures.push(`deep ${d.config} s${d.step}: horizontal overflow ${d.before.bodyScroll - d.before.bodyClient}`);
  if (d.before.minFont < 10 || d.before.capLines > 3 && d.config !== 'zh-390') failures.push(`deep ${d.config} s${d.step}: stage presentation failed while open`);
  if (d.tabs.some((inside) => !inside)) failures.push(`deep ${d.config} s${d.step}: Tab escaped`);
  if (d.after.open || !d.after.focusLauncher || d.after.expanded !== 'false') failures.push(`deep ${d.config} s${d.step}: focus did not return`);
}
writeFileSync(`${OUT}/matrix.json`, JSON.stringify({ matrix, deep, failures }, null, 2));
console.log(`wrote ${OUT}/matrix.json; failures=${failures.length}`);
if (failures.length) {
  console.error(failures.join('\n'));
  process.exitCode = 1;
}
