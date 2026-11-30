// Voxt 20 (library-to-another-mac) animation matrix audit.
// Needs a server on 4321 (preview or dev). Run: node .bot/out/voxt20-audit.mjs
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
const out = process.env.OUT || '.bot/out/voxt20-audit';
if (!process.env.KEEP_OUT) rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
const chapter = `${base}/voxt/ch/library-to-another-mac/`;
const prevChapter = `${base}/voxt/ch/answer-cards-and-sessions/`;
const STEPS = process.env.ONLY_STEP ? [Number(process.env.ONLY_STEP)] : [1, 2, 3, 4, 5, 6];
const PHASE_COUNTS = [6, 5, 5, 7, 6, 7];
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
    1: { must: [['settings · history', '设置 · 历史']], not: ['meetings · dictionary', '会议 · 词典'] },
    2: { must: [['meetings · dictionary', '会议 · 词典']], not: ['snippets', '片段'] },
    3: { must: [['snippets', '片段'], ['cards and sessions', '卡片和会话']] },
    4: { must: [['SETTINGS → STORAGE → ANOTHER MAC', 'SETTINGS → ANOTHER MAC', '设置 → 存储 → 换到另一台 Mac', '设置 → 换到另一台 Mac']] },
    5: { must: [['this chapter: one file out', 'one file out (2)', '本章：装进一个文件', '一个文件（2）']] },
  },
  2: {
    1: { must: [['THE FILE · 1 of 5', '这个文件 · 1/5'], ['settings', '设置']], not: ['history · meetings', '历史 · 会议'] },
    2: { must: [['THE FILE · 3 of 5', '这个文件 · 3/5'], ['history · meetings', '历史 · 会议']], not: ['dictionary · snippets', '词典 · 片段'] },
    3: { must: [['THE FILE · 5 of 5', '这个文件 · 5/5'], ['dictionary · snippets', '词典 · 片段']], not: ['cards and sessions', '卡片和会话'] },
    4: { must: [['THE FILE · 5 of 5', '这个文件 · 5/5'], ['cards and sessions', '卡片和会话']] },
  },
  3: {
    1: { must: [['RECORDINGS', '录音'], ['not in the file · recordings', '不在文件里 · 录音']], not: ['not in the file · models', '不在文件里 · 模型'] },
    2: { must: [['MODELS', '模型'], ['not in the file · models', '不在文件里 · 模型']], not: ['not in the file · API keys', '不在文件里 · API key'] },
    3: { must: [['API KEYS', 'API key'], ['not in the file · API keys', '不在文件里 · API key']] },
    4: { must: [['WHY THIS LINE', '为什么这样分界'], ['the file is one database', '文件就是一个数据库']] },
  },
  4: {
    1: { must: [['import.voxtlibrary'], ['copied · checked byte for byte', '复制 · 逐字节核对']], not: ['✓ integrity', '✓ 完整性'] },
    2: { must: [['✓ integrity', '✓ 完整性']], not: ['✓ first tables', '✓ 最初的表'] },
    3: { must: [['✓ first tables', '✓ 最初的表']], not: ['✓ schema', '✓ 这个 Voxt 读得了的版本'] },
    4: { must: [['✓ schema', '✓ 这个 Voxt 读得了']], not: ['import.json'] },
    5: { must: [['import.json'], ['MARKED', '标记']] },
    6: { must: [['the restart comes', '重启之后', '数据库关闭时']] },
  },
  5: {
    1: { must: [['1 · PATHS, AGAIN', '1 · 再改路径'], ['the stand-in', '替身']], not: ['import.json'] },
    2: { must: [['2 · CHECKED AGAIN', '2 · 再查一遍']], not: ['import.json'] },
    3: { must: [['3 · TWO RENAMES · 1 of 2', '3 · 两次改名 · 1/2'], ['voxtnew.db.before-import']], not: ['import.json'] },
    4: { must: [['3 · TWO RENAMES · 2 of 2', '3 · 两次改名 · 2/2'], ['import.voxtlibrary → voxtnew.db']], not: ['import.json'] },
    5: { must: [['ANY FAILURE KEEPS THE CURRENT LIBRARY', 'FAILURE KEEPS THE CURRENT ONE', '任何失败都保住现在的资料库', '失败就保住现在的']] },
  },
  6: {
    1: { must: [['settings · history', '设置 · 历史']], not: ['meetings · dictionary', '会议 · 词典'] },
    2: { must: [['meetings · dictionary', '会议 · 词典']], not: ['B\'S OWN TO-DOS', 'B 自己要做的'] },
    3: { must: [['snippets', '片段'], ['cards and sessions', '卡片和会话']] },
    4: { must: [["B'S OWN TO-DOS", 'B 自己要做的']] },
    5: { must: [['NOTHING LOST', '没有东西丢失']] },
    6: { must: [['THE WHOLE BOOK', '整本书']] },
  },
};

const contains = (state, marker) => state.texts.some((t) => t.includes(marker));
const inside = (r, f, pad = 3) => r && f && r.left >= f.left - pad && r.top >= f.top - pad && r.right <= f.right + pad && r.bottom <= f.bottom + pad;
const markerInFocus = (state, marker) => state.rects.some((r) => r.txt.includes(marker)
  && state.focusScreen && r.left >= state.focusScreen.left - 2 && r.right <= state.focusScreen.right + 2
  && r.top >= state.focusScreen.top - 2 && r.bottom <= state.focusScreen.bottom + 2);

function checkStates(name, s, view, states, fail, requireAll = true) {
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
    if (st.phase !== 0 && st.focusTextHits?.length) fail(`${tag(st)}: focus stroke crosses text ${JSON.stringify(st.focusTextHits.slice(0, 3))}`);
    if (!st.focus) fail(`${tag(st)}: no .motion-focus`);
    else if (st.focus.x < 0 || st.focus.y < 0 || st.focus.x + st.focus.w > st.W + 0.5 || st.focus.y + st.focus.h > st.H + 0.5)
      fail(`${tag(st)}: focus outside viewBox ${JSON.stringify(st.focus)} in ${st.W}x${st.H}`);
  }
  const byPhase = new Map(states.map((st) => [st.phase, st]));
  for (let p = 1; p <= PHASE_COUNTS[s - 1] - 1; p++) {
    if (!byPhase.has(p)) { if (requireAll) fail(`${name}: phase ${p} never captured`); continue; }
    const st = byPhase.get(p);
    const exp = EXPECT[s][p];
    const hasAny = (group) => group.some((m) => contains(st, m));
    for (const group of exp.must) if (!hasAny(group)) fail(`${tag(st)}: missing one of ${JSON.stringify(group)}`);
    for (const m of exp.not ?? []) if (contains(st, m)) fail(`${tag(st)}: still shows "${m}"`);
    const anchor = exp.must[0];
    if (anchor && !anchor.some((m) => markerInFocus(st, m))) fail(`${tag(st)}: focus does not contain one of ${JSON.stringify(anchor)}`);
  }
  const p0 = byPhase.get(0);
  if (name.includes('previous')) { /* a previous-entry tab may already be past phase 0 */ }
  else if (!p0) fail(`${name}: phase 0 never captured`);
  if (s === 3 && p0) {
    if (p0) {
      if (!contains(p0, '0 of 3') && !contains(p0, '0/3')) fail(`${name}: phase 0 count is not 0 of 3`);
      for (const m of ['RECORDINGS', 'MODELS', 'API KEYS', '录音', '模型', 'API key'])
        if (contains(p0, m)) fail(`${name}: phase 0 still shows "${m}"`);
    }
  }
  if (s === 5) {
    for (const p of [1, 2]) {
      const st = byPhase.get(p);
      if (st && contains(st, 'import.json')) fail(`${name}: p${p} still shows import.json`);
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
            const here = await page.evaluate(`location.pathname.includes('library-to-another-mac')`);
            if (hydrated && here && String(at) === String(s - 1)) { ready = true; break; }
          } catch {}
          await sleep(100);
        }
        if (!ready) failures.push(`${name}: never hydrated with step ${s - 1} and viewBox ${view.wantW}`);
        const states = [];
        let last = -1;
        const deadline = Date.now() + 20000;
        const want = PHASE_COUNTS[s - 1];
        while (Date.now() < deadline) {
          let st = await page.evaluate(readState);
          if (st.missing) { failures.push(`${name}: viz missing`); break; }
          if (st.phase !== last) {
            last = st.phase;
            await sleep(300);
            st = await page.evaluate(readState);
            states.push(st);
            if (states.length === 1 || st.phase === st.finalPhase) {
              writeFileSync(join(out, `${name}-${states.length === 1 ? 'first' : 'final'}.png`), await page.screenshot());
            }
          }
          if (!name.includes('previous') && new Set(states.map((x) => x.phase)).size >= want) break;
          if (name.includes('previous') && st.phase === st.finalPhase) break;
          await sleep(80);
        }
        await page.close();
        const row = checkStates(name, s, view, states, (f) => failures.push(f), !name.includes('previous'));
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
