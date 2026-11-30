// Voxt 19 (answer-cards-and-sessions) animation matrix audit.
// Needs a server on 4321 (preview or dev). Run: node .bot/out/voxt19-audit.mjs
// Matrix: 6 steps x {en-desktop, zh-desktop, zh-390} x {direct, previous-step}
// entries (Step 1's previous entry is Ch.18's last step) = 36 entries. Every
// entry is captured at every phase; two PNGs per entry (first and final phase).
// Checks identity (counter, step/phase/final-phase, language, hydration), the
// per-step per-phase mechanism text, that the card in Step 2 really moves down
// and back (transform translate Y), that .motion-focus stays inside the viewBox,
// contains the object changing that phase, and its stroke band crosses no text,
// no text overlap, no SVG text overflow, and >=10 CSS px desktop fonts. A
// negative control freezes every phase to the final state and requires the same
// checks to fail. Exits nonzero when there is any failure.
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { launch, sleep } from '../../scripts/lib/browser.mjs';

const base = (process.env.BASE || 'http://localhost:4321/learning-sglang').replace(/\/$/, '');
const out = process.env.OUT || '.bot/out/voxt19-audit';
if (!process.env.KEEP_OUT) rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
const chapter = `${base}/voxt/ch/answer-cards-and-sessions/`;
const prevChapter = `${base}/voxt/ch/snippets-and-triggers/`;
const STEPS = process.env.ONLY_STEP ? [Number(process.env.ONLY_STEP)] : [1, 2, 3, 4, 5, 6];
const PHASE_COUNTS = [7, 6, 6, 9, 5, 6];
const views = [
  { name: 'en-desktop', lang: 'en', width: 1440, height: 900, mobile: false, gateFont: true, wantW: 720 },
  { name: 'zh-desktop', lang: 'zh', width: 1440, height: 900, mobile: false, gateFont: true, wantW: 720 },
  { name: 'zh-390', lang: 'zh', width: 390, height: 844, mobile: true, gateFont: false, wantW: 300 },
];
const failures = [];
const rows = [];

const readState = `(() => {
  const root = document.querySelector('.viz');
  const svg = root?.querySelector('svg');
  if (!root || !svg) return { missing: true };
  const vb = svg.viewBox.baseVal;
  const f = svg.querySelector('.motion-focus');
  const ring = (r, inset) => [r.left + inset, r.top + inset, r.right - inset, r.bottom - inset];
  const focus = f ? { x: +f.getAttribute('x'), y: +f.getAttribute('y'), w: +f.getAttribute('width'), h: +f.getAttribute('height') } : null;
  const focusScreen = f ? (() => { const r = f.getBoundingClientRect(); return { left: r.left, top: r.top, right: r.right, bottom: r.bottom }; })() : null;
  const moving = svg.querySelector('g[style*="translate"]');
  let cardY = null, cardBox = null;
  if (moving) {
    const m = getComputedStyle(moving).transform;
    const nums = m.startsWith('matrix(') ? m.slice(7, -1).split(',').map(Number) : null;
    cardY = nums ? Math.round(nums[5] * 10) / 10 : null;
    const cr = moving.getBoundingClientRect();
    cardBox = { left: cr.left, top: cr.top, right: cr.right, bottom: cr.bottom };
  }
  const texts = [...svg.querySelectorAll('text')].filter((el) => {
    if (!el.textContent.trim()) return false;
    if (/^(loops|循环)$/.test(el.textContent.trim())) return false;
    for (let node = el; node && node !== svg; node = node.parentElement) {
      const style = getComputedStyle(node);
      if (style.display === 'none' || style.visibility === 'hidden') return false;
    }
    return true;
  });
  const sizes = texts.map((el) => {
    const ctm = el.getScreenCTM();
    return ctm ? parseFloat(getComputedStyle(el).fontSize) * Math.hypot(ctm.b, ctm.d) : 0;
  });
  const rects = texts.map((el) => { const r = el.getBoundingClientRect(); return { txt: el.textContent.trim(), left: r.left, top: r.top, right: r.right, bottom: r.bottom }; });
  const overlaps = [];
  for (let i = 0; i < rects.length; i++) for (let j = i + 1; j < rects.length; j++) {
    const a = rects[i], b = rects[j];
    if (Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1)
      overlaps.push([a.txt.slice(0, 30), b.txt.slice(0, 30)]);
  }
  let focusTextHits = [];
  if (focusScreen) {
    const inner = ring(focusScreen, 8);
    for (const r of rects) {
      const inOuter = r.right > focusScreen.left - 1 && r.left < focusScreen.right + 1 && r.bottom > focusScreen.top - 1 && r.top < focusScreen.bottom + 1;
      if (!inOuter) continue;
      const inInner = r.left >= inner[0] && r.top >= inner[1] && r.right <= inner[2] && r.bottom <= inner[3];
      if (!inInner) focusTextHits.push(r.txt.slice(0, 40));
    }
  }
  const svgRect = svg.getBoundingClientRect();
  const overflow = rects.filter((r) => r.left < svgRect.left - 1 || r.right > svgRect.right + 1).map((r) => r.txt.slice(0, 40));
  return {
    step: root.getAttribute('data-animation-step'),
    phase: Number(root.getAttribute('data-animation-phase')),
    finalPhase: Number(root.getAttribute('data-animation-final-phase')),
    counter: document.querySelector('.counter')?.textContent.trim().replace(/\\s+/g, ' '),
    lang: document.documentElement.dataset.lang,
    W: vb.width, H: vb.height, focus, focusScreen, cardY, cardBox, rects, focusTextHits,
    texts: texts.map((el) => el.textContent.trim()),
    minFont: sizes.length ? Math.round(Math.min(...sizes) * 1000) / 1000 : null,
    overlaps, overflow,
  };
})()`;

const hydration = (wantW) => `(() => {
  const svg = document.querySelector('figure.viz svg');
  const fill = document.querySelector('.lp-fill');
  if (!svg || !fill) return false;
  const d = getComputedStyle(fill).animationDuration;
  return parseFloat(d) > 0 && Math.abs(svg.viewBox.baseVal.width - ${wantW}) < 0.5;
})()`;

// Per-step, per-phase mechanism expectations. Each `must` group passes when
// any alternative is present (English or Chinese, desktop or phone wording).
const EXPECT = {
  1: {
    1: { must: [['ANSWER CARD ·', '答案卡 ·']], not: ['result · the answer', '结果 · 答案'] },
    2: { must: [['result · the answer', '结果 · 答案']], not: ['worked on', '加工过', 'turn 1', '第 1 轮'] },
    3: { must: [['worked on', '加工过']], not: ['turn 1', '第 1 轮'] },
    4: { must: [['turn 1', '第 1 轮']], not: ['ITS BUTTONS', '它的按钮'] },
    5: { must: [['ITS BUTTONS', '它的按钮'], ['result (or why)', '结果（或原因）']] },
    6: { must: [['first: a new task', 'a new task covers', '先看', '新任务盖住']] },
  },
  2: {
    1: { must: [['CARD A ·', '卡片 A ·'], ["THE DICTATION'S PLACE", '听写占的位置', 'YOU START A DICTATION', '你开始一次听写']], not: ['it leaves no card', '它没留下卡片'] },
    2: { must: [['it leaves no card', '它没留下卡片']] },
    3: { must: [['CARD A ·', '卡片 A ·'], ['a good answer', '好答案']] },
    4: { must: [['ONLY ONE WAITS', '只留一张']] },
    5: { must: [['One waiter covers', '一张等着的卡', '要同时留住']] },
  },
  3: {
    1: { must: [['ON → EACH REWRITE', '打开 → 每次']] },
    2: { must: [['1 Reply to Ann ✕', '1 Reply… ✕', '1 回复 Ann ✕', '1 回复… ✕'], ['one chip per session', '每个会话一个标签']] },
    3: { must: [['2 New session ✕', '2 New… ✕', '2 新会话 ✕', '2 新… ✕'], ['a press added', '多出会话 2']], not: ['one chip per session', '每个会话一个标签'] },
    4: { must: [['WHAT RUNS WHERE', '什么在哪里跑']] },
    5: { must: [['THE RECORDING PILL', 'THE PILL AND THE MENU BAR', '录音条'], ['✓ 2 New', '✓ 2 新']] },
  },
  4: {
    1: { must: [['SESSION 1 · CURRENT', '会话 1 · 当前']], not: ['SESSION 1 · PARKED', '会话 1 · 收起'] },
    2: { must: [['SESSION 1 · PARKED', '会话 1 · 收起'], ['SESSION 2 · CURRENT', '会话 2 · 当前']] },
    3: { must: [['A SESSION WITHOUT A CARD', '没有卡的会话']] },
    4: { must: [['NO SWITCH WHILE', '这些时刻不切换']] },
    5: { must: [['SESSION 2 · CURRENT', '会话 2 · 当前'], ['still arriving', '还在写']], not: ['AN ANSWER STILL STREAMING', '还在写的回答'] },
    6: { must: [['SESSION 1 · CURRENT', '会话 1 · 当前'], ['SESSION 2 · PARKED', '会话 2 · 收起'], ['AN ANSWER STILL STREAMING', '还在写的回答'], ['keeps writing in the background', '在后台继续写']], not: ['SESSION 2 · CURRENT', '会话 2 · 当前'] },
    7: { must: [['SESSION 2 · PARKED', '会话 2 · 收起'], ['finished', '写完了']], not: ['its answer is still arriving', 'still arriving…', '回答还在写…'] },
    8: { must: [['DELETES THE CURRENT', '删掉当前']] },
  },
  5: {
    1: { must: [['Tuesday reply ✕'], ['MODEL SUMS IT UP', '模型概括它']] },
    2: { must: [['THE ASK, BOUNDED', '请求的边界']] },
    3: { must: [['Ann reply'], ['DOUBLE-CLICK TO RENAME', '双击改名']], not: ['Tuesday reply ✕'] },
    4: { must: [['never replaced', '不会被']] },
  },
  6: {
    1: { must: [['REBUILT · FROM HISTORY', '重建 · 从历史']] },
    2: { must: [['AT START', '启动时'], ['rebuilt card', '重建的卡']] },
    3: { must: [['not resumed', '不续写']], not: ['rebuilt card', '重建的卡'] },
    4: { must: [['DELETED AT ONCE', '立刻删除'], ['history off → gone', '历史关着 → 没了']] },
    5: { must: [['what travels', '什么跟着走']] },
  },
};

const contains = (state, marker) => state.texts.some((t) => t.includes(marker));
const inside = (r, f, pad = 3) => r && f && r.left >= f.left - pad && r.top >= f.top - pad && r.right <= f.right + pad && r.bottom <= f.bottom + pad;
const markerInFocus = (state, marker) => state.rects.some((r) => r.txt.includes(marker)
  && state.focusScreen && r.left >= state.focusScreen.left - 2 && r.right <= state.focusScreen.right + 2
  && r.top >= state.focusScreen.top - 2 && r.bottom <= state.focusScreen.bottom + 2);

function checkStates(name, s, view, states, fail) {
  if (!states.length) { fail(`${name}: no states`); return; }
  const tag = (st) => `${name}@p${st.phase}`;
  for (const st of states) {
    if (Number(st.step) !== s - 1) fail(`${tag(st)}: step attr ${st.step} != ${s - 1}`);
    if (!st.counter?.startsWith(`0${s} /`)) fail(`${tag(st)}: counter "${st.counter}"`);
    if (st.lang !== view.lang) fail(`${tag(st)}: lang ${st.lang}`);
    if (st.finalPhase !== PHASE_COUNTS[s - 1] - 1) fail(`${tag(st)}: finalPhase ${st.finalPhase} != ${PHASE_COUNTS[s - 1] - 1}`);
    if (view.gateFont && st.minFont !== null && st.minFont < 10) fail(`${tag(st)}: minFont ${st.minFont}`);
    if (st.overlaps.length) fail(`${tag(st)}: overlaps ${JSON.stringify(st.overlaps.slice(0, 3))}`);
    if (st.overflow.length) fail(`${tag(st)}: overflow ${JSON.stringify(st.overflow.slice(0, 3))}`);
    if (st.focusTextHits?.length) fail(`${tag(st)}: focus stroke crosses text ${JSON.stringify(st.focusTextHits.slice(0, 3))}`);
    if (!st.focus) fail(`${tag(st)}: no .motion-focus`);
    else if (st.focus.x < 0 || st.focus.y < 0 || st.focus.x + st.focus.w > st.W + 0.5 || st.focus.y + st.focus.h > st.H + 0.5)
      fail(`${tag(st)}: focus outside viewBox ${JSON.stringify(st.focus)} in ${st.W}x${st.H}`);
  }
  const byPhase = new Map(states.map((st) => [st.phase, st]));
  for (let p = 1; p <= PHASE_COUNTS[s - 1] - 1; p++) {
    if (!byPhase.has(p)) { fail(`${name}: phase ${p} never captured`); continue; }
    const st = byPhase.get(p);
    const exp = EXPECT[s][p];
    const hasAny = (group) => group.some((m) => contains(st, m));
    for (const group of exp.must) if (!hasAny(group)) fail(`${tag(st)}: missing one of ${JSON.stringify(group)}`);
    for (const m of exp.not ?? []) if (contains(st, m)) fail(`${tag(st)}: still shows "${m}"`);
    const anchor = exp.must[0];
    if (anchor && !anchor.some((m) => markerInFocus(st, m))) fail(`${tag(st)}: focus does not contain one of ${JSON.stringify(anchor)}`);
  }
  if (s === 2) {
    const y = (p) => byPhase.get(p)?.cardY;
    if (!(Math.abs(y(0)) < 2)) fail(`${name}: card at p0 sits at y=${y(0)}, want 0`);
    if (!(y(1) > 100 && Math.abs(y(1) - y(2)) < 1)) fail(`${name}: card did not move down for p1/p2 (p1=${y(1)}, p2=${y(2)})`);
    if (!(Math.abs(y(3)) < 2)) fail(`${name}: card did not come back at p3 (y=${y(3)})`);
    // The focus must follow the moving card on both travel phases, not sit on
    // the empty slot it left: card bounds and its title both inside the frame.
    for (const p of [1, 3]) {
      const st = byPhase.get(p);
      if (!st) continue;
      if (!inside(st.cardBox, st.focusScreen)) fail(`${tag(st)}: moving card ${JSON.stringify(st.cardBox)} is not inside .motion-focus ${JSON.stringify(st.focusScreen)}`);
      const title = st.rects.find((r) => /CARD A|卡片 A/.test(r.txt));
      if (!title) fail(`${tag(st)}: card title not visible`);
      else if (!inside(title, st.focusScreen)) fail(`${tag(st)}: card title ${JSON.stringify(title)} is not inside .motion-focus`);
    }
  }
  const seen = new Set(states.map((st) => st.phase));
  if (!seen.has(PHASE_COUNTS[s - 1] - 1)) fail(`${name}: final phase never captured`);
  const final = byPhase.get(PHASE_COUNTS[s - 1] - 1) ?? states[states.length - 1];
  const first = byPhase.get(1) ?? states[0];
  const a = new Set(first.texts), z = new Set(final.texts);
  const changed = [...z].filter((x) => !a.has(x)).concat([...a].filter((x) => !z.has(x)));
  if (!changed.length) fail(`${name}: no visible text change between p1 and p${final.phase}`);
  return { first: first.phase, final: final.phase, changed: changed.length, minFont: Math.min(...states.map((st) => st.minFont ?? 99)) };
}

const browser = await launch({ width: 1440, height: 900 });
const keepAlive = setInterval(() => {}, 1000);
try {
  for (const s of STEPS) {
    for (const view of views) {
      for (const entry of ['direct', 'previous']) {
        const name = `${view.name}-${entry}-s${s}`;
        const page = await browser.tab({ width: view.width, height: view.height, mobile: view.mobile });
        await page.goto(chapter);
        await page.evaluate(`localStorage.setItem('lang', '${view.lang}')`);
        if (entry === 'direct') await page.goto(`${chapter}?step=${s}`);
        else if (s === 1) {
          await page.goto(`${prevChapter}?step=6`);
          await sleep(1500);
          await page.evaluate(`document.querySelector('.chapter.next')?.click()`);
          await sleep(900);
        } else {
          await page.goto(`${chapter}?step=${s - 1}`);
          await sleep(1200);
          await page.press('ArrowRight');
        }
        let ready = false;
        for (let i = 0; i < 80; i++) {
          try {
            const hydrated = await page.evaluate(hydration(view.wantW));
            const at = await page.evaluate(`document.querySelector('.viz')?.getAttribute('data-animation-step')`);
            const here = await page.evaluate(`location.pathname.includes('answer-cards-and-sessions')`);
            if (hydrated && here && String(at) === String(s - 1)) { ready = true; break; }
          } catch {}
          await sleep(100);
        }
        if (!ready) failures.push(`${name}: never hydrated with step ${s - 1} and viewBox ${view.wantW}`);
        const states = [];
        let last = -1;
        const deadline = Date.now() + 13000;
        while (Date.now() < deadline) {
          let st = await page.evaluate(readState);
          if (st.missing) { failures.push(`${name}: viz missing`); break; }
          if (st.phase !== last) {
            last = st.phase;
            await sleep(420);
            st = await page.evaluate(readState);
            states.push(st);
            if (states.length === 1 || st.phase === st.finalPhase) {
              writeFileSync(join(out, `${name}-${states.length === 1 ? 'first' : 'final'}.png`), await page.screenshot());
            }
          }
          if (st.phase === st.finalPhase) break;
          await sleep(120);
        }
        await page.close();
        const row = checkStates(name, s, view, states, (f) => failures.push(f));
        if (row) rows.push({ name, phases: states.length, ...row });
      }
    }
  }
} finally {
  clearInterval(keepAlive);
  await browser.close();
}

// Negative control: one entry per step, phase states replaced by the final
// state's texts/rects/focus/cardY; the same per-phase checker must fail.
const frozenCaught = new Set();
const controlFailures = [];
try {
  const browser2 = await launch({ width: 1440, height: 900 });
  const keep2 = setInterval(() => {}, 1000);
  try {
    for (const s of STEPS) {
      const page = await browser2.tab({ width: 1440, height: 900 });
      await page.goto(chapter);
      await page.evaluate(`localStorage.setItem('lang', 'en')`);
      await page.goto(`${chapter}?step=${s}`);
      for (let i = 0; i < 60; i++) {
        const ok = await page.evaluate(hydration(720));
        const at = await page.evaluate(`document.querySelector('.viz')?.getAttribute('data-animation-step')`);
        if (ok && String(at) === String(s - 1)) break;
        await sleep(100);
      }
      const states = [];
      let last = -1;
      const deadline = Date.now() + 13000;
      while (Date.now() < deadline) {
        const st = await page.evaluate(readState);
        if (st.missing) break;
        if (st.phase !== last) { last = st.phase; await sleep(420); const st2 = await page.evaluate(readState); states.push(st2); }
        if (st.phase === st.finalPhase) break;
        await sleep(120);
      }
      await page.close();
      const final = states[states.length - 1];
      const frozen = states.map((st) => ({ ...st, texts: final.texts, rects: final.rects, focus: final.focus, focusScreen: final.focusScreen, cardY: final.cardY }));
      const local = [];
      checkStates(`frozen-step${s}`, s, views[0], frozen, (f) => local.push(f));
      if (local.length) frozenCaught.add(s);
      else controlFailures.push(`negative control step ${s}: frozen series was accepted`);
    }
  } finally {
    clearInterval(keep2);
    await browser2.close();
  }
} catch (e) {
  controlFailures.push(`negative control crashed: ${e.message}`);
}
for (const f of controlFailures) failures.push(f);
for (const s of STEPS) if (!frozenCaught.has(s)) failures.push(`negative control step ${s}: not caught`);

writeFileSync(join(out, 'report.json'), JSON.stringify({ rows, failures, frozenCaught: [...frozenCaught] }, null, 2));
console.log(`entries: ${rows.length}, states: ${rows.reduce((n, r) => n + r.phases, 0)}, failures: ${failures.length}, frozen control caught: ${[...frozenCaught].join(',')}`);
for (const f of failures) console.log(`FAIL ${f}`);
console.log(`min desktop font: ${Math.min(...rows.filter((r) => !r.name.includes('390')).map((r) => r.minFont))}`);
process.exitCode = failures.length ? 1 : 0;
