// Voxt 18 (snippets-and-triggers) animation matrix audit.
// Needs a server on 4321 (preview or dev). Run: node .bot/out/voxt18-audit.mjs
// Matrix: 6 steps x {en-desktop, zh-desktop, zh-390} x {direct, previous-step}
// entries (Step 1's previous entry is Ch.17's last step) = 36 entries. Every
// entry is captured at every phase; two PNGs per entry (first and final phase).
// Checks identity (counter, step/phase/final-phase, language, hydration), the
// per-step per-phase mechanism sequence, that .motion-focus stays inside the
// viewBox and contains the marker text of the object changing that phase, no
// text overlap, no SVG text overflow, and >=10 CSS px desktop fonts. A negative
// control freezes every phase to the final state and requires the same checks
// to fail. Exits nonzero when there is any failure.
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { launch, sleep } from '../../scripts/lib/browser.mjs';

const base = (process.env.BASE || 'http://localhost:4321/learning-sglang').replace(/\/$/, '');
const out = process.env.OUT || '.bot/out/voxt18-audit';
if (!process.env.KEEP_OUT) rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
const chapter = `${base}/voxt/ch/snippets-and-triggers/`;
const prevChapter = `${base}/voxt/ch/rewrite-and-translate/`;
const STEPS = process.env.ONLY_STEP ? [Number(process.env.ONLY_STEP)] : [1, 2, 3, 4, 5, 6];
const PHASE_COUNTS = [6, 6, 6, 6, 6, 6];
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
  const focus = f ? { x: +f.getAttribute('x'), y: +f.getAttribute('y'), w: +f.getAttribute('width'), h: +f.getAttribute('height') } : null;
  const focusScreen = f ? (() => { const r = f.getBoundingClientRect(); return { left: r.left, top: r.top, right: r.right, bottom: r.bottom }; })() : null;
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
  const svgRect = svg.getBoundingClientRect();
  const overflow = rects.filter((r) => r.left < svgRect.left - 1 || r.right > svgRect.right + 1).map((r) => r.txt.slice(0, 40));
  return {
    step: root.getAttribute('data-animation-step'),
    phase: Number(root.getAttribute('data-animation-phase')),
    finalPhase: Number(root.getAttribute('data-animation-final-phase')),
    counter: document.querySelector('.counter')?.textContent.trim().replace(/\\s+/g, ' '),
    lang: document.documentElement.dataset.lang,
    W: vb.width, H: vb.height, focus, focusScreen, rects,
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
    1: { must: [['SAVE IT ONCE', '存一次'], ['…']], not: ['SAY IT ALONE', '单独说', 'SAY IT IN A SENTENCE', '混在句子里'] },
    2: { must: [['ruiling@example.com']], not: ['…', 'SAY IT ALONE', '单独说', 'SAY IT IN A SENTENCE', '混在句子里'], count: [{ text: 'ruiling@example.com', min: 2 }] },
    3: { must: [['SAY IT ALONE', '单独说']], not: ['SAY IT IN A SENTENCE', '混在句子里'] },
    4: { must: [['SAY IT IN A SENTENCE', 'IN A SENTENCE', '混在句子里']] },
    5: { must: [['first: what counts', '先看']] },
  },
  2: {
    1: { must: [['checking', '检查中']], not: ['= trigger ✓', '= 暗号 ✓'], exactNot: ['DELIVERED', '交付'] },
    2: { must: [['= trigger ✓', '= 暗号 ✓']], exactNot: ['DELIVERED', '交付'] },
    3: { must: [['ruiling@example.com']], exactAny: [['DELIVERED', '交付']] },
    4: { must: [['CLEAN-UP', '整理']] },
    5: { must: [['HISTORY', '历史']] },
  },
  3: {
    1: { must: [['My linked in.']], not: ['mylinkedin', 'CHINESE FOLDS', '中文也会折叠'] },
    2: { must: [['mylinkedin']], not: ['CHINESE FOLDS', '中文也会折叠', 'EQUAL', '相等'] },
    3: { must: [['CHINESE FOLDS', '中文也会折叠']], not: ['EQUAL', '相等'] },
    4: { must: [['EQUAL', '相等']] },
    5: { must: [['longest', '最长']] },
  },
  4: {
    1: { must: [['1 · LATIN', '1 · 拉丁']], not: ['2 · CHINESE', '2 · 中文'] },
    2: { must: [['2 · CHINESE', '2 · 中文']], not: ['so it takes', '至少'] },
    3: { must: [['so it takes', '至少'], ['4 ≥ 3']], not: ['3 · NEVER', '3 · 不跨'] },
    4: { must: [['3 · NEVER', '3 · 不跨']], not: ['every trigger obeys', '每个暗号都受'] },
    5: { must: [['every trigger obeys', '每个暗号都受']] },
  },
  5: {
    1: { must: [['⟦my email address⟧']], not: ['Send it to'] },
    2: { must: [['Send it to'], ['⟧, please']] },
    3: { must: [['ruiling@example.com']], not: ['⟦'] },
    4: { must: [['ONE THE MODEL WROTE STAYS', '模型自己写的']] },
    5: { must: [['where it meets the text', 'ends trimmed', '相接的地方', '去首尾空格']] },
  },
  6: {
    1: { must: [['my email address → ruiling@…', 'my email → ruiling@…']], not: ['我的邮箱 →', 'MERGE', '合并'] },
    2: { must: [['我的邮箱 → zhao'], ['skipped', '跳过']], not: ['MERGE', '合并'] },
    3: { must: [['MERGE', '合并']], not: ['retrying a dictation', '从历史里重试', '从历史重试'] },
    4: { must: [['retrying a dictation', '从历史里重试', '从历史重试']] },
    5: { must: [['is it kept when the next one covers it', '第 17 章的每个答案']] },
  },
};

const contains = (state, marker) => state.texts.some((t) => t.includes(marker));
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
    for (const c of exp.count ?? []) {
      const n = st.texts.filter((t) => t.includes(c.text)).length;
      if (n < c.min) fail(`${tag(st)}: "${c.text}" appears ${n} times, want >= ${c.min}`);
    }
    for (const m of exp.not ?? []) if (contains(st, m)) fail(`${tag(st)}: still shows "${m}"`);
    for (const m of exp.exact ?? []) if (!st.texts.includes(m)) fail(`${tag(st)}: missing exact "${m}"`);
    for (const group of exp.exactAny ?? []) if (!group.some((m) => st.texts.includes(m))) fail(`${tag(st)}: missing exact one of ${JSON.stringify(group)}`);
    for (const m of exp.exactNot ?? []) if (st.texts.includes(m)) fail(`${tag(st)}: still shows exact "${m}"`);
    // The focus must contain the first expected group that is not general chrome.
    const skip = new Set(['DELIVERED', '交付', 'CLEAN-UP', '整理', 'HISTORY', '历史', 'EQUAL', '相等', 'MERGE', '合并', 'retrying a dictation', '从历史里重试', '从历史重试']);
    const anchor = exp.must.find((group) => !group.every((m) => skip.has(m)));
    if (anchor && !anchor.some((m) => markerInFocus(st, m))) fail(`${tag(st)}: focus does not contain one of ${JSON.stringify(anchor)}`);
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
            const here = await page.evaluate(`location.pathname.includes('snippets-and-triggers')`);
            if (hydrated && here && String(at) === String(s - 1)) { ready = true; break; }
          } catch {}
          await sleep(100);
        }
        if (!ready) failures.push(`${name}: never hydrated with step ${s - 1} and viewBox ${view.wantW}`);
        const states = [];
        let last = -1;
        const deadline = Date.now() + 11000;
        while (Date.now() < deadline) {
          let st = await page.evaluate(readState);
          if (st.missing) { failures.push(`${name}: viz missing`); break; }
          if (st.phase !== last) {
            last = st.phase;
            await sleep(320);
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
// state's texts/rects/focus; the same per-phase checker must fail.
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
      const deadline = Date.now() + 11000;
      while (Date.now() < deadline) {
        const st = await page.evaluate(readState);
        if (st.missing) break;
        if (st.phase !== last) { last = st.phase; await sleep(320); const st2 = await page.evaluate(readState); states.push(st2); }
        if (st.phase === st.finalPhase) break;
        await sleep(120);
      }
      await page.close();
      const final = states[states.length - 1];
      const frozen = states.map((st) => ({ ...st, texts: final.texts, rects: final.rects, focus: final.focus, focusScreen: final.focusScreen }));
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
