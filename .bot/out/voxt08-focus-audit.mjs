// Voxt Ch.8 (personal-dictionary) focus/route audit.
// Asserts the motion-focus border lands on the real target, and each route card shows its own value.
// Step 7 is profiles (Default then Work); Step 9 is "what survives without the model" (fourth row).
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
  const reader = readerEl ? ((readerEl.textContent.match(/(Default|Work)\s*$/) || [])[1] ?? null) : null;
  const rb = readerEl ? readerEl.getBBox() : null;
  const readerInFocus = rb ? (rb.x >= box.x - 5 && rb.y >= box.y - 5 && rb.x + rb.width <= box.x + box.w + 5 && rb.y + rb.height <= box.y + box.h + 5) : null;
  return { focus: box, shared: sb ? { x: sb.x, y: sb.y, w: sb.width, h: sb.height } : null, focusOK, routes, reader, readerInFocus };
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
const expectRouteDefault = (name, value) => ({
  name,
  value,
  ok: value === {
    'speech hints': 'Priya, MOSS-Transcribe',
    'alias → term': 'Preeya → Priya',
    glossary: 'Priya, MOSS-Transcribe',
  }[name],
});

const check = (label, ok, detail) => {
  states.push({ label, ok, detail });
  if (!ok) failures.push(`${label}: ${JSON.stringify(detail)}`);
};
const eqBox = (a, b) => !!a && Math.abs(a.x - b.x) < 1 && Math.abs(a.y - b.y) < 1
  && Math.abs(a.w - b.w) < 1.5 && Math.abs(a.h - b.h) < 1.5;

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

// English desktop: Step 7 phase 1 (Default) and final phase (Work)
{
  const page = await browser.tab();
  await page.goto(`${base}/voxt/ch/personal-dictionary/?step=7`);
  await waitPhase(page, 6, 1);
  let r = await readDesktopProfiles(page);
  check('en-desktop s7 p1 reader is Default', r.reader === 'Default', r.reader);
  check('en-desktop s7 p1 reader sits inside focus', r.readerInFocus === true, r.readerInFocus);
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
  await page.goto(`${base}/voxt/ch/personal-dictionary/?step=9`);
  if (lang === 'zh') await page.evaluate(`document.documentElement.dataset.lang = 'zh'; window.dispatchEvent(new CustomEvent('langchange', { detail: 'zh' }))`);
  await waitPhase(page, 8, 3);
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
