// Voxt 11 Step 4 (Voxt-77) audit: language × viewport × entry matrix, two mechanism
// states per run, focus containment, card containment, text overlap/stage bounds,
// font floor, phone vertical budget, and deep-drawer open/focus/overflow checks.
// Start the dev server, then: BASE=http://localhost:4321/learning-sglang node .bot/out/voxt77-step4-audit.mjs
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { launch, sleep } from '../../scripts/lib/browser.mjs';

const base = (process.env.BASE || 'http://localhost:4321/learning-sglang').replace(/\/$/, '');
const out = process.env.OUT || '.bot/out/voxt77-step4-audit';
const url = (step) => `${base}/voxt/ch/models-and-app-updates/?step=${step}`;
mkdirSync(out, { recursive: true });
const failures = [];
const states = [];
const deepStates = [];
const fail = (m) => failures.push(m);

const CARDS = {
  desktop: [[20,258,158,64],[193,258,158,64],[366,258,158,64],[539,258,158,64],[20,330,330,70],[370,330,330,70],[20,410,680,44]],
  phone: [[10,46,132,66],[158,46,132,66],[10,136,280,24],[10,162,280,24],[10,188,280,24],[10,214,280,24]],
};
const STATUS = {
  en: ['starting… → ready','ready · idle 10/10 min','stop request sent','process exits → memory freed','starting → ready','ready · idle 10/10','stop requested','exits · freed'],
  zh: ['启动中… → 就绪','就绪 · 空闲 10/10 分钟','已发停止请求','进程退出 → 内存释放','启动 → 就绪','就绪 · 空闲 10/10','已请求停止','退出 · 释放'],
};
const VIEWS = [];
for (const lang of ['en','zh']) {
  VIEWS.push({ lang, w: 1440, h: 900, mobile: false, kind: 'desktop', name: `${lang}-1440` });
  for (const w of [360, 390, 430]) VIEWS.push({ lang, w, h: 844, mobile: true, kind: 'phone', name: `${lang}-${w}` });
}
const ENTRIES = [
  { key: 'direct', open: async (p) => p.goto(url(4)) },
  { key: 'previous', open: async (p) => { await p.goto(url(3)); await sleep(900); await p.press('ArrowRight'); } },
];

const snapshot = `(() => {
  const root = document.querySelector('.viz');
  const svg = root.querySelector('svg');
  const vb = svg.viewBox.baseVal;
  const sr = svg.getBoundingClientRect();
  const cap = document.querySelector('.caption')?.getBoundingClientRect();
  const ctr = document.querySelector('.controls')?.getBoundingClientRect();
  const shown = (el) => el && (() => { const cs = getComputedStyle(el); return cs.display !== 'none' && cs.visibility !== 'hidden' && Number(cs.opacity) >= 0.05; })();
  const texts = [...svg.querySelectorAll('text')].filter(t => shown(t) && t.getBBox().width > 0).map(t => {
    const b = t.getBBox(); const ctm = t.getScreenCTM(); const scale = Math.hypot(ctm.a, ctm.b); const r = t.getBoundingClientRect();
    return { s: (t.textContent||'').trim(), x:b.x, y:b.y, w:b.width, h:b.height, cx:b.x+b.width/2, cy:b.y+b.height/2, fs: parseFloat(getComputedStyle(t).fontSize)*scale, screen: { top: r.top, bottom: r.bottom, left: r.left, right: r.right } };
  });
  const f = svg.querySelector('.motion-focus');
  let focus = null; if (f) { const b = f.getBBox(); focus = { x:b.x, y:b.y, w:b.width, h:b.height }; }
  return {
    step: Number(root.getAttribute('data-animation-step')),
    phase: Number(root.getAttribute('data-animation-phase')),
    counter: document.querySelector('.counter')?.textContent.trim().replace(/\\s+/g,' '),
    vb: [vb.x, vb.y, vb.width, vb.height], svg: { top: sr.top, bottom: sr.bottom, height: sr.height },
    caption: cap && { top: cap.top, bottom: cap.bottom },
    controls: ctr && { top: ctr.top, bottom: ctr.bottom },
    doc: document.documentElement.scrollHeight,
    texts, focus,
  };
})()`;

async function waitStep(page, entry) {
  const deadline = Date.now() + 15000;
  while (Date.now() < deadline) {
    const s = await page.evaluate(`(() => { const r = document.querySelector('.viz'); return r ? { step: Number(r.getAttribute('data-animation-step')), phase: Number(r.getAttribute('data-animation-phase')), counter: document.querySelector('.counter')?.textContent.trim().replace(/\\s+/g,' ') } : null; })()`);
    if (s && s.step === 3 && s.counter === '04 / 06') return;
    await sleep(150);
  }
  fail(`${entry}: step 4 did not become current`);
}

function checkTexts(view, snap, entry) {
  const minFs = Math.min(...snap.texts.map(t => t.fs));
  if (minFs < 10) fail(`${view.name}/${entry}: min visible font ${minFs.toFixed(2)} < 10`);
  for (const t of snap.texts) {
    if (t.x < -0.5 || t.y < -0.5 || t.x + t.w > snap.vb[2] + 0.5 || t.y + t.h > snap.vb[3] + 0.5)
      fail(`${view.name}/${entry}: text past stage: ${t.s}`);
  }
  for (const [x,y,w,h] of CARDS[view.kind]) {
    for (const t of snap.texts) {
      if (t.cx > x && t.cx < x+w && t.cy > y && t.cy < y+h) {
        if (t.x < x-0.5 || t.y < y-0.5 || t.x+t.w > x+w+0.5 || t.y+t.h > y+h+0.5)
          fail(`${view.name}/${entry}: text past card: ${t.s}`);
      }
    }
  }
  for (let i=0;i<snap.texts.length;i++) for (let j=i+1;j<snap.texts.length;j++) {
    const a=snap.texts[i], b=snap.texts[j];
    if (Math.min(a.x+a.w,b.x+b.w)-Math.max(a.x,b.x) > 0.5 && Math.min(a.y+a.h,b.y+b.h)-Math.max(a.y,b.y) > 0.5)
      fail(`${view.name}/${entry}: text overlap: ${a.s} / ${b.s}`);
  }
  return minFs;
}

// collect four distinct mechanism states (phase + status text), then check focus
async function phaseStates(page, view, entry) {
  const seen = [];
  const deadline = Date.now() + 12000;
  let lastPhase = null;
  while (seen.length < 4 && Date.now() < deadline) {
    const snap = await page.evaluate(snapshot);
    if (lastPhase !== null && snap.phase === lastPhase) { await sleep(180); continue; }
    lastPhase = snap.phase;
    const status = snap.texts.find(t => STATUS[view.lang].includes(t.s));
    if (status) seen.push({ phase: snap.phase, status: status.s, focus: snap.focus, bbox: { x: status.x, y: status.y, w: status.w, h: status.h } });
    await sleep(180);
  }
  if (seen.length < 4) { fail(`${view.name}/${entry}: fewer than four mechanism states observed (${seen.length})`); return seen; }
  if (new Set(seen.map(s => s.status)).size < 2) fail(`${view.name}/${entry}: mechanism state text did not change`);
  for (const s of seen) {
    if (!s.focus) { fail(`${view.name}/${entry}: no focus rectangle at phase ${s.phase}`); continue; }
    const f = s.focus, b = s.bbox;
    if (b.x < f.x-4 || b.y < f.y-4 || b.x+b.w > f.x+f.w+4 || b.y+b.h > f.y+f.h+4)
      fail(`${view.name}/${entry}: changing status not inside focus (${s.phase})`);
  }
  return seen;
}

async function drawer(page, view) {
  const before = await page.evaluate(`(() => ({ expanded: document.querySelector('button.deep')?.getAttribute('aria-expanded') }))()`);
  if (before.expanded !== 'false') { fail(`${view.name}: deep not closed before open (${before.expanded})`); }
  await page.evaluate(`document.querySelector('button.deep').click()`);
  await sleep(500);
  const d = await page.evaluate(`(() => {
    const p = document.querySelector('.deep-panel'); const b = document.querySelector('.deep-body');
    const r = b?.getBoundingClientRect();
    const active = document.activeElement;
    const tables = [...document.querySelectorAll('.deep-body table')].map(e => e.scrollWidth - e.clientWidth);
    const katex = [...document.querySelectorAll('.deep-body .katex-display')].map(e => e.scrollWidth - e.clientWidth);
    return { expanded: document.querySelector('button.deep')?.getAttribute('aria-expanded'),
      open: p?.open, focusIn: !!(active && p && p.contains(active)), activeTag: active?.tagName, activeClass: active?.className,
      bodyOverflow: b ? b.scrollWidth - b.clientWidth : null,
      docOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      tableOverflow: tables, katexOverflow: katex, bodyHeight: r?.height, text: b?.textContent.replace(/\\s+/g,' ').trim().slice(0,80),
      captionLines: (() => { const c = document.querySelector('.caption'); if (!c) return null; return Math.round(c.getBoundingClientRect().height / parseFloat(getComputedStyle(c).lineHeight || '20')); })(),
      minSvgFont: Math.min(...[...document.querySelectorAll('.viz svg text')].filter(t => { const cs = getComputedStyle(t); return cs.display !== 'none' && cs.visibility !== 'hidden'; }).map(t => parseFloat(getComputedStyle(t).fontSize) * Math.hypot(t.getScreenCTM().a, t.getScreenCTM().b))) };
  })()`);
  if (d.expanded !== 'true' || !d.open || !d.focusIn || !(d.bodyOverflow <= 1) || !(d.docOverflow <= 1) || d.tableOverflow.some(x => x > 1) || d.katexOverflow.some(x => x > 1) || (view.kind === 'desktop' && (d.captionLines > 3 || d.minSvgFont < 10)))
    fail(`${view.name}: deep drawer failed ${JSON.stringify({ ...d, text: undefined })}`);
  deepStates.push({ name: view.name, ...d, text: undefined });
  await page.evaluate(`document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))`);
  await sleep(300);
  const after = await page.evaluate(`(() => ({ expanded: document.querySelector('button.deep')?.getAttribute('aria-expanded'), focusBack: document.activeElement === document.querySelector('button.deep') }))()`);
  if (after.expanded !== 'false' || !after.focusBack) fail(`${view.name}: drawer did not close/return focus (${JSON.stringify(after)})`);
}

try {
  for (const view of VIEWS) {
    const browser = await launch({ width: view.w, height: view.h });
    try {
      for (const entry of ENTRIES) {
        const page = await browser.tab({ width: view.w, height: view.h, mobile: view.mobile });
        try {
          await entry.open(page);
          await page.evaluate(`localStorage.setItem('lang','${view.lang}')`);
          if (entry.key === 'direct') await page.goto(url(4));
          await sleep(700);
          await waitStep(page, `${view.name}/${entry.key}`);
          const first = await page.evaluate(snapshot);
          const minFs = checkTexts(view, first, entry.key);
          let negative = null;
          if (view.kind === 'phone') {
            const events = first.texts.filter(t => /^(1|2|3|4) ·/.test(t.s));
            if (first.controls.bottom > view.h) fail(`${view.name}/${entry.key}: controls bottom ${first.controls.bottom.toFixed(1)} > ${view.h}`);
            for (const e of events) if (!(e.screen.top >= first.svg.top - 0.5 && e.screen.bottom <= Math.min(first.svg.bottom, view.h) + 0.5))
              fail(`${view.name}/${entry.key}: event not inside svg+viewport: ${e.s} [${e.screen.top.toFixed(1)},${e.screen.bottom.toFixed(1)}] svg [${first.svg.top.toFixed(1)},${first.svg.bottom.toFixed(1)}] view ${view.h}`);
            if (events.length !== 4) fail(`${view.name}/${entry.key}: expected 4 event labels, got ${events.length}`);
            negative = await page.evaluate(`(() => {
              const svg = document.querySelector('.viz svg'); const sb = svg.getBoundingClientRect(); const vb = svg.viewBox.baseVal;
              const visible = (r) => r.top >= sb.top - 0.5 && r.bottom <= Math.min(sb.bottom, ${view.h}) + 0.5;
              const t = document.createElementNS('http://www.w3.org/2000/svg', 'text');
              t.textContent = '1 · OFFSCREEN'; t.setAttribute('x', '16'); t.setAttribute('y', String(vb.height + 500)); t.setAttribute('class', 'label');
              svg.appendChild(t); const r = t.getBoundingClientRect(); const v = visible(r); t.remove();
              return { caught: !v, top: r.top, bottom: r.bottom, svgBottom: sb.bottom };
            })()`);
            if (!negative.caught) fail(`${view.name}/${entry.key}: negative off-screen event not caught`);
          }
          const four = await phaseStates(page, view, entry.key);
          states.push({ name: `${view.name}/${entry.key}`, minFontCss: Number(minFs.toFixed(2)), svg: first.svg,
            caption: first.caption, controls: first.controls, documentHeight: first.doc, counter: first.counter,
            events: first.texts.filter(t => /^(1|2|3|4) ·/.test(t.s)).map(t => ({ s: t.s, screenTop: t.screen.top, screenBottom: t.screen.bottom, insideSvgAndViewport: t.screen.top >= first.svg.top - 0.5 && t.screen.bottom <= Math.min(first.svg.bottom, view.h) + 0.5 })),
            negativeControl: negative ? { ...negative } : null,
            phases: four.map(s => ({ phase: s.phase, status: s.status, focus: s.focus })) });
        } finally { await page.close(); }
      }
      // deep drawer once per view at step 4 direct
      const page = await browser.tab({ width: view.w, height: view.h, mobile: view.mobile });
      try {
        await page.goto(url(4));
        await page.evaluate(`localStorage.setItem('lang','${view.lang}')`);
        await page.goto(url(4));
        await sleep(800);
        await waitStep(page, `${view.name}/drawer`);
        await drawer(page, view);
      } finally { await page.close(); }
    } finally { browser.close(); }
  }
} catch (e) {
  fail(`audit crashed: ${e.message}`);
}

const summary = {
  views: VIEWS.length, runs: states.length, deepDrawers: deepStates.length,
  phoneVertical: states.filter(s => /-(360|390|430)$/.test(s.name.replace(/\/.*/, ''))).length,
  failures: failures.length,
};
writeFileSync(join(out, 'report.json'), JSON.stringify({ base, generatedAt: new Date().toISOString(), summary, states, deepStates, failures }, null, 2) + '\n');
console.log(JSON.stringify(summary));
for (const f of failures) console.log('  - ' + f);
process.exit(failures.length ? 1 : 0);
