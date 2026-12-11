// Voxt-138 (meeting-live-and-final Step 4): the final read cuts the WAV into
// half-open sample chunks, at most 60 s each by default or the remote ASR's
// smaller cap. Needs the dev server up (BASE defaults to 4323).
//   node .bot/out/voxt138-audit.mjs              # writes .bot/out/voxt138-audit/report.json
//   NEGATIVE=1 node .bot/out/voxt138-audit.mjs   # writes .bot/out/voxt138-audit-negative/report.json
//
// Matrix: English desktop, Chinese desktop, Chinese 360/390/430 px; each by ?step=4
// and by step 3 -> ArrowRight. Asserts the chunk rule (half-open range, 60 s cap,
// remote cap), the replace stores, ARIA, the phase-3 focus frame containing every
// rule line, phone vertical geometry, and the deep dive's chunk section.
import { mkdirSync, writeFileSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { launch, sleep } from '../../scripts/lib/browser.mjs';

const NEGATIVE = process.env.NEGATIVE === '1';
const base = (process.env.BASE || 'http://localhost:4323/learning-sglang').replace(/\/$/, '');
const out = process.env.OUT || (NEGATIVE ? '.bot/out/voxt138-audit-negative' : '.bot/out/voxt138-audit');
const chapter = `${base}/voxt/ch/meeting-live-and-final/`;
const STEP_INDEX = 3;
const FINAL_PHASE = 3;
const failures = [];
const rows = [];
const has = (st, s) => (st.texts || []).some((t) => t.includes(s));
mkdirSync(out, { recursive: true });

const enDeep = readFileSync('src/deep/voxt-meeting-live-and-final.en.md', 'utf8');
const zhDeep = readFileSync('src/deep/voxt-meeting-live-and-final.zh.md', 'utf8');
const enMdx = readFileSync('src/pages/voxt/ch/meeting-live-and-final.mdx', 'utf8');
if (!/How the file read cuts chunks/.test(enDeep) || !/half-open sample indices/.test(enDeep) || !/CapMaxDur/.test(enDeep)) failures.push('deep EN: missing the chunk-cutting section');
if (!/整读怎样切块/.test(zhDeep) || !/半开样本下标/.test(zhDeep) || !/CapMaxDur/.test(zhDeep)) failures.push('deep ZH: missing the chunk-cutting section');
if (!/chunks\.go:10-13/.test(enDeep) || !/chunks\.go:174-202/.test(enDeep)) failures.push('deep EN: chunk refs missing');
if (!/chunks\.go:10-13/.test(zhDeep) || !/chunks\.go:174-202/.test(zhDeep)) failures.push('deep ZH: chunk refs missing');
if (!/half-open sample range/.test(enMdx) || !/半开样本区间/.test(enMdx)) failures.push('MDX prose: chunk rule missing');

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
    return { role: el.getAttribute('data-role'), x: b.x, y: b.y, w: b.width, h: b.height, text: el.textContent.trim().slice(0, 60) };
  });
  return {
    step: root.getAttribute('data-animation-step'),
    phase: root.getAttribute('data-animation-phase'),
    finalPhase: root.getAttribute('data-animation-final-phase'),
    counter: document.querySelector('.counter')?.textContent.trim().replace(/\\s+/g, ' '),
    minFont: sizes.length ? Math.round(Math.min(...sizes) * 1000) / 1000 : null,
    overlaps, overflow, focus, roles,
    aria: svg.getAttribute('aria-label') || '',
    texts: texts.map((el) => el.textContent.trim().replace(/\\s+/g, ' ')),
    svg: r(svg), caption: r(document.querySelector('.caption')), controls: r(document.querySelector('.controls')),
    winW: window.innerWidth, winH: window.innerHeight, docW: Math.round(document.documentElement.scrollWidth), docH: Math.round(document.documentElement.scrollHeight),
  };
})()`;

const attrStep = `(() => document.querySelector('.viz')?.getAttribute('data-animation-step'))()`;
const attrPhase = `(() => document.querySelector('.viz')?.getAttribute('data-animation-phase'))()`;
const waitFor = async (page, expr, want, timeout = 16000) => {
  const t0 = Date.now();
  while (Date.now() - t0 < timeout) { if (String(await page.evaluate(expr)) === String(want)) return true; await sleep(45); }
  return false;
};
const openStep = async (page, view, entry) => {
  await page.goto(chapter);
  await page.evaluate(`localStorage.setItem('lang', '${view.lang}')`);
  if (entry === 'direct') await page.goto(`${chapter}?step=4`);
  else { await page.goto(`${chapter}?step=3`); await sleep(1200); await page.press('ArrowRight'); }
};

const browser = await launch({ width: 1440, height: 900 });
const keepAlive = setInterval(() => {}, 1000);
try {
  for (const view of views) {
    for (const entry of ['direct', 'previous']) {
      const name = `step4-${view.name}-${entry}`;
      const page = await browser.tab({ width: view.width, height: view.height, mobile: view.mobile });
      await openStep(page, view, entry);
      if (!(await waitFor(page, attrStep, String(STEP_INDEX)))) failures.push(`${name}: not hydrated to step index ${STEP_INDEX}`);
      if (!(await waitFor(page, attrPhase, String(FINAL_PHASE)))) failures.push(`${name}: never reached phase ${FINAL_PHASE}`);
      const st = await page.evaluate(readState);
      writeFileSync(join(out, `${name}-p${FINAL_PHASE}.png`), await page.screenshot());
      await page.close();
      if (st.missing) { failures.push(`${name}: viz missing`); continue; }
      const zh = view.lang === 'zh';
      const T = {
        before: zh ? '之前 · 存档' : 'BEFORE · the store',
        after: zh ? '之后 · 存档' : 'AFTER · the store',
        chunk: NEGATIVE ? 'bogus-chunk' : (zh ? '样本' : 'chunks: samples [start, end)'),
        halfOpen: NEGATIVE ? 'bogus-halfopen' : (zh ? '终点' : 'end sample not counted'),
        cap: NEGATIVE ? 'bogus-cap' : (zh ? '60 秒' : '60 s'),
        remote: NEGATIVE ? 'bogus-remote' : (zh ? '远端' : 'remote'),
      };
      if (!has(st, T.before)) failures.push(`${name}: before store missing`);
      if (!has(st, T.after)) failures.push(`${name}: after store missing`);
      for (const k of ['chunk', 'halfOpen', 'cap', 'remote']) if (!has(st, T[k])) failures.push(`${name}: stage missing ${k} ("${T[k]}")`);
      const ariaNeed = NEGATIVE ? ['bogus-aria'] : (zh ? ['半开样本区间', '60 秒', '远端'] : ['half-open sample range', '60 seconds', 'remote-server']);
      for (const s of ariaNeed) if (!st.aria.includes(s)) failures.push(`${name}: ARIA missing "${s}"`);

      if (!st.focus) failures.push(`${name}: no phase-${FINAL_PHASE} focus frame`);
      else {
        const want = ['split', 'chunk', 'chunk-cap', 'empty'];
        for (const role of want) {
          const rs = (st.roles || []).filter((r) => r.role === role);
          if (rs.length !== 1) { failures.push(`${name}: expected one ${role}, got ${rs.length}`); continue; }
          if (!view.mobile) {
            const r = rs[0];
            const inside = r.x >= st.focus.x - 0.5 && r.y >= st.focus.y - 0.5 && r.x + r.w <= st.focus.x + st.focus.w + 0.5 && r.y + r.h <= st.focus.y + st.focus.h + 0.5;
            if (!inside) failures.push(`${name}: ${role} "${r.text.slice(0, 30)}" outside focus ${JSON.stringify(st.focus)} bbox ${JSON.stringify({ x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.w), h: Math.round(r.h) })}`);
          }
        }
        const extra = (st.roles || []).filter((r) => r.role && !want.includes(r.role));
        if (extra.length) failures.push(`${name}: unexpected roles ${JSON.stringify(extra.map((r) => r.role))}`);
      }

      if (st.minFont !== null && st.minFont < 10) failures.push(`${name}: minFont ${st.minFont}`);
      if (st.overlaps.length) failures.push(`${name}: overlaps ${JSON.stringify(st.overlaps.slice(0, 3))}`);
      if (st.overflow.length) failures.push(`${name}: overflow ${JSON.stringify(st.overflow.slice(0, 3))}`);
      if (view.mobile && st.docW > st.winW + 1) failures.push(`${name}: horizontal scroll ${st.docW} > ${st.winW}`);
      rows.push({
        name, phase: st.phase, minFont: st.minFont,
        chunk: has(st, T.chunk), halfOpen: has(st, T.halfOpen), cap: has(st, T.cap), remote: has(st, T.remote),
        focus: st.focus, roles: (st.roles || []).map((r) => r.role),
        svgTop: st.svg?.top, svgH: st.svg?.h, svgBottom: st.svg?.bottom,
        captionTop: st.caption?.top, captionBottom: st.caption?.bottom,
        controlsTop: st.controls?.top, controlsBottom: st.controls?.bottom,
        docH: st.docH, docW: st.docW, winH: st.winH,
        aria: st.aria, finalTexts: st.texts,
      });
    }
  }
} finally {
  clearInterval(keepAlive);
  await browser.close();
}
writeFileSync(join(out, 'report.json'), JSON.stringify({ failures, rows }, null, 2));
for (const row of rows) console.log('row', JSON.stringify({ ...row, finalTexts: undefined, aria: undefined }));
if (failures.length) { console.log(`FAIL ${failures.length}`); for (const f of failures) console.log(' - ' + f); }
else console.log('all clear');
process.exitCode = failures.length ? 1 : 0;
