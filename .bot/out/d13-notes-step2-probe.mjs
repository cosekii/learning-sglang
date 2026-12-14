// Ch.44 notes Step 2: prove (a) History on (default) and CLEAN NOTE are scoped on the stage,
// (b) id/from are glossed, and (c) the retention line appears only in phase 3 (Notes.svelte:181-184,210-213).
// Pinned source: inHistory run.go:577-586, KeepHistory default settings.go:407, keepsRecording run.go:588-596.
import { mkdirSync, writeFileSync } from 'node:fs';
import { launch, sleep } from '../../scripts/lib/browser.mjs';

const base = process.env.BASE || 'http://localhost:4331/learning-sglang/voxt/ch/notes/';
const out = '.bot/out/d13-notes-step2';
mkdirSync(out, { recursive: true });

const configs = [
  { tag: 'en-desktop', lang: 'en', w: 1440, h: 900, mobile: false,
    row: 'History on (default) · 1 row', clean: 'RUN 2 · CLEAN NOTE', gloss: 'clean = recognition succeeded (no failure)', id: "id · note (this note's unique name)",
    from: 'from · Notes (the app it came from)', ret: 'no History row · no recording kept', empty: /History · empty/,
    cap: /By default \(History on\)/, capNote: /A clean note/, aria: /With History on \(the default\)/ },
  { tag: 'zh-desktop', lang: 'zh', w: 1440, h: 900, mobile: false,
    row: '历史默认开着 · 一条', clean: '第 2 次 · 干净的笔记', gloss: '干净 = 识别成功（没有失败）', id: 'id · note（这条笔记唯一的编号）',
    from: 'from · Notes（它来自哪个 app）', ret: '不写历史 · 不留录音', empty: /历史 · 空/,
    cap: /默认历史开着时/, capNote: /干净的笔记/, aria: /历史默认开着/ },
  { tag: 'en-phone', lang: 'en', w: 390, h: 844, mobile: true,
    row: 'History on (default) · 1 row', clean: 'RUN 2 · CLEAN NOTE', gloss: 'clean = recognition succeeded (no failure)', id: "id · note (this note's unique name)",
    from: 'from · Notes (the app it came from)', ret: 'no History row · no recording kept', empty: /History · empty/,
    cap: /By default \(History on\)/, capNote: /A clean note/, aria: /With History on \(the default\)/ },
  { tag: 'zh-phone', lang: 'zh', w: 390, h: 844, mobile: true,
    row: '历史默认开着 · 一条', clean: '第 2 次 · 干净的笔记', gloss: '干净 = 识别成功（没有失败）', id: 'id · note（这条笔记唯一的编号）',
    from: 'from · Notes（它来自哪个 app）', ret: '不写历史 · 不留录音', empty: /历史 · 空/,
    cap: /默认历史开着时/, capNote: /干净的笔记/, aria: /历史默认开着/ },
];

const read = `(() => {
  const viz = document.querySelector('figure.viz');
  const svg = viz && viz.querySelector('svg');
  const caption = document.querySelector('.caption');
  const loops = viz && viz.querySelector('.loops');
  return {
    phase: viz && viz.dataset.animationPhase,
    finalPhase: viz && viz.dataset.animationFinalPhase,
    counter: (document.querySelector('.counter') || {}).textContent,
    hydrated: !!(loops && loops.style.fontSize),
    stage: viz ? viz.innerText : '',
    aria: svg ? svg.getAttribute('aria-label') : '',
    caption: caption ? caption.innerText : '',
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

      const fails = [];
      if (!phase2 || r2.phase !== '2') fails.push('phase 2 not reached');
      if (!phase3 || r3.phase !== r3.finalPhase) fails.push('final phase not reached');
      if (!r2.hydrated) fails.push('not hydrated');
      if (r2.counter !== '02 / 04' || r3.counter !== '02 / 04') fails.push('wrong counter');
      for (const [label, r] of [['p2', r2], ['final', r3]]) {
        for (const key of ['row', 'clean', 'gloss', 'id', 'from']) if (!r.stage.includes(c[key])) fails.push(`${label} missing ${key}`);
        if (c.empty.test(r.stage)) fails.push(`${label} stale empty History`);
      }
      // The retention line is revealed in phase 3 only (Notes.svelte:181-184,210-213).
      if (r2.stage.includes(c.ret)) fails.push('p2 shows retention too early');
      if (!r3.stage.includes(c.ret)) fails.push('final missing retention');
      if (!c.cap.test(r3.caption) || !c.capNote.test(r3.caption)) fails.push('caption not scoped');
      if (!c.aria.test(r3.aria) || !/clean note|CLEAN NOTE|干净的笔记/i.test(r3.aria)) fails.push('aria not scoped');

      results.push({ tag: c.tag, r2: { phase: r2.phase, counter: r2.counter, hydrated: r2.hydrated }, r3: { phase: r3.phase, counter: r3.counter }, fails });
      console.log(`${c.tag} ${fails.length ? 'FAIL ' + fails.join('; ') : 'ok'} p2=${r2.phase} final=${r3.phase}/${r3.finalPhase} counter=${r3.counter} hydrated=${r3.hydrated}`);
    } finally {
      await tab.close();
    }
  }
} finally {
  if (browser) await browser.close();
}
writeFileSync(`${out}/report.json`, JSON.stringify(results, null, 2));
if (results.some((r) => r.fails.length)) process.exitCode = 1;
