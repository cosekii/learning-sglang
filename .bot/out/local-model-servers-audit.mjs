// Local model servers (Voxt Ch. 31): mechanism state, non-text objects, layout, and the deep drawer.
// Views: English desktop, Chinese desktop, Chinese 390 phone. Entries: ?step=N and previous→ArrowRight.
// Every phase of every run is asserted: the lease styles and count, the two start runs, the heartbeat
// resets and timer, the idle timer, and the terminal kill. Negative controls prove each check can fail.
import { mkdirSync, writeFileSync } from 'node:fs';
import { launch, sleep } from '../../scripts/lib/browser.mjs';

const base = (process.env.BASE || 'http://localhost:4388/learning-sglang').replace(/\/$/, '');
const out = '.bot/out/local-model-servers-audit';
mkdirSync(out, { recursive: true });
const chapter = `${base}/voxt/ch/local-model-servers/`;
const FINAL = { 1: 4, 2: 5, 3: 5, 4: 5 };
const views = [
  { name: 'en-1440', lang: 'en', width: 1440, height: 900 },
  { name: 'zh-1440', lang: 'zh', width: 1440, height: 900 },
  { name: 'zh-390', lang: 'zh', width: 390, height: 844, mobile: true },
];
const entries = ['direct', 'previous'];

const readState = `(() => {
  const root = document.querySelector('.viz');
  const svg = root?.querySelector('svg');
  if (!root || !svg) return { missing: true };
  const vb = svg.viewBox.baseVal;
  const visible = (el) => {
    if (!el.textContent.trim() || el.closest('foreignObject')) return false;
    for (let node = el; node && node !== svg; node = node.parentElement) {
      const style = getComputedStyle(node);
      if (style.display === 'none' || style.visibility === 'hidden' || Number(style.opacity) < 0.01) return false;
    }
    return el.getBoundingClientRect().width > 0;
  };
  const texts = [...svg.querySelectorAll('text')].filter(visible).filter((el) => !el.classList.contains('loops'));
  const boxes = texts.map((el) => {
    const b = el.getBBox();
    return { txt: el.textContent.trim().slice(0, 80), l: b.x, t: b.y, r: b.x + b.width, b: b.y + b.height };
  });
  const outside = boxes.filter((b) => b.l < -0.5 || b.r > vb.width + 0.5 || b.t < -0.5 || b.b > vb.height + 0.5);
  const overlaps = [];
  for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) {
    const w = Math.min(boxes[i].r, boxes[j].r) - Math.max(boxes[i].l, boxes[j].l);
    const h = Math.min(boxes[i].b, boxes[j].b) - Math.max(boxes[i].t, boxes[j].t);
    if (w > 0.4 && h > 0.4) overlaps.push({ a: boxes[i].txt, b: boxes[j].txt, w: +w.toFixed(2), h: +h.toFixed(2) });
  }
  const runs = [...svg.querySelectorAll('[data-run]')].map((el) => ({ run: el.getAttribute('data-run'), terminal: el.getAttribute('data-terminal') || '' }));
  const leaseText = svg.querySelector('[data-leases]');
  const active = {};
  for (const el of svg.querySelectorAll('[data-lease]')) active[el.getAttribute('data-lease')] = el.getAttribute('data-active') === '1';
  const timer = {};
  for (const el of svg.querySelectorAll('[data-timer]')) timer[el.getAttribute('data-timer')] = Number(el.getAttribute('data-fill'));
  const tickEls = [...svg.querySelectorAll('[data-tick]')];
  const ticks = tickEls.filter((el) => {
    const cs = getComputedStyle(el);
    return cs.display !== 'none' && cs.visibility !== 'hidden' && Number(cs.opacity) > 0.5 && el.getBoundingClientRect().height > 0;
  }).length;
  const tickCount = tickEls.length;
  let minFont = Infinity;
  for (const el of texts) {
    const ctm = el.getScreenCTM();
    if (!ctm) continue;
    minFont = Math.min(minFont, parseFloat(getComputedStyle(el).fontSize) * Math.hypot(ctm.b, ctm.d));
  }
  return {
    step: Number(root.getAttribute('data-animation-step')),
    phase: Number(root.getAttribute('data-animation-phase')),
    final: Number(root.getAttribute('data-animation-final-phase')),
    lang: document.documentElement.dataset.lang,
    counter: (document.querySelector('.counter')?.textContent ?? '').replace(/\\s+/g, ' ').trim(),
    lines: boxes.map((b) => b.txt), boxes, outside, overlaps,
    runs, leases: leaseText ? Number(leaseText.getAttribute('data-leases')) : null,
    active, timer, ticks, tickCount,
    stallKill: !!svg.querySelector('[data-terminal="stall-kill"]'),
    minFont: Number.isFinite(minFont) ? minFont : null,
  };
})()`;

const near = (a, b, eps = 0.02) => Math.abs(a - b) <= eps;

function mechanismFail(step, phase, st) {
  const out = [];
  if (step === 2) {
    const a = st.runs.find((r) => r.run === 'A');
    const b = st.runs.find((r) => r.run === 'B');
    if (!st.runs.some((r) => r.run === 'setup')) out.push('no setup row');
    if (phase >= 3 && !a) out.push('RUN A missing at phase 3');
    if (phase < 3 && a) out.push('RUN A shown before phase 3');
    if (phase >= 4 && !b) out.push('RUN B missing at phase 4');
    if (phase < 4 && b) out.push('RUN B shown before phase 4');
    if (a && a.terminal !== 'ready') out.push(`RUN A terminal ${a.terminal}`);
    if (b && b.terminal !== 'failed') out.push(`RUN B terminal ${b.terminal}`);
    const hasReady = st.lines.some((l) => /READY|模型就绪/.test(l));
    const hasFailed = st.lines.some((l) => /FAILED|失败/.test(l));
    if (phase < 3 && hasReady) out.push('ready text before phase 3');
    if (phase < 4 && hasFailed) out.push('failed text before phase 4');
    // One panel must never carry both terminal labels.
    if (a && /FAILED/.test(st.lines.join(' ')) && !b) out.push('one panel mixes ready and failed');
  }
  if (step === 3) {
    const wantLeases = phase >= 3 ? 0 : phase >= 2 ? 1 : 2;
    if (st.leases !== wantLeases) out.push(`leases ${st.leases} != ${wantLeases}`);
    const use1 = phase < 2, use2 = phase < 3;
    if (st.active['1'] !== use1) out.push(`use 1 active ${st.active['1']} != ${use1}`);
    if (st.active['2'] !== use2) out.push(`use 2 active ${st.active['2']} != ${use2}`);
    const activeCount = Number(st.active['1']) + Number(st.active['2']);
    if (activeCount !== wantLeases) out.push(`active uses ${activeCount} != leases ${wantLeases}`);
    const has = (ev) => st.runs.some((r) => r.run === ev) || st.lines.some((l) => l.includes(ev));
    if (phase >= 1 && !st.lines.some((l) => /switch|换到/.test(l))) out.push('switch label missing');
    if (phase >= 3 && !st.lines.some((l) => /drain|排空/.test(l))) out.push('drain label missing');
    if (phase >= 4 && !st.lines.some((l) => /ready|就绪/.test(l))) out.push('B ready missing');
  }
  if (step === 4) {
    const idleWant = phase >= 2 ? 1 : phase >= 1 ? 0.5 : 0;
    if (st.timer.idle === undefined || !near(st.timer.idle, idleWant)) out.push(`idle fill ${st.timer.idle} != ${idleWant}`);
    const tickWant = Math.min(phase + 1, 3);
    if (st.ticks !== tickWant) out.push(`visible ticks ${st.ticks} != ${tickWant}`);
    if (st.tickCount !== tickWant) out.push(`rendered ticks ${st.tickCount} != ${tickWant}`);
    const stallWant = phase >= 4 ? 1 : phase >= 3 ? 0.4 : 0;
    if (st.timer.stall === undefined || !near(st.timer.stall, stallWant)) out.push(`stall fill ${st.timer.stall} != ${stallWant}`);
    const killWant = phase >= 4;
    if (st.stallKill !== killWant) out.push(`stall kill ${st.stallKill} != ${killWant}`);
    if (!st.runs.some((r) => r.run === 'idle') || !st.runs.some((r) => r.run === 'stall')) out.push('runs not labelled idle/stall');
  }
  return out;
}

const browser = await launch({ width: 1440, height: 900 });
const runs = [];
const drawers = [];
try {
  for (const view of views) {
    for (const entry of entries) {
      for (let n = 1; n <= 4; n++) {
        if (n === 1 && entry === 'previous') continue; // step 1 has no previous step
        const page = await browser.tab({ width: view.width, height: view.height, mobile: !!view.mobile });
        await page.goto(chapter);
        await page.evaluate(`localStorage.setItem('lang', '${view.lang}')`);
        if (entry === 'direct') await page.goto(`${chapter}?step=${n}`);
        else { await page.goto(`${chapter}?step=${n - 1}`); await sleep(500); await page.press('ArrowRight'); }
        await sleep(300);
        const states = [];
        let last = -1;
        const deadline = Date.now() + 14000;
        while (Date.now() < deadline) {
          let st = await page.evaluate(readState);
          if (st.missing) break;
          if (st.phase !== last) {
            last = st.phase;
            await sleep(300);
            st = await page.evaluate(readState);
            if (!states.some((s) => s.phase === st.phase)) {
              states.push(st);
              if (st.phase === 0 || st.phase === FINAL[n]) writeFileSync(`${out}/${view.name}-${entry}-s${n}-p${st.phase}.png`, await page.screenshot());
              if (st.phase === FINAL[n]) break;
            }
          }
          await sleep(60);
        }
        await page.close();
        const fails = [];
        if (states.length !== FINAL[n] + 1) fails.push(`saw ${states.length} phases, want ${FINAL[n] + 1}`);
        for (const st of states) {
          if (st.step !== n - 1) fails.push(`p${st.phase}: step ${st.step} != ${n - 1}`);
          if (st.final !== FINAL[n]) fails.push(`p${st.phase}: final ${st.final}`);
          const cm = st.counter.match(/^(\d+)\s*\/\s*(\d+)$/);
          if (!cm || Number(cm[1]) !== n) fails.push(`p${st.phase}: counter ${st.counter}`);
          if (view.lang === 'zh' && !/[\u4e00-\u9fff]/.test(st.lines.join(''))) fails.push(`p${st.phase}: not Chinese`);
          fails.push(...mechanismFail(n, st.phase, st).map((f) => `p${st.phase}: ${f}`));
          if (st.outside.length) fails.push(`p${st.phase}: text outside ${JSON.stringify(st.outside)}`);
          if (st.overlaps.length) fails.push(`p${st.phase}: overlap ${JSON.stringify(st.overlaps)}`);
        }
        runs.push({ view: view.name, entry, step: n, phases: states.map((s) => s.phase), fails });
      }
    }
  }
} finally {
  await browser.close();
}

// Drawer matrix: 8 viewports (English/Chinese × 1440/430/390/360) × 4 steps = 32 states.
const drawerViews = [
  { name: 'en-1440', lang: 'en', width: 1440, height: 900 },
  { name: 'zh-1440', lang: 'zh', width: 1440, height: 900 },
  { name: 'en-430', lang: 'en', width: 430, height: 844, mobile: true },
  { name: 'zh-430', lang: 'zh', width: 430, height: 844, mobile: true },
  { name: 'en-390', lang: 'en', width: 390, height: 844, mobile: true },
  { name: 'zh-390', lang: 'zh', width: 390, height: 844, mobile: true },
  { name: 'en-360', lang: 'en', width: 360, height: 800, mobile: true },
  { name: 'zh-360', lang: 'zh', width: 360, height: 800, mobile: true },
];
const browser2 = await launch({ width: 1440, height: 900 });
try {
  for (const view of drawerViews) {
    for (let n = 1; n <= 4; n++) {
      const page = await browser2.tab({ width: view.width, height: view.height, mobile: !!view.mobile });
      await page.goto(chapter);
      await page.evaluate(`localStorage.setItem('lang', '${view.lang}')`);
      await page.goto(`${chapter}?step=${n}`);
      await sleep(500);
      const already = await page.evaluate(`document.querySelector('button.deep')?.getAttribute('aria-expanded')`);
      if (already !== 'true') await page.evaluate(`document.querySelector('button.deep')?.click()`);
      await sleep(400);
      const dr = await page.evaluate(`(() => {
        const body = document.querySelector('.deep-body');
        const panel = document.querySelector('#deep-panel');
        const cap = document.querySelector('.caption');
        const span = cap?.querySelector('span');
        const lh = cap ? parseFloat(getComputedStyle(cap).lineHeight) : 0;
        const lines = span && lh ? Math.round(span.getBoundingClientRect().height / lh) : 0;
        return {
          expanded: document.querySelector('button.deep')?.getAttribute('aria-expanded'),
          panel: !!panel,
          bodyOverflow: body ? body.scrollWidth - body.clientWidth : null,
          pageOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
          captionLines: lines,
          focusInside: !!panel && panel.contains(document.activeElement),
        };
      })()`);
      await page.press('Escape');
      await sleep(250);
      const after = await page.evaluate(`(() => ({
        expanded: document.querySelector('button.deep')?.getAttribute('aria-expanded'),
        focusReturned: document.activeElement === document.querySelector('button.deep'),
      }))()`);
      await page.close();
      const fails = [];
      if (dr.expanded !== 'true') fails.push('drawer not expanded');
      if (!dr.panel) fails.push('no deep panel');
      if (dr.bodyOverflow > 1) fails.push(`body overflow ${dr.bodyOverflow}`);
      if (dr.pageOverflow > 1) fails.push(`page overflow ${dr.pageOverflow}`);
      if (!view.mobile && dr.captionLines > 3) fails.push(`caption ${dr.captionLines} lines`);
      if (!dr.focusInside) fails.push('focus not in the panel');
      if (after.expanded === 'true') fails.push('Escape did not close');
      if (!after.focusReturned) fails.push('focus did not return to the button');
      drawers.push({ view: view.name, step: n, ...dr, ...after, fails });
    }
  }
} finally {
  await browser2.close();
}

// Negative controls: every mechanism check must reject its broken state.
const baseState = (over) => ({ runs: [], leases: 0, active: { 1: false, 2: false }, timer: {}, ticks: 0, tickCount: 0, stallKill: false, lines: [], ...over });
const negativeControls = {
  staleLease: mechanismFail(3, 3, baseState({ leases: 0, active: { 1: true, 2: false }, lines: ['switch to B'] })),
  wrongLeaseCount: mechanismFail(3, 2, baseState({ leases: 2, active: { 1: false, 2: true }, lines: ['switch to B'] })),
  mixedRuns: mechanismFail(2, 4, baseState({ runs: [{ run: 'A', terminal: 'ready' }], lines: ['READY', 'FAILED'] })),
  earlyFailed: mechanismFail(2, 3, baseState({ runs: [{ run: 'setup' }, { run: 'A', terminal: 'ready' }, { run: 'B', terminal: 'failed' }], lines: ['READY', 'FAILED'] })),
  ticksAllAtOnce: mechanismFail(4, 0, baseState({ timer: { idle: 0, stall: 0 }, ticks: 3, tickCount: 3, stallKill: false, runs: [{ run: 'idle' }, { run: 'stall' }], lines: [] })),
  timerNoReset: mechanismFail(4, 0, baseState({ timer: { idle: 0, stall: 0.4 }, ticks: 1, tickCount: 1, stallKill: false, runs: [{ run: 'idle' }, { run: 'stall' }], lines: [] })),
  noKill: mechanismFail(4, 4, baseState({ timer: { idle: 1, stall: 0.4 }, ticks: 3, tickCount: 3, stallKill: false, runs: [{ run: 'idle' }, { run: 'stall' }] })),
  oneRun: mechanismFail(4, 4, baseState({ timer: { idle: 1, stall: 1 }, ticks: 3, tickCount: 3, stallKill: true, runs: [{ run: 'idle' }] })),
};
const controlOk =
  negativeControls.staleLease.length > 0 &&
  negativeControls.wrongLeaseCount.length > 0 &&
  negativeControls.mixedRuns.length > 0 &&
  negativeControls.earlyFailed.length > 0 &&
  negativeControls.ticksAllAtOnce.length > 0 &&
  negativeControls.timerNoReset.length > 0 &&
  negativeControls.noKill.length > 0 &&
  negativeControls.oneRun.length > 0;

const failures = [
  ...runs.flatMap((r) => r.fails.map((f) => `${r.view}/${r.entry}/s${r.step}: ${f}`)),
  ...drawers.flatMap((d) => d.fails.map((f) => `${d.view}/s${d.step} drawer: ${f}`)),
];
if (!controlOk) failures.push('a negative control did not reject its broken state');
writeFileSync(`${out}/report.json`, JSON.stringify({ runs, drawers, negativeControls, failures }, null, 2));
console.log(JSON.stringify({ runs: runs.length, drawers: drawers.length, negativeControls, failures }, null, 2));
if (failures.length) process.exit(1);
