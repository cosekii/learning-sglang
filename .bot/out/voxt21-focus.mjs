// Voxt-30 / Ch.21 focus-stroke probe: every phase of every step, English and Chinese,
// desktop and three phone widths. It asserts the requested step and every expected phase,
// and fails when any state is missing.
import { mkdirSync, writeFileSync } from 'node:fs';
import { launch, sleep } from '../../scripts/lib/browser.mjs';

const base = (process.env.BASE || 'http://localhost:4321/learning-sglang').replace(/\/$/, '');
const out = '.bot/out/voxt21-focus';
mkdirSync(out, { recursive: true });
const chapter = `${base}/voxt/ch/bring-the-previous-voxt/`;
const PHASE_COUNTS = [4, 5, 6, 5, 6, 4];
const EXPECTED = 8 * PHASE_COUNTS.reduce((a, b) => a + b, 0);
// Every step's every phase: the text its focus frame must contain (en and zh).
const TARGETS = {
  1: {
    en: [
      { t: 'IN APPLICATIONS', c: 'label' },
      { t: 'VOXT 1.x', c: 'label' },
      { t: 'VOXT 2', c: 'label' },
      { t: 'WHAT REPLACE DOES', c: 'label' },
    ],
    zh: [
      { t: '「应用程序」里', c: 'label' },
      { t: 'VOXT 1.x', c: 'label' },
      { t: 'VOXT 2', c: 'label' },
      { t: '「替换」做了什么', c: 'label' },
    ],
  },
  2: {
    en: [
      { t: 'SETUP GUIDE', c: 'label' },
      { t: 'PANEL', c: 'label' },
      { t: 'CONSENT', c: 'label' },
      { t: 'READ-ONLY', c: 'label' },
      { t: 'what comes over', c: 'cut' },
    ],
    zh: [
      { t: '设置引导', c: 'label' },
      { t: '面板', c: 'label' },
      { t: '选择就是同意', c: 'label' },
      { t: '只读', c: 'label' },
      { t: '什么搬过来', c: 'cut' },
    ],
  },
  3: {
    en: [
      { t: 'THREE SHELVES', c: 'label' },
      { t: 'DICTIONARY', c: 'label' },
      { t: 'HISTORY', c: 'label' },
      { t: 'MEETINGS', c: 'label' },
      { t: 'THE SECOND IMPORT', c: 'label' },
      { t: 'what is outside these', c: 'cut' },
    ],
    zh: [
      { t: '三个架子', c: 'label' },
      { t: '词典', c: 'label' },
      { t: '历史', c: 'label' },
      { t: '会议', c: 'label' },
      { t: '第二次导入', c: 'label' },
      { t: '架子之外', c: 'cut' },
    ],
  },
  4: {
    en: [
      { t: 'THE OLD MODEL FOLDER', c: 'label' },
      { t: 'CHECK EACH FILE', c: 'label' },
      { t: 'THE LINK', c: 'label' },
      { t: 'A FILE THAT', c: 'label' },
      { t: 'going back', c: 'cut' },
    ],
    zh: [
      { t: '旧的模型文件夹', c: 'label' },
      { t: '逐个文件核对', c: 'label' },
      { t: '这个链接', c: 'label' },
      { t: '对不上的文件', c: 'label' },
      { t: '钥匙、权限', c: 'cut' },
    ],
  },
  5: {
    en: [
      { t: 'API KEY', c: 'label' },
      { t: 'API KEY', c: 'label' },
      { t: 'PERMISSIONS', c: 'label' },
      { t: 'GOING BACK', c: 'label' },
      { t: 'ANOTHER MAC', c: 'label' },
      { t: 'imported', c: 'cut' },
    ],
    zh: [
      { t: 'API KEY', c: 'label' },
      { t: 'API KEY', c: 'label' },
      { t: '权限', c: 'label' },
      { t: '回头路', c: 'label' },
      { t: '另一台 Mac', c: 'label' },
      { t: '已导入', c: 'cut' },
    ],
  },
  6: {
    en: [
      { t: 'FOUR PARTS', c: 'label' },
      { t: '1–6', c: 'detail' },
      { t: '12–16', c: 'detail' },
      { t: 'Ch. 1', c: 'cut' },
    ],
    zh: [
      { t: '四个部分', c: 'label' },
      { t: '1–6', c: 'detail' },
      { t: '12–16', c: 'detail' },
      { t: '第 1 章', c: 'cut' },
    ],
  },
};
const views = [
  { name: 'en-1440', lang: 'en', width: 1440, height: 900 },
  { name: 'zh-1440', lang: 'zh', width: 1440, height: 900 },
  { name: 'en-430', lang: 'en', width: 430, height: 844, mobile: true },
  { name: 'zh-430', lang: 'zh', width: 430, height: 844, mobile: true },
  { name: 'en-390', lang: 'en', width: 390, height: 844, mobile: true },
  { name: 'zh-390', lang: 'zh', width: 390, height: 844, mobile: true },
  { name: 'en-360', lang: 'en', width: 360, height: 800, mobile: true },
  { name: 'zh-360', lang: 'zh', width: 360, height: 800, mobile: true },
];

const readState = `(() => {
  const root = document.querySelector('.viz');
  const svg = root?.querySelector('svg');
  if (!root || !svg) return { missing: true };
  const vb = svg.viewBox.baseVal;
  const f = svg.querySelector('.motion-focus');
  const texts = [...svg.querySelectorAll('text')].filter((el) => {
    if (!el.textContent.trim()) return false;
    if (/^(loops|循环)$/.test(el.textContent.trim())) return false;
    for (let node = el; node && node !== svg; node = node.parentElement) {
      const style = getComputedStyle(node);
      if (style.display === 'none' || style.visibility === 'hidden' || Number(style.opacity) < 0.01) return false;
    }
    return el.getBoundingClientRect().width > 0;
  });
  return {
    step: root.getAttribute('data-animation-step'),
    phase: Number(root.getAttribute('data-animation-phase')),
    finalPhase: Number(root.getAttribute('data-animation-final-phase')),
    lang: document.documentElement.dataset.lang,
    W: vb.width, H: vb.height,
    focusAttr: f ? { x: +f.getAttribute('x'), y: +f.getAttribute('y'), w: +f.getAttribute('width'), h: +f.getAttribute('height') } : null,
    rects: texts.map((el) => { const b = el.getBBox(); return { txt: el.textContent.trim().slice(0, 70), cls: el.getAttribute('class') || '', l: b.x, t: b.y, r: b.x + b.width, b: b.y + b.height }; }),
    minFont: Math.min(...texts.map((el) => {
      const ctm = el.getScreenCTM();
      return ctm ? parseFloat(getComputedStyle(el).fontSize) * Math.hypot(ctm.b, ctm.d) : 99;
    })),
  };
})()`;

function crossings(st) {
  if (!st.focusAttr) return [];
  const half = 1.5;
  const f = st.focusAttr;
  const outer = { left: f.x - half, top: f.y - half, right: f.x + f.w + half, bottom: f.y + f.h + half };
  const inner = { left: f.x + half, top: f.y + half, right: f.x + f.w - half, bottom: f.y + f.h - half };
  const hits = [];
  for (const r of st.rects) {
    if (r.r <= outer.left || r.l >= outer.right || r.b <= outer.top || r.t >= outer.bottom) continue;
    const insideHole = r.l >= inner.left && r.r <= inner.right && r.t >= inner.top && r.b <= inner.bottom;
    if (!insideHole) hits.push(`${r.txt} [${r.l.toFixed(1)},${r.t.toFixed(1)},${r.r.toFixed(1)},${r.b.toFixed(1)}]`);
  }
  return hits;
}

// The focus frame must move to the phase's target, not just avoid collisions.
function targetCheck(st, step, phase) {
  const spec = TARGETS[step]?.[st.lang]?.[phase];
  if (!spec) return null;
  const target = spec.t;
  if (!st.focusAttr) return { target, ok: false, reason: 'no focus frame' };
  const half = 1.5;
  const f = st.focusAttr;
  const hole = { left: f.x + half, top: f.y + half, right: f.x + f.w - half, bottom: f.y + f.h - half };
  const found = st.rects.filter((r) => r.txt.includes(target) && (!spec.c || r.cls.split(/\s+/).includes(spec.c)));
  if (!found.length) return { target, ok: false, reason: 'target text not found' };
  const r = found[0];
  const inside = r.l >= hole.left && r.r <= hole.right && r.t >= hole.top && r.b <= hole.bottom;
  return {
    target,
    ok: inside,
    reason: inside
      ? 'contained'
      : `bbox [${r.l.toFixed(1)},${r.t.toFixed(1)},${r.r.toFixed(1)},${r.b.toFixed(1)}] outside hole [${hole.left.toFixed(1)},${hole.top.toFixed(1)},${hole.right.toFixed(1)},${hole.bottom.toFixed(1)}]`,
  };
}

const browser = await launch({ width: 1440, height: 900 });
const keepAlive = setInterval(() => {}, 1000);
const states = [];
const missing = [];
try {
  for (const view of views) {
    const page = await browser.tab({ width: view.width, height: view.height, mobile: !!view.mobile });
    try {
      await page.goto(chapter);
      await page.evaluate(`localStorage.setItem('lang', '${view.lang}')`);
      for (let step = 1; step <= PHASE_COUNTS.length; step++) {
        await page.goto(`${chapter}?step=${step}`);
        for (let phase = 0; phase < PHASE_COUNTS[step - 1]; phase++) {
          let captured = null;
          const deadline = Date.now() + 45000;
          while (Date.now() < deadline) {
            const id = await page.evaluate(`(() => { const r = document.querySelector('.viz'); return r ? [r.getAttribute('data-animation-step'), Number(r.getAttribute('data-animation-phase'))] : null; })()`);
            if (id && id[0] === String(step - 1) && id[1] === phase) {
              await sleep(430);
              const st = await page.evaluate(readState);
              if (!st.missing && st.step === String(step - 1) && st.phase === phase) { captured = st; break; }
            }
            await sleep(70);
          }
          if (!captured) { missing.push(`${view.name} step ${step} phase ${phase}`); continue; }
          states.push({ view: view.name, step, phase, hits: crossings(captured), target: targetCheck(captured, step, phase), focusAttr: captured.focusAttr, minFont: captured.minFont });
        }
      }
    } finally {
      await page.close();
    }
  }
} finally {
  clearInterval(keepAlive);
  await browser.close();
}

const bad = states.filter((st) => st.hits.length);
const gated = bad;
const targetFailures = states
  .filter((st) => st.target && !st.target.ok)
  .map((st) => ({ view: st.view, step: st.step, phase: st.phase, target: st.target.target, reason: st.target.reason, frame: st.focusAttr }));
const nullTargets = states
  .filter((st) => !st.target)
  .map((st) => ({ view: st.view, step: st.step, phase: st.phase }));
const report = {
  stateCount: states.length,
  expected: EXPECTED,
  missing,
  targetFailures,
  nullTargetCount: nullTargets.length,
  nullTargets,
  gatedCrossingCount: gated.length,
  openCrossingCount: bad.length - gated.length,
  crossingCount: bad.length,
  crossingStates: bad.map((st) => ({ view: st.view, step: st.step, phase: st.phase, frame: st.focusAttr, hits: st.hits })),
  minFont: states.length ? Math.min(...states.map((st) => st.minFont)) : null,
};
writeFileSync(`${out}/report.json`, JSON.stringify({ ...report, states }, null, 2));
console.log(JSON.stringify({ ...report, states: undefined }, null, 2));
if (missing.length || states.length !== EXPECTED || targetFailures.length || nullTargets.length || gated.length) process.exit(1);
