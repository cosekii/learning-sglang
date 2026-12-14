// Ch.44 notes Step 2: prove the History condition and the clean-note definition are on-stage,
// in the foreground colour, in the caption and ARIA; the gloss and the retention reveal sit in
// the right phases. NEG=… removes one definition (or greys it) and must fail.
// Pinned source: inHistory run.go:577-586, KeepHistory default settings.go:407, keepsRecording run.go:588-596.
import { mkdirSync, writeFileSync } from 'node:fs';
import { launch, sleep } from '../../scripts/lib/browser.mjs';

const base = process.env.BASE || 'http://localhost:4331/learning-sglang/voxt/ch/notes/';
const out = '.bot/out/d13-notes-step2';
mkdirSync(out, { recursive: true });
const FG = 'rgb(28, 27, 25)';   // --fg #1c1b19
const MUT = 'rgb(122, 119, 111)';
const NEG = process.env.NEG || '';

const configs = [
  { tag: 'en-desktop', lang: 'en', w: 1440, h: 900, mobile: false,
    row: 'History (past dictations) · 1 row', clean: 'RUN 2 · CLEAN NOTE',
    run1: 'RUN 1 · DICTATION (NOT A NOTE)', sub: 'History is on by default',
    gloss1: 'clean = speech-to-text did not fail', gloss2: 'the words may still be wrong',
    id: "id · note (this note's unique name)", from: 'from · Notes (the app it came from)',
    ret: 'History · no row · no recording kept', empty: /History · empty/,
    capDef: '(speech-to-text did not fail)', ariaDef: 'speech-to-text did not fail' },
  { tag: 'zh-desktop', lang: 'zh', w: 1440, h: 900, mobile: false,
    row: '历史（过去的听写）· 一条', clean: '第 2 次 · 干净的笔记',
    run1: '第 1 次 · 听写（不是笔记）', sub: '历史默认开着',
    gloss1: '干净 = 语音识别没有失败', gloss2: '文字仍可能不对',
    id: 'id · note（这条笔记唯一的编号）', from: 'from · Notes（它来自哪个 app）',
    ret: '不写历史 · 不留录音', empty: /历史 · 空/,
    capDef: '（语音识别没有失败）', ariaDef: '语音识别没有失败' },
  { tag: 'en-phone', lang: 'en', w: 390, h: 844, mobile: true,
    row: 'History (past dictations) · 1 row', clean: 'RUN 2 · CLEAN NOTE',
    run1: 'RUN 1 · DICTATION (NOT A NOTE)', sub: 'History is on by default',
    gloss1: 'clean = speech-to-text did not fail', gloss2: 'the words may still be wrong',
    id: "id · note (this note's unique name)", from: 'from · Notes (the app it came from)',
    ret: 'History · no row · no recording kept', empty: /History · empty/,
    capDef: '(speech-to-text did not fail)', ariaDef: 'speech-to-text did not fail' },
  { tag: 'zh-phone', lang: 'zh', w: 390, h: 844, mobile: true,
    row: '历史（过去的听写）· 一条', clean: '第 2 次 · 干净的笔记',
    run1: '第 1 次 · 听写（不是笔记）', sub: '历史默认开着',
    gloss1: '干净 = 语音识别没有失败', gloss2: '文字仍可能不对',
    id: 'id · note（这条笔记唯一的编号）', from: 'from · Notes（它来自哪个 app）',
    ret: '不写历史 · 不留录音', empty: /历史 · 空/,
    capDef: '（语音识别没有失败）', ariaDef: '语音识别没有失败' },
];

const read = `(() => {
  const viz = document.querySelector('figure.viz');
  const canvas = viz && viz.querySelector('.canvas');
  const svg = viz && viz.querySelector('svg');
  const caption = document.querySelector('.caption');
  const loops = viz && viz.querySelector('.loops');
  return {
    phase: viz && viz.dataset.animationPhase,
    finalPhase: viz && viz.dataset.animationFinalPhase,
    counter: (document.querySelector('.counter') || {}).textContent,
    hydrated: !!(loops && loops.style.fontSize),
    stage: canvas ? canvas.innerText : '',
    caption: caption ? caption.innerText : '',
    aria: svg ? svg.getAttribute('aria-label') : '',
    nodes: svg ? [...svg.querySelectorAll('text')].map((t) => ({ t: t.textContent, f: getComputedStyle(t).fill })) : [],
  };
})()`;

async function waitPhase(tab, n, timeout = 12000) {
  const start = Date.now();
  while (Date.now() - start < timeout) {
    const p = await tab.evaluate(`document.querySelector('figure.viz')?.dataset.animationPhase`);
    if (String(p) === String(n)) return true;
    await sleep(70);
  }
  return false;
}

function tamper(c, r) {
  if (NEG === 'caption') r.caption = r.caption.replace(c.capDef, '');
  if (NEG === 'aria') r.aria = r.aria.replaceAll(c.ariaDef, 'zzz');
  if (NEG === 'gloss') r.stage = r.stage.replace(c.gloss1, '').replace(c.gloss2, '');
  if (NEG === 'history-color') for (const n of r.nodes) if (n.t === c.row) n.f = MUT;
  if (NEG === 'gloss-color') for (const n of r.nodes) if (n.t === c.gloss1 || n.t === c.gloss2) n.f = MUT;
}

function check(c, r, label) {
  const fails = [];
  for (const key of ['row', 'run1', 'sub', 'clean', 'gloss1', 'gloss2', 'id', 'from']) if (!r.stage.includes(c[key])) fails.push(`${label} stage missing ${key}`);
  if (c.empty.test(r.stage)) fails.push(`${label} stale empty History`);
  if (!r.caption.includes(c.capDef)) fails.push(`${label} caption missing definition`);
  if (!r.aria.includes(c.ariaDef)) fails.push(`${label} aria missing definition`);
  for (const key of ['gloss1', 'gloss2', 'row']) {
    const node = r.nodes.find((n) => n.t === c[key]);
    if (!node) fails.push(`${label} no node for ${key}`);
    else if (node.f !== FG) fails.push(`${label} ${key} fill ${node.f} != ${FG}`);
  }
  return fails;
}

const results = [];
let browser;
try {
  browser = await launch({ port: 9333 });
  for (const c of configs) {
    const tab = await browser.tab({ width: c.w, height: c.h, mobile: c.mobile });
    try {
      await tab.goto(base);
      await tab.evaluate(`localStorage.setItem('lang', ${JSON.stringify(c.lang)})`);
      await tab.goto(base + '?step=2');
      const phase2 = await waitPhase(tab, 2);
      const r2 = await tab.evaluate(read);
      writeFileSync(`${out}/${c.tag}-s2-p2.png`, await tab.screenshot());
      const phase3 = await waitPhase(tab, 3);
      const r3 = await tab.evaluate(read);
      writeFileSync(`${out}/${c.tag}-s2-final.png`, await tab.screenshot());
      tamper(c, r2); tamper(c, r3);

      const fails = [];
      if (!phase2 || String(r2.phase) !== '2') fails.push('phase 2 not reached');
      if (!phase3 || String(r3.phase) !== String(r3.finalPhase)) fails.push('final phase not reached');
      for (const [label, r] of [['p2', r2], ['final', r3]]) {
        if (!r.hydrated) fails.push(`${label} not hydrated`);
        if (r.counter !== '02 / 04') fails.push(`${label} counter ${JSON.stringify(r.counter)}`);
        fails.push(...check(c, r, label));
      }
      // The retention line is revealed in phase 3 only.
      if (r2.stage.includes(c.ret)) fails.push('p2 shows retention too early');
      if (!r3.stage.includes(c.ret)) fails.push('final missing retention');

      results.push({ tag: c.tag, neg: NEG || 'none', phase2: r2.phase, final: r3.phase, counter: r3.counter, fails });
      console.log(`${c.tag} ${fails.length ? 'FAIL ' + fails.join('; ') : 'ok'} p2=${r2.phase} final=${r3.phase}/${r3.finalPhase} counter=${r3.counter} neg=${NEG || 'none'}`);
    } finally {
      await tab.close();
    }
  }
} finally {
  if (browser) await browser.close();
}
writeFileSync(`${out}/report.json`, JSON.stringify(results, null, 2));
if (results.some((r) => r.fails.length)) process.exitCode = 1;
