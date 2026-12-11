// Voxt-138 (meeting-live-and-final Step 4): the final read cuts the WAV into
// half-open sample chunks, caps the planned span at 60 s or a smaller remote
// limit, pads after cutting, and swaps the store. Needs the dev server up
// (BASE defaults to 4323).
//   node .bot/out/voxt138-audit.mjs              # writes .bot/out/voxt138-audit/report.json
//   NEGATIVE=1 node .bot/out/voxt138-audit.mjs   # writes .bot/out/voxt138-audit-negative/report.json
//
// Matrix: English desktop, Chinese desktop, Chinese 360/390/430 px; each by
// ?step=4 and by step 3 -> ArrowRight. Reads all six phases and asserts:
// the store panels, the 1 -> 2 chunk split when the remote limit drops to 40 s,
// the [100, 160) half-open zoom, the chunk -> final-lines feed, the 4/3 count,
// the focus frame, plus deep/MDX arithmetic (1.24 s hard-cut overlap, 240 ms
// normal-cut overlap, MaxDur limits the planned span) and the deep drawer at
// en/zh x 1440/360/390/430.
import { mkdirSync, writeFileSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { launch, sleep } from '../../scripts/lib/browser.mjs';

const NEGATIVE = process.env.NEGATIVE === '1';
const base = (process.env.BASE || 'http://localhost:4323/learning-sglang').replace(/\/$/, '');
const out = process.env.OUT || (NEGATIVE ? '.bot/out/voxt138-audit-negative' : '.bot/out/voxt138-audit');
const chapter = `${base}/voxt/ch/meeting-live-and-final/`;
const STEP_INDEX = 3;
const FINAL_PHASE = 5;
const CHUNK_START = 100;
const CHUNK_END = 160;
const failures = [];
const rows = [];
const deepRows = [];
mkdirSync(out, { recursive: true });

const enDeep = readFileSync('src/deep/voxt-meeting-live-and-final.en.md', 'utf8');
const zhDeep = readFileSync('src/deep/voxt-meeting-live-and-final.zh.md', 'utf8');
const enMdx = readFileSync('src/pages/voxt/ch/meeting-live-and-final.mdx', 'utf8');
const zhMdx = readFileSync('src/pages/voxt/ch/meeting-live-and-final.mdx', 'utf8');
if (!/1 s \+ 2 × 120 ms = 1\.24 s/.test(enDeep)) failures.push('deep EN: hard-cut overlap is not 1.24 s');
if (!/2 × 120 ms = 240 ms/.test(enDeep)) failures.push('deep EN: normal-cut overlap is not 240 ms');
if (!/not part of this chunk/.test(enDeep) || !/may begin at `End` or later/.test(enDeep)) failures.push('deep EN: half-open End is still described as belonging to the next chunk');
if (/belongs to the next chunk/.test(enDeep)) failures.push('deep EN: still says End belongs to the next chunk');
if (!/`?MaxDur`? limits the planned span/.test(enDeep) || !/can be longer than the planned span/.test(enDeep)) failures.push('deep EN: does not limit MaxDur to the planned span');
if (!/1 秒 \+ 2 × 120 毫秒 = 1\.24 秒/.test(zhDeep)) failures.push('deep ZH: hard-cut overlap is not 1.24 s');
if (!/2 × 120 毫秒 = 240 毫秒/.test(zhDeep)) failures.push('deep ZH: normal-cut overlap is not 240 ms');
if (!/不属于这一块/.test(zhDeep) || !/可以从 `End` 或更晚开始/.test(zhDeep)) failures.push('deep ZH: half-open End is still described as belonging to the next chunk');
if (/属于下一块/.test(zhDeep)) failures.push('deep ZH: still says End belongs to the next chunk');
if (!/`?MaxDur`? 限制的是计划跨度/.test(zhDeep) || !/可以比计划跨度长/.test(zhDeep)) failures.push('deep ZH: does not limit MaxDur to the planned span');
if (!/1 s \+ 2 × 120 ms = 1\.24 s/.test(enMdx) || !/`?MaxDur`? limits the planned span/.test(enMdx)) failures.push('MDX EN: arithmetic or planned-span caveat missing');
if (!/1 秒 \+ 2 × 120 毫秒 = 1\.24 秒/.test(zhMdx) || !/`?MaxDur`? 限制的是/.test(zhMdx)) failures.push('MDX ZH: arithmetic or planned-span caveat missing');

const views = [
  { name: 'en-desktop', lang: 'en', width: 1440, height: 900, mobile: false },
  { name: 'zh-desktop', lang: 'zh', width: 1440, height: 900, mobile: false },
  { name: 'zh-360', lang: 'zh', width: 360, height: 844, mobile: true },
  { name: 'zh-390', lang: 'zh', width: 390, height: 844, mobile: true },
  { name: 'zh-430', lang: 'zh', width: 430, height: 844, mobile: true },
];

const readState = `(() => {
  const r = (el) => { if (!el) return null; const b = el.getBoundingClientRect(); return { x: Math.round(b.x), top: Math.round(b.top), w: Math.round(b.width), h: Math.round(b.height), bottom: Math.round(b.bottom) }; };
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
    return { role: el.getAttribute('data-role'), x: b.x, y: b.y, w: b.width, h: b.height, text: el.textContent.trim().slice(0, 80) };
  });
  return {
    step: root.getAttribute('data-animation-step'),
    phase: root.getAttribute('data-animation-phase'),
    finalPhase: root.getAttribute('data-animation-final-phase'),
    minFont: sizes.length ? Math.round(Math.min(...sizes) * 1000) / 1000 : null,
    overlaps, overflow, focus, roles,
    aria: svg.getAttribute('aria-label') || '',
    texts: texts.map((el) => el.textContent.trim().replace(/\\s+/g, ' ')),
    docW: Math.round(document.documentElement.scrollWidth), winW: window.innerWidth, winH: window.innerHeight,
  };
})()`;

const attrStep = `(() => document.querySelector('.viz')?.getAttribute('data-animation-step'))()`;
const attrPhase = `(() => document.querySelector('.viz')?.getAttribute('data-animation-phase'))()`;
const waitFor = async (page, expr, want, timeout = 20000) => {
  const t0 = Date.now();
  while (Date.now() - t0 < timeout) { if (String(await page.evaluate(expr)) === String(want)) return true; await sleep(40); }
  return false;
};
const openStep = async (page, view, entry) => {
  await page.goto(chapter);
  await page.evaluate(`localStorage.setItem('lang', '${view.lang}')`);
  if (entry === 'direct') await page.goto(`${chapter}?step=4`);
  else { await page.goto(`${chapter}?step=3`); await sleep(1200); await page.press('ArrowRight'); }
};
const byRole = (st, role) => (st.roles || []).filter((r) => r.role === role);
const has = (st, s) => (st.texts || []).some((t) => t.includes(s));
const inside = (r, f) => f && r.x >= f.x - 0.5 && r.y >= f.y - 0.5 && r.x + r.w <= f.x + f.w + 0.5 && r.y + r.h <= f.y + f.h + 0.5;

const browser = await launch({ width: 1440, height: 900 });
const keepAlive = setInterval(() => {}, 1000);
try {
  for (const view of views) {
    for (const entry of ['direct', 'previous']) {
      const name = `${view.name}-${entry}`;
      const page = await browser.tab({ width: view.width, height: view.height, mobile: view.mobile });
      await openStep(page, view, entry);
      if (!(await waitFor(page, attrStep, String(STEP_INDEX)))) failures.push(`${name}: not hydrated to step index ${STEP_INDEX}`);
      if (!(await waitFor(page, attrPhase, '0'))) failures.push(`${name}: never reached phase 0`);
      const phases = {};
      for (let ph = 0; ph <= FINAL_PHASE; ph++) {
        if (!(await waitFor(page, attrPhase, String(ph)))) { failures.push(`${name}: never reached phase ${ph}`); break; }
        phases[ph] = await page.evaluate(readState);
        if (ph === 2 || ph === FINAL_PHASE) writeFileSync(join(out, `step4-${name}-p${ph}.png`), await page.screenshot());
      }
      await page.close();
      const zh = view.lang === 'zh';
      const T = {
        waiting: zh ? '等这些块认出来' : 'waiting for the chunks',
        defaultLimit: zh ? '默认上限' : 'default limit',
        minCap: zh ? 'min(' : 'min(',
        halfOpen: zh ? '不属于这一块' : 'is not in this chunk',
        cover: zh ? '样本 100–159' : 'samples 100–159',
        finalLine: 'hi everyone',
        count: zh ? (view.mobile ? '4 出 · 3 进' : '4 行出 · 3 行进') : '4 lines out · 3 lines in',
        footnote: zh ? '1.24 秒' : '1.24 s',
      };
      if (NEGATIVE) for (const k of Object.keys(T)) T[k] = `bogus-${k}`;
      const p = phases;
      if (!p[0]) failures.push(`${name}: no phase 0 state`);
      else {
        if (byRole(p[0], 'before').length !== 1 || byRole(p[0], 'after').length !== 1) failures.push(`${name} p0: store panels missing`);
        if (byRole(p[0], 'plan-chunk').length) failures.push(`${name} p0: chunks already visible`);
        if (byRole(p[0], 'zoom-chunk').length) failures.push(`${name} p0: zoom already visible`);
        if (byRole(p[0], 'count').length) failures.push(`${name} p0: count already visible`);
        if (!has(p[0], T.waiting)) failures.push(`${name} p0: after store does not say it waits for chunks`);
      }
      if (!p[1]) failures.push(`${name}: no phase 1 state`);
      else {
        if (byRole(p[1], 'plan-chunk').length !== 1) failures.push(`${name} p1: expected one planned chunk, got ${byRole(p[1], 'plan-chunk').length}`);
        if (byRole(p[1], 'plan-cap').length !== 1) failures.push(`${name} p1: missing the planned-cut label`);
        if (byRole(p[1], 'cap-note').length !== 1 || !byRole(p[1], 'cap-note')[0].text.includes('60')) failures.push(`${name} p1: missing the default 60 s cap note`);
        if (byRole(p[1], 'zoom-chunk').length) failures.push(`${name} p1: zoom already visible`);
      }
      if (!p[2]) failures.push(`${name}: no phase 2 state`);
      else {
        const chunks = byRole(p[2], 'plan-chunk');
        if (chunks.length !== 2) failures.push(`${name} p2: expected the chunk to split into two, got ${chunks.length}`);
        if (chunks.length === 2 && !(chunks[0].w > chunks[1].w)) failures.push(`${name} p2: 40 s chunk is not wider than the 20 s chunk (${chunks[0].w} vs ${chunks[1].w})`);
        const note = byRole(p[2], 'cap-note')[0];
        if (!note || !note.text.includes('min(') || !note.text.includes('40')) failures.push(`${name} p2: cap note lacks min(60, 40) = 40`);
        if (!has(p[2], '0–40') || !has(p[2], '40–60')) failures.push(`${name} p2: chunk labels are not 0–40 s and 40–60 s`);
      }
      if (!p[3]) failures.push(`${name}: no phase 3 state`);
      else {
        const zoom = byRole(p[3], 'zoom-chunk');
        if (zoom.length !== 1) failures.push(`${name} p3: missing the sample zoom chunk`);
        else {
          const scale = view.mobile ? 1.2 : 3;
          const wantW = (CHUNK_END - CHUNK_START) * scale;
          if (Math.abs(zoom[0].w - wantW) > 1) failures.push(`${name} p3: zoom width ${zoom[0].w} does not match ${CHUNK_END - CHUNK_START} samples at ${scale}px (${wantW})`);
        }
        if (!has(p[3], `[${CHUNK_START}, ${CHUNK_END})`)) failures.push(`${name} p3: zoom label is not [100, 160)`);
        if (!has(p[3], T.cover) || !has(p[3], T.halfOpen)) failures.push(`${name} p3: half-open explanation missing`);
      }
      if (!p[4]) failures.push(`${name}: no phase 4 state`);
      else {
        if (!has(p[4], T.finalLine)) failures.push(`${name} p4: final lines not in the after store`);
        if (!view.mobile && byRole(p[4], 'feed').length !== 1) failures.push(`${name} p4: no chunk -> final-lines connector`);
        if (byRole(p[4], 'count').length) failures.push(`${name} p4: count appears before the replace completes`);
      }
      if (!p[5]) failures.push(`${name}: no phase 5 state`);
      else {
        const count = byRole(p[5], 'count');
        if (count.length !== 1 || !count[0].text.includes(T.count)) failures.push(`${name} p5: missing 4/3 count`);
        if (!has(p[5], T.footnote)) failures.push(`${name} p5: footnote does not name the undrawn 1.24 s overlap`);
        if (p[5].minFont !== null && p[5].minFont < 10) failures.push(`${name} p5: minFont ${p[5].minFont}`);
        if (p[5].overlaps.length) failures.push(`${name} p5: overlaps ${JSON.stringify(p[5].overlaps.slice(0, 3))}`);
        if (p[5].overflow.length) failures.push(`${name} p5: overflow ${JSON.stringify(p[5].overflow.slice(0, 3))}`);
        if (view.mobile && p[5].docW > p[5].winW + 1) failures.push(`${name} p5: horizontal scroll ${p[5].docW} > ${p[5].winW}`);
        if (p[5].aria && !(negOr(view.lang, ['half-open', '半开'], NEGATIVE).some((s) => p[5].aria.includes(s)))) failures.push(`${name} p5: ARIA missing the half-open rule`);
      }
      const focusRole = (ph, role) => {
        const rs = byRole(ph, role);
        return rs.length > 0 && rs.every((r) => inside(r, ph.focus));
      };
      if (p[0] && !focusRole(p[0], 'before')) failures.push(`${name} p0: focus does not cover the before store`);
      if (p[1] && !focusRole(p[1], 'plan-chunk')) failures.push(`${name} p1: focus does not cover the planned chunk`);
      if (p[2] && !focusRole(p[2], 'plan-chunk')) failures.push(`${name} p2: focus does not cover both split chunks`);
      if (p[3] && !focusRole(p[3], 'zoom-chunk')) failures.push(`${name} p3: focus does not cover the sample zoom`);
      if (p[4] && !focusRole(p[4], 'after')) failures.push(`${name} p4: focus does not cover the after store`);
      rows.push({ name, phases: Object.fromEntries(Object.entries(p).map(([k, v]) => [k, { phase: v.phase, chunks: byRole(v, 'plan-chunk').length, roles: (v.roles || []).map((r) => r.role), minFont: v.minFont, focus: v.focus, docW: v.docW, winW: v.winW }])) });
    }
  }

  // Deep drawer: en/zh x 1440/360/390/430, step 4 open.
  const deepViews = [
    { name: 'en-desktop', lang: 'en', width: 1440, height: 900, mobile: false },
    { name: 'zh-desktop', lang: 'zh', width: 1440, height: 900, mobile: false },
    ...['360', '390', '430'].flatMap((w) => [
      { name: `en-${w}`, lang: 'en', width: Number(w), height: 844, mobile: true },
      { name: `zh-${w}`, lang: 'zh', width: Number(w), height: 844, mobile: true },
    ]),
  ];
  for (const view of deepViews) {
    const page = await browser.tab({ width: view.width, height: view.height, mobile: view.mobile });
    await page.goto(`${chapter}?step=4`);
    await page.evaluate(`localStorage.setItem('lang', '${view.lang}'); localStorage.setItem('deep', '1')`);
    await page.goto(`${chapter}?step=4`);
    if (!(await waitFor(page, attrStep, String(STEP_INDEX)))) failures.push(`deep ${view.name}: not hydrated`);
    await sleep(700);
    const probe = await page.evaluate(`(() => {
      const body = document.querySelector('.deep-body');
      const btn = document.querySelector('button.deep');
      if (!body || !btn) return { missing: true };
      const br = body.getBoundingClientRect();
      const kids = [...body.querySelectorAll('*')].map((el) => {
        const r = el.getBoundingClientRect();
        return { tag: el.tagName, text: (el.textContent || '').trim().slice(0, 30), left: Math.round(r.left), right: Math.round(r.right), sw: el.scrollWidth, cw: el.clientWidth };
      });
      const past = kids.filter((k) => k.left < br.left - 1 || k.right > br.right + 1).slice(0, 5);
      return {
        open: btn.getAttribute('aria-expanded') === 'true' && body.offsetParent !== null,
        text: body.innerText,
        body: { clientW: body.clientWidth, scrollW: body.scrollWidth, left: Math.round(br.left), right: Math.round(br.right) },
        past, pastCount: past.length,
        katexError: !!body.querySelector('.katex-error') || body.innerText.includes('$$'),
      };
    })()`);
    await page.close();
    if (probe.missing) { failures.push(`deep ${view.name}: drawer missing`); continue; }
    const zh = view.lang === 'zh';
    const head = zh ? '整读怎样切块' : 'How the file read cuts chunks';
    const overlap = zh ? '1.24 秒' : '1.24 s';
    if (!probe.open) failures.push(`deep ${view.name}: drawer did not open with focus`);
    if (!probe.text.includes(head)) failures.push(`deep ${view.name}: step 4 chunk section missing`);
    if (!probe.text.includes(overlap)) failures.push(`deep ${view.name}: 1.24 s arithmetic missing from the opened step`);
    if (probe.katexError) failures.push(`deep ${view.name}: raw $$ or KaTeX error`);
    if (probe.body.scrollW > probe.body.clientW + 1) failures.push(`deep ${view.name}: horizontal overflow ${probe.body.scrollW} > ${probe.body.clientW}`);
    if (probe.pastCount) failures.push(`deep ${view.name}: ${probe.pastCount} children past the body bounds ${JSON.stringify(probe.past)}`);
    deepRows.push({ name: view.name, open: probe.open, head: probe.text.includes(head), body: probe.body, past: probe.past, katexError: probe.katexError });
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

function negOr(lang, ok, neg) {
  return neg ? ['bogus-aria'] : (lang === 'zh' ? [ok[1]] : [ok[0]]);
}
