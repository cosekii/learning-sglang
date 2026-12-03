// Voxt Ch.8 (personal-dictionary) focus/route audit.
// Asserts the motion-focus border lands on the real target, and each route card shows its own value.
// Step 7 is profiles (Default then Work); Step 11 is "what survives without the model" (fourth row).
// usage: node .bot/out/voxt08-focus-audit.mjs [baseUrl]
import { mkdirSync, writeFileSync } from 'node:fs';
import { launch, sleep } from '../../scripts/lib/browser.mjs';

const base = (process.argv[2] ?? 'http://localhost:4690/learning-sglang').replace(/\/$/, '');
const outDir = '.bot/out/voxt08-focus';
mkdirSync(outDir, { recursive: true });

const browser = await launch({ port: 9341 });
const states = [];
const failures = [];

const waitPhase = async (page, stepIndex, targetPhase) => {
  const deadline = Date.now() + 30000;
  while (Date.now() < deadline) {
    const s = await page.evaluate(`(() => { const r = document.querySelector('.viz'); return r ? { step: Number(r.dataset.animationStep), phase: Number(r.dataset.animationPhase) } : null; })()`);
    if (s && s.step === stepIndex && s.phase === targetPhase) {
      await sleep(320);
      const again = await page.evaluate(`(() => { const r = document.querySelector('.viz'); return r ? Number(r.dataset.animationPhase) : -1; })()`);
      if (again === targetPhase) return;
    }
    await sleep(50);
  }
  throw new Error(`step ${stepIndex + 1} did not hold phase ${targetPhase} for 320 ms`);
};

const readDesktopProfiles = (page, sharedText = 'shared by every profile') => page.evaluate(`(() => {
  const svg = document.querySelector('.canvas svg');
  const texts = [...svg.querySelectorAll('text')].filter((t) => !t.closest('foreignObject'));
  const focus = svg.querySelector('.motion-focus');
  const fb = focus.getBBox();
  const label = texts.find((t) => t.textContent.trim().includes(${JSON.stringify(sharedText)}));
  const shared = label?.previousElementSibling;
  const sb = shared ? shared.getBBox() : null;
  const expand = (b) => ({ x: b.x - 4, y: b.y - 4, w: b.w + 8, h: b.h + 8 });
  const eq = (a, b) => Math.abs(a.x - b.x) < 1 && Math.abs(a.y - b.y) < 1
    && Math.abs(a.w - b.w) < 1.5 && Math.abs(a.h - b.h) < 1.5;
  const box = { x: fb.x, y: fb.y, w: fb.width, h: fb.height };
  const focusOK = sb ? eq(box, expand({ x: sb.x, y: sb.y, w: sb.width, h: sb.height })) : null;
  const routes = ['speech hints', 'alias → term', 'glossary'].map((name) => {
    const lab = texts.find((t) => t.classList.contains('rowlabel') && t.textContent.trim() === name);
    return { name, value: lab?.nextElementSibling?.textContent.trim() ?? null };
  });
  const readerEl = texts.find((t) => /reads the active rows|读当前档案/.test(t.textContent));
  const reader = readerEl ? ((readerEl.textContent.match(/(Default|Work)/) || [])[1] ?? null) : null;
  const rb = readerEl ? readerEl.getBBox() : null;
  const readerInFocus = rb ? (rb.x >= box.x - 5 && rb.y >= box.y - 5 && rb.x + rb.width <= box.x + box.w + 5 && rb.y + rb.height <= box.y + box.h + 5) : null;
  const band = 1.5;
  const crosses = (b) => {
    const inX = b.x < box.x + box.w && b.x + b.width > box.x;
    const inY = b.y < box.y + box.h && b.y + b.height > box.y;
    if (inX && b.y < box.y + box.h + band && b.y + b.height > box.y + box.h - band) return 'bottom';
    if (inX && b.y < box.y + band && b.y + b.height > box.y - band) return 'top';
    if (inY && b.x < box.x + box.w + band && b.x + b.width > box.x + box.w - band) return 'right';
    if (inY && b.x < box.x + band && b.x + b.width > box.x - band) return 'left';
    return null;
  };
  const crossings = texts
    .filter((t) => t.textContent.trim() && !t.textContent.trim().includes('loops') && !t.textContent.trim().includes('循环'))
    .map((t) => { const b = t.getBBox(); return { text: t.textContent.trim(), side: crosses(b), box: { x: b.x, y: b.y, w: b.width, h: b.height } }; })
    .filter((c) => c.side);
  const noteEl = texts.find((t) => /hints: newest change first|提示：最近改的在前/.test(t.textContent));
  const nbb = noteEl ? noteEl.getBBox() : null;
  const note = nbb ? { x: nbb.x, y: nbb.y, w: nbb.width, h: nbb.height, top: nbb.y, bottom: nbb.y + nbb.height } : null;
  return { focus: box, shared: sb ? { x: sb.x, y: sb.y, w: sb.width, h: sb.height } : null, focusOK, routes, reader, readerInFocus, crossings, note };
})()`);

const readPhoneProfiles = (page, sharedText) => page.evaluate(`(() => {
  const svg = document.querySelector('.canvas svg');
  const texts = [...svg.querySelectorAll('text')].filter((t) => !t.closest('foreignObject'));
  const focus = svg.querySelector('.motion-focus');
  const fb = focus.getBBox();
  const label = texts.find((t) => t.textContent.trim().includes(${JSON.stringify(sharedText)}));
  const shared = label?.previousElementSibling;
  const sb = shared ? shared.getBBox() : null;
  const expand = (b) => ({ x: b.x - 4, y: b.y - 4, w: b.w + 8, h: b.h + 8 });
  const eq = (a, b) => Math.abs(a.x - b.x) < 1 && Math.abs(a.y - b.y) < 1
    && Math.abs(a.w - b.w) < 1.5 && Math.abs(a.h - b.h) < 1.5;
  const box = { x: fb.x, y: fb.y, w: fb.width, h: fb.height };
  const focusOK = sb ? eq(box, expand({ x: sb.x, y: sb.y, w: sb.width, h: sb.height })) : null;
  const reader = texts.find((t) => ['Default', 'Work'].includes(t.textContent.trim()) && Number(t.getAttribute('y')) > 450);
  return { focus: box, shared: sb ? { x: sb.x, y: sb.y, w: sb.width, h: sb.height } : null, focusOK, reader: reader?.textContent.trim() ?? null };
})()`);

const readSurvives = (page, rowText) => page.evaluate(`(() => {
  const svg = document.querySelector('.canvas svg');
  const texts = [...svg.querySelectorAll('text')].filter((t) => !t.closest('foreignObject'));
  const focus = svg.querySelector('.motion-focus');
  const fb = focus.getBBox();
  const label = texts.find((t) => t.textContent.trim() === ${JSON.stringify(rowText)});
  const row = label?.previousElementSibling;
  const rb = row.getBBox();
  const expand = (b) => ({ x: b.x - 4, y: b.y - 4, w: b.w + 8, h: b.h + 8 });
  const eq = (a, b) => Math.abs(a.x - b.x) < 1 && Math.abs(a.y - b.y) < 1
    && Math.abs(a.w - b.w) < 1.5 && Math.abs(a.h - b.h) < 1.5;
  const box = { x: fb.x, y: fb.y, w: fb.width, h: fb.height };
  const focusOK = eq(box, expand({ x: rb.x, y: rb.y, w: rb.width, h: rb.height }));
  let status = null;
  for (let el = row.nextElementSibling; el && el !== svg; el = el.nextElementSibling) {
    if (el.tagName === 'text') { const v = el.textContent.trim(); if (['✓', '✗', '·'].includes(v)) { status = v; break; } }
  }
  return { focus: box, row: { x: rb.x, y: rb.y, w: rb.width, h: rb.height }, focusOK, status };
})()`);

const expectRoute = (name, value) => ({
  name,
  value,
  ok: value === { 'speech hints': 'Ascend NPU, Sam', 'alias → term': 'Ascend → Ascend NPU', glossary: 'Ascend NPU, Sam' }[name],
});
// Default holds the same two terms on two routes with opposite orders on purpose:
// hints follow UpdatedAt (Priya changed last), the glossary follows the store's
// `term COLLATE NOCASE, id` (M is before P). Do not collapse them to one order.
const DEFAULT_ROUTE_ORDER = {
  'speech hints': 'Priya, MOSS-Transcribe',
  'alias → term': 'Preeya → Priya',
  glossary: 'MOSS-Transcribe, Priya',
};
const expectRouteDefault = (name, value) => ({
  name,
  value,
  ok: value === DEFAULT_ROUTE_ORDER[name],
});

// Step 5 renders the small-dictionary glossary as the first two `- ` lines in the
// system box. Hints are a separate list, so the glossary order must match the
// store order, not the UpdatedAt order shown in Step 3.
const glossaryOrderOK = (lines) => lines.length >= 2
  && lines[0].includes('MOSS-Transcribe') && lines[1].includes('Priya');
const hintOrderOK = (hints) => hints[0].includes('Priya') && hints[1].includes('MOSS-Transcribe');

const check = (label, ok, detail) => {
  states.push({ label, ok, detail });
  if (!ok) failures.push(`${label}: ${JSON.stringify(detail)}`);
};
const eqBox = (a, b) => !!a && Math.abs(a.x - b.x) < 1 && Math.abs(a.y - b.y) < 1
  && Math.abs(a.w - b.w) < 1.5 && Math.abs(a.h - b.h) < 1.5;

const readStep5Glossary = (page) => page.evaluate(`(() => {
  const svg = document.querySelector('.canvas svg');
  const texts = [...svg.querySelectorAll('text')].filter((t) => !t.closest('foreignObject'));
  const lines = texts.map((t) => t.textContent.trim()).filter((s) => s.startsWith('- '));
  return { lines };
})()`);

// Mutation controls: these prove the ordering checks fail if either route is
// given the other route's order. They are assertions on the checkers, not the page.
check('control: glossary reusing hint order is rejected',
  expectRouteDefault('glossary', 'Priya, MOSS-Transcribe').ok === false,
  expectRouteDefault('glossary', 'Priya, MOSS-Transcribe').value);
check('control: hints reusing glossary order is rejected',
  expectRouteDefault('speech hints', 'MOSS-Transcribe, Priya').ok === false,
  expectRouteDefault('speech hints', 'MOSS-Transcribe, Priya').value);
check('control: Step 5 glossary checker rejects hint order',
  glossaryOrderOK(['Priya (heard as: Preeya)', 'MOSS-Transcribe']) === false,
  ['Priya (heard as: Preeya)', 'MOSS-Transcribe']);
check('control: Step 5 hint checker rejects glossary order',
  hintOrderOK(['MOSS-Transcribe', 'Priya']) === false, ['MOSS-Transcribe', 'Priya']);

// Geometry control: the live check uses a 1.5 px stroke band. Feeding the old
// measured text bounds (baseline 378, bottom 380.776) against the old focus
// bottom (376) must flag a crossing; the reflowed bounds must not.
const crossesBottom = (b, focusBottom, band = 1.5) => b.y < focusBottom + band && b.y + b.h > focusBottom - band;
const OLD_NOTE = { y: 366.895, h: 13.881 };
check('control: geometry flags the old note crossing the focus at y=376',
  crossesBottom(OLD_NOTE, 376) === true, { note: OLD_NOTE, focusBottom: 376 });
check('control: geometry clears the reflowed note above the strip',
  crossesBottom({ y: 386 - 11.105, h: 13.881 }, 368) === false
    && crossesBottom({ y: 386 - 11.105, h: 13.881 }, 396) === false,
  { y: 386 - 11.105, h: 13.881 });

// The step's accessible name and the two visible labels that must agree with it.
const readStep7Labels = (page) => page.evaluate(`(() => {
  const svg = document.querySelector('.canvas svg');
  const texts = [...svg.querySelectorAll('text')].map((t) => t.textContent.trim());
  return {
    aria: svg.getAttribute('aria-label') || '',
    hasOff: texts.includes('Kubernetes · off') || texts.includes('Kubernetes · 关'),
    hasCount: texts.includes('3 rows · 2 on') || texts.includes('3 个词条 · 2 个开'),
  };
})()`);

// English desktop: Step 5 small-dictionary glossary lists store order (MOSS before Priya).
{
  const page = await browser.tab();
  await page.goto(`${base}/voxt/ch/personal-dictionary/?step=5`);
  await waitPhase(page, 4, 2);
  const r = await readStep5Glossary(page);
  check('en-desktop s5 glossary line 1 is MOSS-Transcribe', (r.lines[0] ?? '').includes('MOSS-Transcribe'), r.lines);
  check('en-desktop s5 glossary line 2 is Priya', (r.lines[1] ?? '').includes('Priya'), r.lines);
  check('en-desktop s5 glossary order is store order', glossaryOrderOK(r.lines), r.lines);
  writeFileSync(`${outDir}/s5-en-desktop-p2.png`, await page.screenshot());
  await page.close();
}

// English desktop: Step 7 phase 1 (Default) and final phase (Work)
{
  const page = await browser.tab();
  await page.goto(`${base}/voxt/ch/personal-dictionary/?step=7`);
  await waitPhase(page, 6, 1);
  let r = await readDesktopProfiles(page);
  check('en-desktop s7 p1 reader is Default', r.reader === 'Default', r.reader);
  check('en-desktop s7 p1 reader sits inside focus', r.readerInFocus === true, r.readerInFocus);
  check('en-desktop s7 p1 no text crosses the focus outline', r.crossings.length === 0, r.crossings);
  check('en-desktop s7 p1 ordering note clears the focus outline and the shared strip',
    !!r.note && r.note.top >= r.focus.y + r.focus.h + 3 && r.note.bottom <= 396,
    { note: r.note, focusBottom: r.focus.y + r.focus.h, stripTop: 396 });
  for (const route of r.routes) {
    const e = expectRouteDefault(route.name, route.value);
    check(`en-desktop s7 p1 route ${route.name}`, e.ok, route.value);
  }
  let a = await readStep7Labels(page);
  check('en-desktop s7 aria: three rows, two enabled feed the routes',
    /three rows/.test(a.aria) && /two of them switched on/.test(a.aria) && /two enabled rows feed the three routes/.test(a.aria), a.aria);
  check('en-desktop s7 aria does not claim three terms feed the routes', !/three terms feed/.test(a.aria), a.aria);
  check('en-desktop s7 stage marks Kubernetes off', a.hasOff === true, a.hasOff);
  check('en-desktop s7 stage counts 3 rows · 2 on', a.hasCount === true, a.hasCount);
  await waitPhase(page, 6, 3);
  r = await readDesktopProfiles(page);
  check('en-desktop s7 p3 reader is Work', r.reader === 'Work', r.reader);
  check('en-desktop s7 p3 reader sits inside focus', r.readerInFocus === true, r.readerInFocus);
  check('en-desktop s7 p3 no text crosses the focus outline', r.crossings.length === 0, r.crossings);
  await waitPhase(page, 6, 4);
  r = await readDesktopProfiles(page);
  check('en-desktop s7 p4 reader is Work', r.reader === 'Work', r.reader);
  check('en-desktop s7 p4 focus lands on shared strip', r.focusOK, { focus: r.focus, strip: r.shared });
  check('en-desktop s7 p4 shared strip coordinates', eqBox(r.shared, { x: 20, y: 400, w: 680, h: 60 }), r.shared);
  for (const route of r.routes) {
    const e = expectRoute(route.name, route.value);
    check(`en-desktop s7 p4 route ${route.name}`, e.ok, route.value);
  }
  writeFileSync(`${outDir}/s7-en-desktop-p4.png`, await page.screenshot());
  await page.close();
}

// Chinese desktop: Step 7 phase 1 reader Default, final reader Work + shared strip focus
{
  const page = await browser.tab();
  await page.goto(`${base}/voxt/ch/personal-dictionary/?step=7`);
  await page.evaluate(`document.documentElement.dataset.lang = 'zh'; window.dispatchEvent(new CustomEvent('langchange', { detail: 'zh' }))`);
  await waitPhase(page, 6, 1);
  let r = await readDesktopProfiles(page, '每个档案共享');
  check('zh-desktop s7 p1 reader is Default', r.reader === 'Default', r.reader);
  let a = await readStep7Labels(page);
  check('zh-desktop s7 aria: 三行、两行开着喂三个去处',
    /三行/.test(a.aria) && /两行开着/.test(a.aria) && /语音提示、别名替换和术语表/.test(a.aria), a.aria);
  check('zh-desktop s7 aria does not claim 三个词条进入三个去处', !/三个词条进入三个去处/.test(a.aria), a.aria);
  check('zh-desktop s7 stage marks Kubernetes off', a.hasOff === true, a.hasOff);
  check('zh-desktop s7 stage counts 3 个词条 · 2 个开', a.hasCount === true, a.hasCount);
  await waitPhase(page, 6, 4);
  r = await readDesktopProfiles(page, '每个档案共享');
  check('zh-desktop s7 p4 reader is Work', r.reader === 'Work', r.reader);
  check('zh-desktop s7 p4 focus lands on shared strip', r.focusOK, { focus: r.focus, strip: r.shared });
  check('zh-desktop s7 p4 shared strip coordinates', eqBox(r.shared, { x: 20, y: 400, w: 680, h: 60 }), r.shared);
  writeFileSync(`${outDir}/s7-zh-desktop-p4.png`, await page.screenshot());
  await page.close();
}

// Chinese phone: Step 7 phase 1 reader Default, final reader Work + shared strip focus
{
  const page = await browser.tab({ width: 390, height: 844, mobile: true });
  await page.goto(`${base}/voxt/ch/personal-dictionary/?step=7`);
  await page.evaluate(`document.documentElement.dataset.lang = 'zh'; window.dispatchEvent(new CustomEvent('langchange', { detail: 'zh' }))`);
  await waitPhase(page, 6, 1);
  let r = await readPhoneProfiles(page, '每个档案共享');
  check('zh-390 s7 p1 reader is Default', r.reader === 'Default', r.reader);
  let a = await readStep7Labels(page);
  check('zh-390 s7 stage marks Kubernetes off', a.hasOff === true, a.hasOff);
  check('zh-390 s7 stage counts 3 个词条 · 2 个开', a.hasCount === true, a.hasCount);
  await waitPhase(page, 6, 4);
  r = await readPhoneProfiles(page, '每个档案共享');
  check('zh-390 s7 p4 reader is Work', r.reader === 'Work', r.reader);
  check('zh-390 s7 p4 focus lands on shared strip', r.focusOK, { focus: r.focus, strip: r.shared });
  check('zh-390 s7 p4 shared strip coordinates', eqBox(r.shared, { x: 20, y: 540, w: 260, h: 80 }), r.shared);
  writeFileSync(`${outDir}/s7-zh-390-p4.png`, await page.screenshot());
  await page.close();
}

// English desktop + Chinese phone: Step 9 final (fourth row = dictionary notes)
for (const [name, opts, lang] of [
  ['en-desktop', {}, 'en'],
  ['zh-390', { width: 390, height: 844, mobile: true }, 'zh'],
]) {
  const page = await browser.tab(opts);
  await page.goto(`${base}/voxt/ch/personal-dictionary/?step=11`);
  if (lang === 'zh') await page.evaluate(`document.documentElement.dataset.lang = 'zh'; window.dispatchEvent(new CustomEvent('langchange', { detail: 'zh' }))`);
  await waitPhase(page, 10, 3);
  const r = await readSurvives(page, lang === 'zh' ? '全词典备注' : 'dictionary notes');
  check(`${name} s9 p3 focus lands on fourth row`, r.focusOK, { focus: r.focus, row: r.row });
  check(`${name} s9 p3 fourth row coordinates`, eqBox(r.row, name === 'en-desktop' ? { x: 20, y: 278, w: 510, h: 52 } : { x: 20, y: 320, w: 260, h: 66 }), r.row);
  check(`${name} s9 p3 fourth row shows ✗`, r.status === '✗', r.status);
  writeFileSync(`${outDir}/s9-${name}-p3.png`, await page.screenshot());
  await page.close();
}

await browser.close();
writeFileSync(`${outDir}/report.json`, JSON.stringify({ states, failures }, null, 2));
console.log(`${states.length} assertions, failures=${failures.length}`);
for (const f of failures) console.log('FAIL ' + f);
process.exit(failures.length ? 1 : 0);
