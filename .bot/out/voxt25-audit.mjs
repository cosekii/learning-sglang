// Voxt 25 Step 4: every phase's mechanism state, the highlight target, and the zip geometry.
// Views: English desktop, Chinese desktop, Chinese 390 phone. Entries: ?step=4 and step 3 → ArrowRight.
// For each run it captures phases 0..5 and checks: language/step/final identity, the localized
// untick label, folder-before-files order, and that `.motion-focus` contains the object it points at
// (page card, unticked row, alias+consent, Pack, zip panel, never-list).
import { mkdirSync, writeFileSync } from 'node:fs';
import { launch, sleep } from '../../scripts/lib/browser.mjs';

const base = (process.env.BASE || 'http://localhost:4388/learning-sglang').replace(/\/$/, '');
const out = '.bot/out/voxt25-audit';
mkdirSync(out, { recursive: true });
const chapter = `${base}/voxt/ch/dictation-collection/`;
const FINAL = 5;
const views = [
  { name: 'en-1440', lang: 'en', width: 1440, height: 900 },
  { name: 'zh-1440', lang: 'zh', width: 1440, height: 900 },
  { name: 'zh-390', lang: 'zh', width: 390, height: 844, mobile: true },
];
const entries = ['direct', 'previous'];

// The drawn `.motion-focus` is the frame's (x-4, y-4, w+8, h+8).
const FRAMES = {
  desktop: [
    { x: 16, y: 76, w: 388, h: 388 },   // page card
    { x: 32, y: 194, w: 356, h: 78 },   // unticked row 2
    { x: 16, y: 358, w: 388, h: 66 },   // alias + consent
    { x: 32, y: 422, w: 158, h: 46 },   // Pack
    { x: 416, y: 76, w: 288, h: 334 },  // zip panel (y 80..406)
    { x: 16, y: 448, w: 688, h: 70 },   // never-list
  ],
  phone: [
    { x: 11, y: 60, w: 278, h: 388 },
    { x: 11, y: 170, w: 278, h: 86 },
    { x: 11, y: 334, w: 278, h: 70 },
    { x: 11, y: 400, w: 278, h: 46 },
    { x: 11, y: 456, w: 278, h: 328 },  // zip panel (y 460..780)
    { x: 11, y: 770, w: 278, h: 72 },
  ],
};
const ZIP_BOTTOM = { desktop: 406, phone: 780 };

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
  const f = svg.querySelector('.motion-focus');
  const focus = f ? { x: +f.getAttribute('x'), y: +f.getAttribute('y'), w: +f.getAttribute('width'), h: +f.getAttribute('height') } : null;
  return {
    step: Number(root.getAttribute('data-animation-step')),
    phase: Number(root.getAttribute('data-animation-phase')),
    final: Number(root.getAttribute('data-animation-final-phase')),
    lang: document.documentElement.dataset.lang,
    counter: (document.querySelector('.counter')?.textContent ?? '').replace(/\\s+/g, ' ').trim(),
    W: vb.width, H: vb.height,
    lines: boxes.map((b) => b.txt), boxes, outside, focus,
  };
})()`;

const near = (a, b) => Math.abs(a - b) <= 0.5;
const boxOf = (st, pred) => {
  const hits = st.boxes.filter((b) => pred(b.txt));
  if (!hits.length) return null;
  return hits.reduce((u, b) => ({ l: Math.min(u.l, b.l), t: Math.min(u.t, b.t), r: Math.max(u.r, b.r), b: Math.max(u.b, b.b) }), hits[0]);
};
const contains = (f, b) => f && b && f.x <= b.l + 0.5 && f.y <= b.t + 0.5 && f.x + f.w >= b.r - 0.5 && f.y + f.h >= b.b - 0.5;
const isZipText = (s) => /^(ZIP →|voxt-history-|audio\/<id>\.wav|entries\.jsonl|manifest\.json|16 kHz mono PCM|one line per item|consent · counts · settings|SHA-256|entries:|settings:|scene prompts)/.test(s);

function overlaps(boxes) {
  const hits = [];
  for (let i = 0; i < boxes.length; i++) {
    for (let j = i + 1; j < boxes.length; j++) {
      const w = Math.min(boxes[i].r, boxes[j].r) - Math.max(boxes[i].l, boxes[j].l);
      const h = Math.min(boxes[i].b, boxes[j].b) - Math.max(boxes[i].t, boxes[j].t);
      if (w > 0.4 && h > 0.4) hits.push({ a: boxes[i].txt, b: boxes[j].txt, w: +w.toFixed(2), h: +h.toFixed(2) });
    }
  }
  return hits;
}

const labels = (lang, mobile) => {
  const zh = lang === 'zh';
  return {
    untick: mobile ? (zh ? '没选' : 'left out') : (zh ? '没选 · 不进 zip' : 'left out · not packed'),
    pack: zh ? '打包 · 选 2 条' : 'Pack · 2 selected',
    never: zh ? 'ZIP 里永远没有' : 'NEVER IN THE ZIP',
    folder: zh ? 'voxt-history-<代号>-<时间>/' : 'voxt-history-<alias>-<time>/',
    page: zh ? '本机页面 · 127.0.0.1' : 'LOCAL PAGE · 127.0.0.1',
  };
};

function geometryFail(lang, phase, st) {
  const key = st.W < 400 ? 'phone' : 'desktop';
  const want = FRAMES[key][phase];
  const f = st.focus;
  if (!f) return [`phase ${phase}: no .motion-focus`];
  const out = [];
  if (!near(f.x, want.x) || !near(f.y, want.y) || !near(f.w, want.w) || !near(f.h, want.h)) {
    out.push(`phase ${phase}: focus ${JSON.stringify(f)} != ${JSON.stringify(want)}`);
  }
  if (phase === 4) {
    const zip = boxOf(st, isZipText);
    if (!zip) out.push('phase 4: no zip text');
    else if (!contains(f, zip)) out.push(`phase 4: focus does not contain the zip text ${JSON.stringify(zip)}`);
    if (f.y + f.h < ZIP_BOTTOM[key]) out.push(`phase 4: focus bottom ${f.y + f.h} < zip bottom ${ZIP_BOTTOM[key]}`);
  }
  return out;
}

function phaseFail(lang, phase, st) {
  const L = labels(lang, st.W < 400);
  const out = [];
  const has = (s) => st.lines.includes(s);
  const title = lang === 'zh' ? '挑一挑，打包，送出' : 'PICK, PACK, SEND';
  if (!has(title)) out.push(`title missing (${title})`);
  if (st.outside.length) out.push(`text outside the stage: ${JSON.stringify(st.outside)}`);
  const ov = overlaps(st.boxes);
  if (ov.length) out.push(`overlapping text: ${JSON.stringify(ov)}`);
  if (phase < 4 && st.lines.some((s) => s.includes('voxt-history-'))) out.push(`phase ${phase}: folder shown before phase 4`);
  if (phase === 0) {
    const pack3 = lang === 'zh' ? '打包 · 选 3 条' : 'Pack · 3 selected';
    if (!has(pack3)) out.push(`phase 0: ${pack3} missing`);
    if (has(L.untick)) out.push('phase 0: already unticked');
    if (!contains(st.focus, boxOf(st, (s) => s === L.page))) out.push('phase 0: focus does not contain the page label');
  }
  if (phase === 1) {
    if (!has(L.untick)) out.push('phase 1: unticked row label missing');
    else if (!contains(st.focus, boxOf(st, (s) => s === L.untick))) out.push('phase 1: focus does not contain the unticked row');
  }
  if (phase === 2) {
    if (!has('ljx')) out.push('phase 2: alias missing');
    if (!st.lines.some((s) => s.startsWith('I agree') || s.startsWith('我同意'))) out.push('phase 2: consent missing');
    const consent = boxOf(st, (s) => s === 'ljx' || s.startsWith('I agree') || s.startsWith('我同意'));
    if (!contains(st.focus, consent)) out.push('phase 2: focus does not contain alias+consent');
  }
  if (phase === 3) {
    if (!has(L.pack)) out.push('phase 3: Pack count missing');
    else if (!contains(st.focus, boxOf(st, (s) => s === L.pack))) out.push('phase 3: focus does not contain Pack');
  }
  if (phase === 4) {
    const folder = st.lines.indexOf(L.folder);
    const audioI = st.lines.indexOf('audio/<id>.wav');
    const entriesI = st.lines.indexOf('entries.jsonl');
    const manifestI = st.lines.indexOf('manifest.json');
    if (folder < 0) out.push('phase 4: folder line missing');
    else if (!(folder < audioI && audioI < entriesI && entriesI < manifestI)) {
      out.push(`phase 4: order folder(${folder}) < audio(${audioI}) < entries(${entriesI}) < manifest(${manifestI}) fails`);
    }
    if (!st.lines.some((s) => s.startsWith('settings:') || s.startsWith('设置：'))) out.push('phase 4: settings line missing');
  }
  if (phase === 5) {
    if (!has(L.never)) out.push('phase 5: never-list missing');
    else if (!contains(st.focus, boxOf(st, (s) => s === L.never))) out.push('phase 5: focus does not contain never-list');
  }
  return out;
}

const browser = await launch({ width: 1440, height: 900 });
const runs = [];
try {
  for (const view of views) {
    for (const entry of entries) {
      const page = await browser.tab({ width: view.width, height: view.height, mobile: !!view.mobile });
      await page.goto(chapter);
      await page.evaluate(`localStorage.setItem('lang', '${view.lang}')`);
      if (entry === 'direct') await page.goto(`${chapter}?step=4`);
      else { await page.goto(`${chapter}?step=3`); await sleep(500); await page.press('ArrowRight'); }
      await sleep(300);
      const states = [];
      let last = -1;
      const deadline = Date.now() + 14000;
      while (Date.now() < deadline) {
        let st = await page.evaluate(readState);
        if (st.missing) break;
        if (st.phase !== last) {
          last = st.phase;
          await sleep(320);
          st = await page.evaluate(readState);
          if (!states.some((s) => s.phase === st.phase)) {
            states.push(st);
            writeFileSync(`${out}/${view.name}-${entry}-p${st.phase}.png`, await page.screenshot());
            if (st.phase === FINAL) break;
          }
        }
        await sleep(70);
      }
      await page.close();
      const fails = [];
      if (states.length !== FINAL + 1) fails.push(`saw ${states.length} phases, want ${FINAL + 1}`);
      for (const st of states) {
        if (st.step !== 3) fails.push(`p${st.phase}: step ${st.step} != 3`);
        if (st.final !== FINAL) fails.push(`p${st.phase}: final ${st.final} != ${FINAL}`);
        const cm = st.counter.match(/^(\d+)\s*\/\s*(\d+)$/);
        if (!cm || Number(cm[1]) !== 4 || Number(cm[2]) !== 4) fails.push(`p${st.phase}: counter ${st.counter}`);
        if (view.lang === 'zh' && !/[一-龥]/.test(st.lines.join(''))) fails.push(`p${st.phase}: not Chinese`);
        if (view.lang === 'en' && /voxt-history-<代号>/.test(st.lines.join(''))) fails.push(`p${st.phase}: Chinese placeholder in English`);
        fails.push(...phaseFail(view.lang, st.phase, st));
        fails.push(...geometryFail(view.lang, st.phase, st));
      }
      runs.push({ view: view.name, entry, phases: states.map((s) => s.phase), fails });
    }
  }
} finally {
  await browser.close();
}

// Negative controls: each restored/added check must reject the broken condition.
const mk = (phase, over) => ({
  W: 720, H: 560, phase, lines: [], boxes: [], outside: [], focus: { x: 416, y: 76, w: 288, h: 334 }, ...over,
});
const negativeControls = {
  staleDesktopFocus: geometryFail('en', 4, mk(4, { focus: { x: 416, y: 76, w: 288, h: 308 } })),
  stalePhoneFocus: geometryFail('en', 4, mk(4, { W: 300, focus: { x: 11, y: 456, w: 278, h: 248 } })),
  missingTitle: phaseFail('en', 0, mk(0, { lines: ['LOCAL PAGE · 127.0.0.1', 'Pack · 3 selected'] })),
  earlyPack2: phaseFail('en', 0, mk(0, { lines: ['PICK, PACK, SEND', 'LOCAL PAGE · 127.0.0.1', 'Pack · 2 selected'] })),
  earlyFolder: phaseFail('en', 0, mk(0, { lines: ['PICK, PACK, SEND', 'LOCAL PAGE · 127.0.0.1', 'Pack · 3 selected', 'voxt-history-<alias>-<time>/'] })),
  overlap: (() => ({
    hits: overlaps([{ txt: 'a', l: 0, t: 0, r: 10, b: 10 }, { txt: 'b', l: 5, t: 5, r: 15, b: 15 }]),
  }))(),
  outside: [{ txt: 'wide', l: 700, t: 0, r: 760, b: 12 }],
};
negativeControls.outsideDetected = mk(0, { outside: negativeControls.outside }).outside.length;
const negativeControl = {
  staleDesktopFocus: negativeControls.staleDesktopFocus,
  stalePhoneFocus: negativeControls.stalePhoneFocus,
  missingTitle: negativeControls.missingTitle,
  earlyPack2: negativeControls.earlyPack2,
  earlyFolder: negativeControls.earlyFolder,
  overlap: negativeControls.overlap.hits,
  outside: negativeControls.outsideDetected,
};
const controlOk =
  negativeControl.staleDesktopFocus.length > 0 &&
  negativeControl.stalePhoneFocus.length > 0 &&
  negativeControl.missingTitle.some((f) => f.includes('title missing')) &&
  negativeControl.earlyPack2.some((f) => f.includes('Pack · 3 selected')) &&
  negativeControl.earlyFolder.some((f) => f.includes('folder shown before phase 4')) &&
  negativeControl.overlap.length > 0 &&
  negativeControl.outside > 0;

const failures = runs.flatMap((r) => r.fails.map((f) => `${r.view}/${r.entry}: ${f}`));
if (!controlOk) failures.push('a negative control did not reject its broken condition');
writeFileSync(`${out}/report.json`, JSON.stringify({ runs, negativeControl, failures }, null, 2));
console.log(JSON.stringify({ runs: runs.length, phases: runs.map((r) => r.phases.length), negativeControl, failures }, null, 2));
if (failures.length) process.exit(1);
