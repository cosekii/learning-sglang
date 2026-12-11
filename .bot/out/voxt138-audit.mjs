// Voxt-138: Step 4 cuts the WAV into chunks (hard-cut example: 0–40 s and
// 39–60 s, half-open [100, 160)), and Step 5 swaps the live lines for the
// chunks' final lines, including the empty-set rule. Needs the dev server up.
//   node .bot/out/voxt138-audit.mjs
//   NEGATIVE=1 node .bot/out/voxt138-audit.mjs
//   BREAK=chunkcount|overlap|mincap|sample node .bot/out/voxt138-audit.mjs
//
// Matrix: en/zh desktop + zh 360/390/430, direct and previous entry, all four
// phases of both steps. Also asserts the phone vertical budget, the deep drawer
// focus trap and return, and the deep/MDX arithmetic.
import { mkdirSync, writeFileSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { launch, sleep } from '../../scripts/lib/browser.mjs';

const NEGATIVE = process.env.NEGATIVE === '1';
const BREAK = process.env.BREAK || '';
const base = (process.env.BASE || 'http://localhost:4323/learning-sglang').replace(/\/$/, '');
const out = process.env.OUT || (BREAK ? `.bot/out/voxt138-audit-${BREAK}` : NEGATIVE ? '.bot/out/voxt138-audit-negative' : '.bot/out/voxt138-audit');
const chapter = `${base}/voxt/ch/meeting-live-and-final/`;
const CHUNK_START = 100;
const CHUNK_END = 160;
const CAP = 40;
const failures = [];
const rows = [];
const deepRows = [];
mkdirSync(out, { recursive: true });

const enDeep = readFileSync('src/deep/voxt-meeting-live-and-final.en.md', 'utf8');
const zhDeep = readFileSync('src/deep/voxt-meeting-live-and-final.zh.md', 'utf8');
const enMdx = readFileSync('src/pages/voxt/ch/meeting-live-and-final.mdx', 'utf8');
const zhMdx = enMdx;
const want = (s, re) => (re.test(s) ? null : failures.push(`missing ${re} in deep/MDX`));
want(enDeep, /0–40 s` and `39–60 s`/);
want(enDeep, /hard-cut branch/);
want(enDeep, /1 s \+ 2 × 120 ms = 1\.24 s/);
want(enDeep, /2 × 120 ms = 240 ms/);
want(enDeep, /not part of this chunk/);
want(enDeep, /may begin at `End` or later/);
want(enDeep, /Worked numbers behind the stage/);
want(enDeep, /not drawn/);
want(zhDeep, /0–40 秒` 和 `39–60 秒/);
want(zhDeep, /硬切分支/);
want(zhDeep, /1 秒 \+ 2 × 120 毫秒 = 1\.24 秒/);
want(zhDeep, /2 × 120 毫秒 = 240 毫秒/);
want(zhDeep, /不属于这一块/);
want(zhDeep, /可以从 `End` 或更晚开始/);
want(zhDeep, /舞台背后的算式/);
want(zhDeep, /没有画出来/);
want(enMdx, /39–60 s/);
want(enMdx, /1 s \+ 2 × 120 ms = 1\.24 s/);
want(zhMdx, /39–60 秒/);
want(zhMdx, /1 秒 \+ 2 × 120 毫秒 = 1\.24 秒/);
if (/belongs to the next chunk/.test(enDeep) || /属于下一块/.test(zhDeep)) failures.push('deep still says End belongs to the next chunk');

const views = [
  { name: 'en-desktop', lang: 'en', width: 1440, height: 900, mobile: false },
  { name: 'zh-desktop', lang: 'zh', width: 1440, height: 900, mobile: false },
  { name: 'zh-360', lang: 'zh', width: 360, height: 844, mobile: true },
  { name: 'zh-390', lang: 'zh', width: 390, height: 844, mobile: true },
  { name: 'zh-430', lang: 'zh', width: 430, height: 844, mobile: true },
];
const scenes = [
  { step: 4, index: 3, phases: 4, name: 'chunks' },
  { step: 5, index: 4, phases: 4, name: 'replace' },
];

const readState = `(() => {
  const r = (el) => { if (!el) return null; const b = el.getBoundingClientRect(); return { top: Math.round(b.top), bottom: Math.round(b.bottom), h: Math.round(b.height), left: Math.round(b.left), right: Math.round(b.right) }; };
  const root = document.querySelector('.viz');
  const svg = root?.querySelector('svg');
  if (!root || !svg) return { missing: true };
  const texts = [...svg.querySelectorAll('text')].filter((el) => {
    if (!el.textContent.trim()) return false;
    for (let node = el; node && node !== svg; node = node.parentElement) {
      const style = getComputedStyle(node);
      if (style.display === 'none' || style.visibility === 'hidden') return false;
    }
    return true;
  });
  const sizes = texts.filter((el) => !/^(loops|循环)$/.test(el.textContent.trim())).map((el) => {
    const ctm = el.getScreenCTM();
    return ctm ? parseFloat(getComputedStyle(el).fontSize) * Math.hypot(ctm.b, ctm.d) : 0;
  });
  const boxes = texts.map((el) => ({ el, rect: el.getBoundingClientRect() }));
  const overlaps = [];
  for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) {
    const a = boxes[i].rect, b = boxes[j].rect;
    if (Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1)
      overlaps.push([boxes[i].el.textContent.trim().slice(0, 30), boxes[j].el.textContent.trim().slice(0, 30)]);
  }
  const svgRect = svg.getBoundingClientRect();
  const overflow = boxes.filter(({ rect }) => rect.left < svgRect.left - 1 || rect.right > svgRect.right + 1)
    .map(({ el }) => el.textContent.trim().slice(0, 40));
  const foc = document.querySelector('.motion-focus');
  const focus = foc ? { x: +foc.getAttribute('x'), y: +foc.getAttribute('y'), w: +foc.getAttribute('width'), h: +foc.getAttribute('height') } : null;
  const roles = [...svg.querySelectorAll('[data-role]')].map((el) => {
    const b = el.getBBox();
    return { role: el.getAttribute('data-role'), x: b.x, y: b.y, w: b.width, h: b.height, text: el.textContent.trim().slice(0, 90) };
  });
  return {
    step: root.getAttribute('data-animation-step'),
    phase: root.getAttribute('data-animation-phase'),
    minFont: sizes.length ? Math.round(Math.min(...sizes) * 1000) / 1000 : null,
    overlaps, overflow, focus, roles,
    aria: svg.getAttribute('aria-label') || '',
    texts: texts.map((el) => el.textContent.trim().replace(/\\s+/g, ' ')),
    svg: r(svg), caption: r(document.querySelector('.caption')), controls: r(document.querySelector('.controls')),
    docW: Math.round(document.documentElement.scrollWidth), docH: Math.round(document.documentElement.scrollHeight), winW: window.innerWidth, winH: window.innerHeight,
  };
})()`;

const attrStep = `(() => document.querySelector('.viz')?.getAttribute('data-animation-step'))()`;
const attrPhase = `(() => document.querySelector('.viz')?.getAttribute('data-animation-phase'))()`;
const waitFor = async (page, expr, want, timeout = 20000) => {
  const t0 = Date.now();
  while (Date.now() - t0 < timeout) { if (String(await page.evaluate(expr)) === String(want)) return true; await sleep(40); }
  return false;
};
const openStep = async (page, view, entry, step) => {
  await page.goto(chapter);
  await page.evaluate(`localStorage.setItem('lang', '${view.lang}')`);
  if (entry === 'direct') await page.goto(`${chapter}?step=${step}`);
  else { await page.goto(`${chapter}?step=${step - 1}`); await sleep(1200); await page.press('ArrowRight'); }
};
const byRole = (st, role) => (st.roles || []).filter((r) => r.role === role);
const has = (st, s) => (st.texts || []).some((t) => t.includes(s));

const browser = await launch({ width: 1440, height: 900 });
const keepAlive = setInterval(() => {}, 1000);
try {
  for (const view of views) {
    for (const entry of ['direct', 'previous']) {
      const name = `${view.name}-${entry}`;
      const page = await browser.tab({ width: view.width, height: view.height, mobile: view.mobile });
      for (const scene of scenes) {
        await openStep(page, view, entry, scene.step);
        if (!(await waitFor(page, attrStep, String(scene.index)))) failures.push(`${name} s${scene.step}: not hydrated`);
        if (!(await waitFor(page, attrPhase, '0'))) failures.push(`${name} s${scene.step}: never reached phase 0`);
        const phases = {};
        for (let ph = 0; ph < scene.phases; ph++) {
          if (!(await waitFor(page, attrPhase, String(ph)))) { failures.push(`${name} s${scene.step}: never reached phase ${ph}`); break; }
          phases[ph] = await page.evaluate(readState);
          if (ph === 2 || ph === scene.phases - 1) writeFileSync(join(out, `s${scene.step}-${name}-p${ph}.png`), await page.screenshot());
        }
        const zh = view.lang === 'zh';
        const T = {
          capDefault: zh ? '默认' : 'default',
          min: BREAK === 'mincap' ? '50' : '40',
          hard: zh ? '硬切' : 'hard cut',
          start39: '39',
          sample: BREAK === 'sample' ? `[${CHUNK_START}, ${CHUNK_END - 10})` : `[${CHUNK_START}, ${CHUNK_END})`,
          half: zh ? '不属于这一块' : 'not in this chunk',
          empty: zh ? '空集合' : 'empty set',
          final: 'hi everyone',
          count: zh ? (view.mobile ? '4 出 · 3 进' : '4 行出 · 3 行进') : '4 lines out · 3 lines in',
        };
        if (NEGATIVE) for (const k of Object.keys(T)) T[k] = `bogus-${k}`;
        const p = phases;
        if (scene.step === 4) {
          if (!p[0]) failures.push(`${name} s4: no phase 0`);
          else {
            if (byRole(p[0], 'plan-chunk').length) failures.push(`${name} s4 p0: chunks already visible`);
            if (byRole(p[0], 'zoom-chunk').length) failures.push(`${name} s4 p0: zoom already visible`);
          }
          if (!p[1]) failures.push(`${name} s4: no phase 1`);
          else {
            const wantN = BREAK === 'chunkcount' ? 2 : 1;
            if (byRole(p[1], 'plan-chunk').length !== wantN) failures.push(`${name} s4 p1: expected ${wantN} chunk(s), got ${byRole(p[1], 'plan-chunk').length}`);
            if (byRole(p[1], 'plan-cap').length !== 1) failures.push(`${name} s4 p1: missing plan-cap`);
            if (!has(p[1], '60')) failures.push(`${name} s4 p1: no 60 s limit`);
          }
          if (!p[2]) failures.push(`${name} s4: no phase 2`);
          else {
            const chunks = byRole(p[2], 'plan-chunk');
            const wantN = BREAK === 'chunkcount' ? 3 : 2;
            if (chunks.length !== wantN) failures.push(`${name} s4 p2: expected ${wantN} chunks, got ${chunks.length}`);
            if (chunks.length === 2) {
              const overlap = chunks[0].x + chunks[0].w - chunks[1].x;
              const axis = view.mobile ? 260 : 600;
              const wantOverlap = axis / 60;
              if (BREAK === 'overlap' ? Math.abs(overlap - wantOverlap) <= 1 : Math.abs(overlap - wantOverlap) > 1)
                failures.push(`${name} s4 p2: planned-span overlap ${overlap.toFixed(2)}px, expected ${wantOverlap.toFixed(2)}px (1 s)`);
            }
            const note = byRole(p[2], 'cap-note')[0];
            if (!note || !note.text.includes('min(') || !note.text.includes(T.min)) failures.push(`${name} s4 p2: cap note lacks min(60, ${T.min})`);
            if (!has(p[2], T.hard) || !has(p[2], T.start39)) failures.push(`${name} s4 p2: not marked as a hard cut starting at 39 s`);
            if (!has(p[2], '0–40')) failures.push(`${name} s4 p2: missing 0–40 s`);
            if (has(p[2], '40–60') || !has(p[2], '39–60')) failures.push(`${name} s4 p2: span is not 39–60 s`);
          }
          if (!p[3]) failures.push(`${name} s4: no phase 3`);
          else {
            const zoom = byRole(p[3], 'zoom-chunk');
            if (zoom.length !== 1) failures.push(`${name} s4 p3: missing sample zoom`);
            else {
              const scale = view.mobile ? 1.3 : 3;
              const wantW = (CHUNK_END - CHUNK_START) * scale + (BREAK === 'sample' ? 20 : 0);
              if (Math.abs(zoom[0].w - wantW) > 1) failures.push(`${name} s4 p3: zoom width ${zoom[0].w}, expected ${wantW}`);
            }
            if (!has(p[3], T.sample)) failures.push(`${name} s4 p3: sample label is not ${T.sample}`);
            if (!has(p[3], T.half)) failures.push(`${name} s4 p3: half-open explanation missing`);
          }
          if (p[0] && byRole(p[0], 'before').length !== 0) failures.push(`${name} s4 p0: store panel leaked into the chunk step`);
        } else {
          if (!p[0]) failures.push(`${name} s5: no phase 0`);
          else if (byRole(p[0], 'count').length) failures.push(`${name} s5 p0: count already visible`);
          if (!p[1]) failures.push(`${name} s5: no phase 1`);
          else if (!has(p[1], zh ? '这些块' : 'THE CHUNKS')) failures.push(`${name} s5 p1: chunk strip missing`);
          if (!p[2]) failures.push(`${name} s5: no phase 2`);
          else {
            if (!has(p[2], T.final)) failures.push(`${name} s5 p2: final lines missing`);
            if (byRole(p[2], 'count').length) failures.push(`${name} s5 p2: count before the swap completes`);
          }
          if (!p[3]) failures.push(`${name} s5: no phase 3`);
          else {
            const count = byRole(p[3], 'count');
            if (count.length !== 1 || !count[0].text.includes(T.count)) failures.push(`${name} s5 p3: missing 4/3 count`);
            if (!has(p[3], T.empty)) failures.push(`${name} s5 p3: empty-set rule missing`);
          }
        }
        const insideFocus = (ph, role) => {
          const rs = byRole(ph, role);
          const f = ph.focus;
          return rs.length > 0 && f && rs.every((r) => r.x >= f.x - 0.5 && r.y >= f.y - 0.5 && r.x + r.w <= f.x + f.w + 0.5 && r.y + r.h <= f.y + f.h + 0.5);
        };
        if (scene.step === 4) {
          if (p[1] && !insideFocus(p[1], 'plan-chunk')) failures.push(`${name} s4 p1: focus does not cover the planned chunk`);
          if (p[2] && !insideFocus(p[2], 'plan-chunk')) failures.push(`${name} s4 p2: focus does not cover both split chunks`);
          if (p[3] && !insideFocus(p[3], 'zoom-chunk')) failures.push(`${name} s4 p3: focus does not cover the sample zoom`);
        } else {
          if (p[2] && !insideFocus(p[2], 'after')) failures.push(`${name} s5 p2: focus does not cover the after store`);
          if (p[3] && !insideFocus(p[3], 'count')) failures.push(`${name} s5 p3: focus does not cover the count`);
        }
        const last = p[scene.phases - 1];
        if (last) {
          if (last.minFont !== null && last.minFont < 10) failures.push(`${name} s${scene.step}: minFont ${last.minFont}`);
          if (last.overlaps.length) failures.push(`${name} s${scene.step}: overlaps ${JSON.stringify(last.overlaps.slice(0, 3))}`);
          if (last.overflow.length) failures.push(`${name} s${scene.step}: overflow ${JSON.stringify(last.overflow.slice(0, 3))}`);
          if (view.mobile) {
            if (last.docW > last.winW + 1) failures.push(`${name} s${scene.step}: horizontal scroll`);
            if (last.svg && last.caption && !(last.svg.bottom < last.caption.top)) failures.push(`${name} s${scene.step}: SVG ${last.svg.bottom} not above caption ${last.caption.top}`);
            if (last.caption && last.controls && !(last.caption.bottom <= last.controls.bottom)) failures.push(`${name} s${scene.step}: caption not inside controls`);
            if (last.controls && last.controls.bottom > last.winH) failures.push(`${name} s${scene.step}: controls ${last.controls.bottom} past viewport ${last.winH}`);
            if (last.docH > last.winH + 1) failures.push(`${name} s${scene.step}: page height ${last.docH} > viewport ${last.winH}`);
          }
        }
        rows.push({ name, scene: scene.name, phases: Object.fromEntries(Object.entries(p).map(([k, v]) => [k, { phase: v.phase, chunks: byRole(v, 'plan-chunk').length, roles: (v.roles || []).map((r) => r.role), focus: v.focus, svg: v.svg, caption: v.caption, controls: v.controls, docH: v.docH, winH: v.winH, minFont: v.minFont }])) });
      }
      await page.close();
    }
  }

  // Deep drawer: step 4 and step 5, en/zh x 1440/360/390/430.
  const deepViews = [
    { name: 'en-desktop', lang: 'en', width: 1440, height: 900, mobile: false },
    { name: 'zh-desktop', lang: 'zh', width: 1440, height: 900, mobile: false },
    ...['360', '390', '430'].flatMap((w) => [
      { name: `en-${w}`, lang: 'en', width: Number(w), height: 844, mobile: true },
      { name: `zh-${w}`, lang: 'zh', width: Number(w), height: 844, mobile: true },
    ]),
  ];
  for (const view of deepViews) for (const scene of scenes) {
    const page = await browser.tab({ width: view.width, height: view.height, mobile: view.mobile });
    await page.goto(`${chapter}?step=${scene.step}`);
    await page.evaluate(`localStorage.setItem('lang', '${view.lang}'); localStorage.setItem('deep', '1')`);
    await page.goto(`${chapter}?step=${scene.step}`);
    if (!(await waitFor(page, attrStep, String(scene.index)))) failures.push(`deep ${view.name} s${scene.step}: not hydrated`);
    await sleep(700);
    const probe = await page.evaluate(`(() => {
      const body = document.querySelector('.deep-body');
      const panel = document.querySelector('#deep-panel');
      const btn = document.querySelector('button.deep');
      if (!body || !btn || !panel) return { missing: true };
      const br = body.getBoundingClientRect();
      const kids = [...body.querySelectorAll('*')].map((el) => {
        const r = el.getBoundingClientRect();
        return { tag: el.tagName, text: (el.textContent || '').trim().slice(0, 30), left: Math.round(r.left), right: Math.round(r.right), sw: el.scrollWidth, cw: el.clientWidth };
      });
      const past = kids.filter((k) => k.left < br.left - 1 || k.right > br.right + 1).slice(0, 5);
      const inPanel = (el) => !!(el && (panel === el || panel.contains(el)));
      return {
        open: btn.getAttribute('aria-expanded') === 'true' && panel.open === true,
        activeInPanel: inPanel(document.activeElement),
        activeTag: document.activeElement ? document.activeElement.tagName + '.' + document.activeElement.className : 'none',
        text: body.innerText,
        body: { clientW: body.clientWidth, scrollW: body.scrollWidth, left: Math.round(br.left), right: Math.round(br.right) },
        past, pastCount: past.length,
        katexError: !!body.querySelector('.katex-error') || body.innerText.includes('$$'),
      };
    })()`);
    let tabOk = true;
    for (let i = 0; i < 5; i++) {
      await page.press('Tab');
      const inside = await page.evaluate(`(() => { const p = document.querySelector('#deep-panel'); return !!(p && (p === document.activeElement || p.contains(document.activeElement))); })()`);
      if (!inside) tabOk = false;
    }
    await page.press('Escape');
    await sleep(250);
    const focusBack = await page.evaluate(`(() => { const b = document.querySelector('button.deep'); return !!(b && document.activeElement === b); })()`);
    await page.close();
    if (probe.missing) { failures.push(`deep ${view.name} s${scene.step}: drawer missing`); continue; }
    const zh = view.lang === 'zh';
    const head = scene.step === 4 ? (zh ? '整读怎样把 WAV 切成块' : 'How the re-read cuts the WAV') : (zh ? '整组换掉，不是往后加' : 'Replace, not append');
    const arith = scene.step === 4 ? (zh ? '1.24 秒' : '1.24 s') : (zh ? '空集合' : 'empty set');
    if (!probe.open) failures.push(`deep ${view.name} s${scene.step}: drawer did not open`);
    if (!probe.activeInPanel) failures.push(`deep ${view.name} s${scene.step}: focus not inside the dialog on open (${probe.activeTag})`);
    if (!tabOk) failures.push(`deep ${view.name} s${scene.step}: Tab left the dialog`);
    if (!focusBack) failures.push(`deep ${view.name} s${scene.step}: focus did not return to the launcher after Escape`);
    if (!probe.text.includes(head)) failures.push(`deep ${view.name} s${scene.step}: section heading missing`);
    if (!probe.text.includes(arith)) failures.push(`deep ${view.name} s${scene.step}: worked number missing`);
    if (probe.katexError) failures.push(`deep ${view.name} s${scene.step}: raw $$ or KaTeX error`);
    if (probe.body.scrollW > probe.body.clientW + 1) failures.push(`deep ${view.name} s${scene.step}: horizontal overflow ${probe.body.scrollW} > ${probe.body.clientW}`);
    if (probe.pastCount) failures.push(`deep ${view.name} s${scene.step}: children past body bounds ${JSON.stringify(probe.past)}`);
    deepRows.push({ name: view.name, step: scene.step, open: probe.open, activeInPanel: probe.activeInPanel, tabOk, focusBack, head: probe.text.includes(head), body: probe.body, past: probe.past, katexError: probe.katexError });
  }
} finally {
  clearInterval(keepAlive);
  await browser.close();
}
writeFileSync(join(out, 'report.json'), JSON.stringify({ failures, rows, deepRows }, null, 2));
for (const row of rows) console.log('row', JSON.stringify(row));
for (const row of deepRows) console.log('deep', JSON.stringify(row));
if (failures.length) { console.log(`FAIL ${failures.length}`); for (const f of failures) console.log(' - ' + f); }
else console.log('all clear');
process.exitCode = failures.length ? 1 : 0;
