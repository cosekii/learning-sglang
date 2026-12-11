// Voxt-140: Step 7's echo check. The rule is >= half the mic line's words in
// the union of shared 3-word runs, gathered from system lines that overlap the
// mic line widened by 2 s at each end. Needs the dev server up.
//   BASE=http://127.0.0.1:4400/learning-sglang node .bot/out/voxt140-audit.mjs
//   NEGATIVE=1 ... node .bot/out/voxt140-audit.mjs   (expects bogus strings)
import { mkdirSync, writeFileSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { launch, sleep } from '../../scripts/lib/browser.mjs';

const NEGATIVE = process.env.NEGATIVE === '1';
const base = (process.env.BASE || 'http://localhost:4321/learning-sglang').replace(/\/$/, '');
const out = process.env.OUT || (NEGATIVE ? '.bot/out/voxt140-audit-negative' : '.bot/out/voxt140-audit');
const chapter = `${base}/voxt/ch/meeting-live-and-final/`;
const failures = [];
const rows = [];
const deepRows = [];
mkdirSync(out, { recursive: true });

const enDeep = readFileSync('src/deep/voxt-meeting-live-and-final.en.md', 'utf8');
const zhDeep = readFileSync('src/deep/voxt-meeting-live-and-final.zh.md', 'utf8');
const enMdx = readFileSync('src/pages/voxt/ch/meeting-live-and-final.mdx', 'utf8');
const B = (s) => (NEGATIVE ? s.replace(/at least|≥|half|union|overlap/gi, 'bogus') : s);
const want = (name, s, re) => { if (!re.test(s)) failures.push(`missing ${re} in ${name}`); };
want('en deep', enDeep, /at least half its words/);
want('en deep', enDeep, /union/);
want('en deep', enDeep, /overlap the mic line widened by ±2 s/);
want('en deep', enDeep, /21−2 = 19/);
want('en deep', enDeep, /25\+2 = 27/);
want('en deep', enDeep, /18 < 21/);
want('en deep', enDeep, /3 \\ge 0\.5 \\times 4 = 2/);
want('en deep', enDeep, /echo\.go:84-92/);
want('zh deep', zhDeep, /至少一半/);
want('zh deep', zhDeep, /并集/);
want('zh deep', zhDeep, /与麦克风行前后各放宽 2 秒后有时间重叠的系统行/);
want('zh deep', zhDeep, /21−2 = 19/);
want('zh deep', zhDeep, /25\+2 = 27/);
want('zh deep', zhDeep, /18 < 21/);
want('zh deep', zhDeep, /echo\.go:84-92/);
want('en mdx', enMdx, /at least half its words/);
want('en mdx', enMdx, /overlap the mic line widened by ±2 s/);
want('en mdx', enMdx, /20 ≥ 21−2/);
want('en mdx', enMdx, /18 ≤ 25\+2/);
want('zh mdx', enMdx, /至少一半的词落在共享的三词串里/);
// The denominator is the mic line, not the system line. A 12-word system line
// and a 4-word mic line sharing all 4 mic words is 4/4 >= 0.5 (echo), not 4/12.
if (/of a system line is an echo|repeats half or more of a system line/.test(enDeep + zhDeep + enMdx)) failures.push('caption/MDX still measures the system line');
if (!NEGATIVE) {
  for (const [name, s, bad, label] of [
    ['en deep', enDeep, /over half the line/, 'over half'],
    ['en deep', enDeep, /within ±2 s$|speech within ±2 s/, 'within-only window'],
    ['zh deep', zhDeep, /超过半行/, '超过半行'],
  ]) if (bad.test(s)) failures.push(`${name} still says ${label}`);
  if (enDeep.includes('within ±2 s, over at least half') || zhDeep.includes('超过半行')) failures.push('stale echo wording');
}

const views = [
  { name: 'en-desktop', lang: 'en', width: 1440, height: 900, mobile: false },
  { name: 'zh-desktop', lang: 'zh', width: 1440, height: 900, mobile: false },
  { name: 'zh-360', lang: 'zh', width: 360, height: 844, mobile: true },
  { name: 'zh-390', lang: 'zh', width: 390, height: 844, mobile: true },
  { name: 'zh-430', lang: 'zh', width: 430, height: 844, mobile: true },
];
const STEP = 7, INDEX = 6, PHASES = 5;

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
  const roles = {};
  for (const el of svg.querySelectorAll('[data-role]')) {
    const b = el.getBBox();
    roles[el.getAttribute('data-role')] = { x: b.x, y: b.y, w: b.width, h: b.height, text: el.textContent.trim() };
  }
  return {
    step: root.getAttribute('data-animation-step'),
    phase: root.getAttribute('data-animation-phase'),
    final: root.getAttribute('data-animation-final-phase'),
    minFont: sizes.length ? Math.round(Math.min(...sizes) * 1000) / 1000 : null,
    overlaps, overflow, focus, roles,
    aria: svg.getAttribute('aria-label') || '',
    texts: texts.map((el) => el.textContent.trim().replace(/\\s+/g, ' ')),
    captionText: (document.querySelector('.caption')?.textContent || '').replace(/\\s+/g, ' ').trim(),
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
const has = (st, s) => (st.texts || []).some((t) => t.includes(s));

const browser = await launch({ width: 1440, height: 900 });
const keepAlive = setInterval(() => {}, 1000);
try {
  for (const view of views) {
    for (const entry of ['direct', 'previous']) {
      const name = `${view.name}-${entry}`;
      const page = await browser.tab({ width: view.width, height: view.height, mobile: view.mobile });
      await page.goto(chapter);
      await page.evaluate(`localStorage.setItem('lang', '${view.lang}')`);
      if (entry === 'direct') await page.goto(`${chapter}?step=${STEP}`);
      else { await page.goto(`${chapter}?step=${STEP - 1}`); await sleep(1200); await page.press('ArrowRight'); }
      if (!(await waitFor(page, attrStep, String(INDEX)))) failures.push(`${name}: not hydrated`);
      const p = {};
      for (let ph = 0; ph < PHASES; ph++) {
        if (!(await waitFor(page, attrPhase, String(ph)))) { failures.push(`${name}: never reached phase ${ph}`); break; }
        p[ph] = await page.evaluate(readState);
        if (ph === 1 || ph === 2 || ph === PHASES - 1) writeFileSync(join(out, `${name}-p${ph}.png`), await page.screenshot());
      }
      const zh = view.lang === 'zh';
      const T = {
        cap: B(zh ? '至少一半的词落在共享的三词串里' : 'of its words in shared three-word runs'),
        run: 'we should ship',
        formula: B(zh ? '3 个在共享串' : '3 of 4'),
        echo: zh ? '回声 · 整行删掉' : 'ECHO · dropped whole',
        half: B(zh ? '至少一半' : 'at least half'),
        window: B(zh ? (view.mobile ? '麦克风 21–25 秒，两端各外移 2 秒 → 19–27 秒' : '麦克风行 21–25 秒 · 两端各外移 2 秒 → 19–27 秒') : (view.mobile ? 'mic 21–25 s, both ends out 2 s → 19–27 s' : 'mic line 21–25 s · both ends out 2 s → 19–27 s')),
        predicate: B('20 ≥ 21−2 = 19'),
        predicate2: B('18 ≤ 25+2 = 27'),
        inside: B('18 < 21'),
        close: zh ? '哪句是 Speaker 1' : 'which system lines are Speaker 1',
      };
      if (NEGATIVE) for (const k of Object.keys(T)) T[k] = `bogus-${k}`;
      const scale = (view.mobile ? 240 : 560) / 14;
      const roles = (st) => st.roles || {};
      if (!p[0]) failures.push(`${name}: no phase 0`);
      else {
        if (!has(p[0], T.cap) && !(p[0].captionText || '').includes(T.cap)) failures.push(`${name} p0: caption rule missing`);
        if (!has(p[0], T.window)) failures.push(`${name} p0: window note missing`);
        if (!NEGATIVE && /of a system line/.test(p[0].captionText || '')) failures.push(`${name} p0: caption measures the system line`);
        if (roles(p[0])['mic-span'] || roles(p[0])['echo-window'] || roles(p[0])['system-span']) failures.push(`${name} p0: window diagram already visible`);
        if (has(p[0], T.formula)) failures.push(`${name} p0: verdict formula already visible`);
        if (has(p[0], T.echo)) failures.push(`${name} p0: echo verdict already visible`);
        if (!has(p[0], '00:21–00:25')) failures.push(`${name} p0: mic span line missing`);
      }
      if (!p[1]) failures.push(`${name}: no phase 1`);
      else {
        const r1 = roles(p[1]);
        if (!r1['mic-span'] || !r1['echo-window'] || !r1['system-span']) failures.push(`${name} p1: interval diagram missing`);
        else {
          const mic = r1['mic-span'], win = r1['echo-window'], sys = r1['system-span'];
          if (Math.abs(win.x - (mic.x - 2 * scale)) > 1) failures.push(`${name} p1: window left ${win.x.toFixed(1)} != mic left ${mic.x.toFixed(1)} − 2 s`);
          if (Math.abs(win.x + win.w - (mic.x + mic.w + 2 * scale)) > 1) failures.push(`${name} p1: window right ${(win.x + win.w).toFixed(1)} != mic right ${(mic.x + mic.w).toFixed(1)} + 2 s`);
          if (Math.abs(mic.w - 4 * scale) > 1) failures.push(`${name} p1: mic bar ${mic.w.toFixed(1)} != 4 s`);
          if (Math.abs(sys.w - 2 * scale) > 1) failures.push(`${name} p1: system bar ${sys.w.toFixed(1)} != 2 s`);
          if (!(sys.x < win.x + 0.5 && sys.x + sys.w > win.x + 0.5)) failures.push(`${name} p1: system bar does not cross the window's 19 s edge`);
        }
        if (!has(p[1], T.predicate) || !has(p[1], T.predicate2)) failures.push(`${name} p1: predicate arithmetic missing`);
        if (!has(p[1], T.inside)) failures.push(`${name} p1: mic-span-alone counterexample missing`);
        if (has(p[1], T.echo)) failures.push(`${name} p1: echo verdict too early`);
      }
      if (!p[2]) failures.push(`${name}: no phase 2`);
      else {
        if (!has(p[2], T.echo)) failures.push(`${name} p2: echo verdict missing`);
        if (!has(p[2], T.formula)) failures.push(`${name} p2: 3-of-4 word share missing`);
        if (!has(p[2], T.run)) failures.push(`${name} p2: shared run text missing`);
      }
      if (!p[3]) failures.push(`${name}: no phase 3`);
      else {
        if (!has(p[3], T.half)) failures.push(`${name} p3: "at least half" missing`);
        if (!has(p[3], 'sounds good')) failures.push(`${name} p3: sounds-good contrast missing`);
      }
      if (!p[4]) failures.push(`${name}: no phase 4`);
      else if (!has(p[4], T.close)) failures.push(`${name} p4: closing question missing`);
      const last = p[PHASES - 1];
      if (last) {
        if (last.final !== String(PHASES - 1)) failures.push(`${name}: final phase ${last.final}`);
        if (last.minFont !== null && last.minFont < 10) failures.push(`${name}: minFont ${last.minFont}`);
        if (last.overlaps.length) failures.push(`${name}: overlaps ${JSON.stringify(last.overlaps.slice(0, 3))}`);
        if (last.overflow.length) failures.push(`${name}: overflow ${JSON.stringify(last.overflow.slice(0, 3))}`);
        if (view.mobile) {
          if (last.docW > last.winW + 1) failures.push(`${name}: horizontal scroll`);
          if (last.svg && last.caption && !(last.svg.bottom < last.caption.top)) failures.push(`${name}: SVG ${last.svg.bottom} not above caption ${last.caption.top}`);
        }
      }
      rows.push({ name, phases: Object.fromEntries(Object.entries(p).map(([k, v]) => [k, { phase: v.phase, echo: has(v, T.echo), formula: has(v, T.formula), half: has(v, T.half), predicate: has(v, T.predicate), inside: has(v, T.inside), minFont: v.minFont }])) });
      await page.close();
    }
  }

  // Deep drawer at Step 7: en/zh desktop and phone widths.
  const deepViews = [
    { name: 'en-desktop', lang: 'en', width: 1440, height: 900, mobile: false },
    { name: 'zh-desktop', lang: 'zh', width: 1440, height: 900, mobile: false },
    { name: 'zh-390', lang: 'zh', width: 390, height: 844, mobile: true },
    { name: 'en-390', lang: 'en', width: 390, height: 844, mobile: true },
  ];
  for (const view of deepViews) {
    const page = await browser.tab({ width: view.width, height: view.height, mobile: view.mobile });
    await page.goto(`${chapter}?step=${STEP}`);
    await page.evaluate(`localStorage.setItem('lang', '${view.lang}'); localStorage.setItem('deep', '1')`);
    await page.goto(`${chapter}?step=${STEP}`);
    if (!(await waitFor(page, attrStep, String(INDEX)))) failures.push(`deep ${view.name}: not hydrated`);
    await sleep(700);
    const probe = await page.evaluate(`(() => {
      const body = document.querySelector('.deep-body');
      const panel = document.querySelector('#deep-panel');
      const btn = document.querySelector('button.deep');
      if (!body || !btn || !panel) return { missing: true };
      const br = body.getBoundingClientRect();
      const kids = [...body.querySelectorAll('*')].map((el) => {
        const r = el.getBoundingClientRect();
        const cs = getComputedStyle(el);
        return { tag: el.tagName, text: (el.textContent || '').trim().slice(0, 30), left: Math.round(r.left), right: Math.round(r.right), w: r.width, h: r.height, hidden: cs.display === 'none' || cs.visibility === 'hidden' || (r.width === 0 && r.height === 0) };
      });
      const past = kids.filter((k) => !k.hidden && (k.left < br.left - 1 || k.right > br.right + 1)).slice(0, 5);
      return {
        open: btn.getAttribute('aria-expanded') === 'true' && panel.open === true,
        text: body.innerText,
        body: { clientW: body.clientWidth, scrollW: body.scrollWidth },
        past, pastCount: past.length,
        katexError: !!body.querySelector('.katex-error') || body.innerText.includes('$$'),
      };
    })()`);
    await page.close();
    if (probe.missing) { failures.push(`deep ${view.name}: drawer missing`); continue; }
    const zh = view.lang === 'zh';
    const T = {
      head: B(zh ? '麦克风也听到了喇叭' : 'The mic heard the speakers too'),
      half: B(zh ? '至少一半' : 'at least half'),
      union: B(zh ? '并集' : 'union'),
      overlap: B(zh ? '与麦克风行前后各放宽 2 秒后区间有重叠的系统行' : 'overlaps the mic line widened by 2 s'),
      src: 'echo.go:84-92',
    };
    if (!probe.open) failures.push(`deep ${view.name}: drawer did not open`);
    for (const k of ['head', 'half', 'union', 'overlap', 'src']) if (!probe.text.includes(T[k])) failures.push(`deep ${view.name}: missing ${k}`);
    if (probe.katexError) failures.push(`deep ${view.name}: raw $$ or KaTeX error`);
    if (probe.body.scrollW > probe.body.clientW + 1) failures.push(`deep ${view.name}: horizontal overflow ${probe.body.scrollW} > ${probe.body.clientW}`);
    if (probe.pastCount) failures.push(`deep ${view.name}: children past body bounds ${JSON.stringify(probe.past)}`);
    deepRows.push({ name: view.name, open: probe.open, body: probe.body, past: probe.past, katexError: probe.katexError });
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
