// Voxt 02 hotkeys (helper-permissions-hotkeys) animation matrix audit.
// Needs a server on 4321 (dev or preview). Run: node .bot/out/voxt02-hotkeys-audit.mjs
// Matrix: 6 steps x {en-desktop, zh-desktop, zh-390} x {direct, previous-step} = 36 entries.
// Each entry is sampled at every phase of one lap; checks identity (counter,
// step/final-phase, language, hydration), the per-step per-phase mechanism text,
// at least one visible text change between phase 1 and the final phase, no text
// overlap, no SVG text outside its viewBox, and >=10 CSS px desktop text.
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { launch, sleep } from '../../scripts/lib/browser.mjs';

const base = (process.env.BASE || 'http://localhost:4321/learning-sglang').replace(/\/$/, '');
const out = process.env.OUT || '.bot/out/voxt02-hotkeys-audit';
if (!process.env.KEEP_OUT) rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
const chapter = `${base}/voxt/ch/helper-permissions-hotkeys/`;
const prevChapter = `${base}/voxt/ch/one-dictation/`;
const STEPS = process.env.ONLY_STEP ? [Number(process.env.ONLY_STEP)] : [1, 2, 3, 4, 5, 6];
const PHASE_COUNTS = [8, 5, 11, 4, 7, 4];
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
    W: vb.width, H: vb.height,
    texts: texts.map((el) => el.textContent.trim()),
    minFont: sizes.length ? Math.round(Math.min(...sizes) * 1000) / 1000 : null,
    overlaps, overflow,
  };
})()`;

const hydration = (wantW) => `(() => {
  const svg = document.querySelector('figure.viz svg');
  const fill = document.querySelector('.lp-fill');
  if (!svg || !fill) return false;
  return parseFloat(getComputedStyle(fill).animationDuration) > 0 && Math.abs(svg.viewBox.baseVal.width - ${wantW}) < 0.5;
})()`;

// Per-step, per-phase mechanism expectations. Each `must` group passes when any
// alternative is present (English or Chinese, desktop or phone wording).
const EXPECT = {
  1: {
    1: { must: [['SWIFT HELPER']] },
    2: { must: [['ONE JSON MESSAGE', '一条 JSON 消息']], not: ['method=hotkey.event'] },
    3: { must: [['method=hotkey.event']], not: ['binding=transcribe/0'] },
    4: { must: [['binding=transcribe/0']], not: ['phase=trigger'] },
    5: { must: [['phase=trigger']], not: ['Transcribe = dictation', 'Transcribe = 听写'] },
    6: { must: [['GO APP']], not: ['Transcribe = dictation', 'Transcribe = 听写'] },
    7: { must: [['START', '开始'], ['Transcribe = dictation', 'Transcribe = 听写']] },
  },
  2: {
    1: { must: [['IDLE', '空闲'], ['START', '开始'], ['none', '没有']], not: ['RECORDING', '录音中'] },
    2: { must: [['RECORDING', '录音中'], ['STOP', '停止']], not: ['BUSY', '忙'] },
    3: { must: [['BUSY', '忙'], ['waits', '等']], not: ['COMPOSING', '答案还在到'] },
    4: { must: [['COMPOSING', '答案还在到'], ['answer still arriving', '回答还没写完']] },
  },
  3: {
    1: { must: [['ACCESSIBILITY: OFF', '未开启 Accessibility'], ['YOU TAP', '你按一下']] },
    4: { must: [['no key', '看不见']] },
    5: { must: [['0 key messages', '0 条按键消息'], ['Go app: idle', 'Go app：仍空闲']] },
    6: { must: [['ACCESSIBILITY: ON', '已开启 Accessibility']] },
    9: { must: [['key seen', '看见按键']] },
    10: { must: [['1 key message', '1 条按键消息'], ['Go app: START', 'Go app：开始']] },
  },
  4: {
    1: { must: [['MAC CREATES THE TAP', '系统建好监听']], not: ['READ BACK THE GRANTED EVENTS', '读回系统放行的事件'] },
    2: { must: [['READ BACK THE GRANTED EVENTS', '读回系统放行的事件'], ['granted: modifiers only', '只放行修饰键'], ['granted: everything asked', '申请的事件全部放行']], not: ['throw the tap away', '丢掉监听'] },
    3: { must: [['NOT INSTALLED', '未装好'], ['INSTALLED', '装好了'], ['0 key messages', '0 条按键消息'], ['1 key message', '1 条按键消息']] },
  },
  5: {
    1: { must: [['capture.start']] },
    3: { must: [['sound is blocked', '声音被挡住'], ['permission_denied']] },
    6: { must: [['recording starts', '录音开始'], ['sound → helper → Go app', '声音 → helper → Go app']] },
  },
  6: {
    1: { must: [['SPEECH RECOGNITION', '语音识别'], ['speech.recognize']], not: ['SCREEN RECORDING', '屏幕录制'] },
    2: { must: [['SCREEN RECORDING', '屏幕录制'], ['screen.window']], not: ['SYSTEM AUDIO', '系统声音'] },
    3: { must: [['SYSTEM AUDIO', '系统声音'], ['capture.system'], ['status reads 4 permissions', '状态调用读 4 项权限']] },
  },
};

const contains = (state, marker) => state.texts.some((t) => t.includes(marker));

function checkStates(name, s, view, states) {
  if (!states.length) { failures.push(`${name}: no states`); return null; }
  const tag = (st) => `${name}@p${st?.phase}`;
  for (const st of states) {
    if (Number(st.step) !== s - 1) failures.push(`${tag(st)}: step attr ${st.step} != ${s - 1}`);
    if (!st.counter?.startsWith(`0${s} /`)) failures.push(`${tag(st)}: counter "${st.counter}"`);
    if (st.lang !== view.lang) failures.push(`${tag(st)}: lang ${st.lang}`);
    if (st.finalPhase !== PHASE_COUNTS[s - 1] - 1) failures.push(`${tag(st)}: finalPhase ${st.finalPhase} != ${PHASE_COUNTS[s - 1] - 1}`);
    if (view.gateFont && st.minFont !== null && st.minFont < 10) failures.push(`${tag(st)}: minFont ${st.minFont}`);
    if (st.overlaps.length) failures.push(`${tag(st)}: overlaps ${JSON.stringify(st.overlaps.slice(0, 3))}`);
    if (st.overflow.length) failures.push(`${tag(st)}: overflow ${JSON.stringify(st.overflow.slice(0, 3))}`);
  }
  const byPhase = new Map(states.map((st) => [st.phase, st]));
  for (const [p, exp] of Object.entries(EXPECT[s])) {
    const st = byPhase.get(Number(p));
    if (!st) { failures.push(`${name}: phase ${p} never captured`); continue; }
    const hasAny = (group) => group.some((m) => contains(st, m));
    for (const group of exp.must) if (!hasAny(group)) failures.push(`${tag(st)}: missing one of ${JSON.stringify(group)}`);
    for (const m of exp.not ?? []) if (contains(st, m)) failures.push(`${tag(st)}: still shows "${m}"`);
  }
  const final = byPhase.get(PHASE_COUNTS[s - 1] - 1);
  if (!final) { failures.push(`${name}: final phase never captured`); return null; }
  const p1 = byPhase.get(1);
  if (!p1) { failures.push(`${name}: phase 1 never captured`); return null; }
  const a = new Set(p1.texts), z = new Set(final.texts);
  const changed = [...z].filter((x) => !a.has(x)).concat([...a].filter((x) => !z.has(x)));
  if (!changed.length) failures.push(`${name}: no visible text change between p1 and p${final.phase}`);
  return { phases: states.length, changed: changed.length, minFont: Math.min(...states.map((st) => st.minFont ?? 99)) };
}

const browser = await launch({ width: 1440, height: 900 });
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
          await page.goto(`${prevChapter}?step=4`);
          await sleep(1200);
          await page.evaluate(`document.querySelector('.chapter.next')?.click()`);
          await sleep(900);
        } else {
          await page.goto(`${chapter}?step=${s - 1}`);
          await sleep(1200);
          await page.press('ArrowRight');
        }
        let ready = false;
        for (let i = 0; i < 90; i++) {
          try {
            const hydrated = await page.evaluate(hydration(view.wantW));
            const at = await page.evaluate(`document.querySelector('.viz')?.getAttribute('data-animation-step')`);
            if (hydrated && String(at) === String(s - 1)) { ready = true; break; }
          } catch {}
          await sleep(100);
        }
        if (!ready) { failures.push(`${name}: not hydrated or wrong step`); await page.close(); continue; }
        const seen = new Map();
        const want = PHASE_COUNTS[s - 1];
        for (let i = 0; i < 420 && seen.size < want; i++) {
          try {
            const st = await page.evaluate(readState);
            if (!st.missing && Number(st.step) === s - 1 && !seen.has(st.phase)) seen.set(st.phase, st);
          } catch {}
          await sleep(120);
        }
        const states = [...seen.values()].sort((x, y) => x.phase - y.phase);
        const summary = checkStates(name, s, view, states);
        rows.push({ name, phases: states.length, ...summary });
        await page.close();
      }
    }
  }
} finally {
  await browser.close();
}

writeFileSync(`${out}/report.json`, JSON.stringify({ failures, rows, expect: EXPECT }, null, 2));
console.log(`${rows.length} entries checked · ${failures.length} failure(s)`);
if (failures.length) {
  console.log(failures.slice(0, 40).join('\n'));
  process.exitCode = 1;
}
