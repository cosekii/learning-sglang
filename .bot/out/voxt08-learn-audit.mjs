// Voxt Ch.8 Steps 9/10 evidence: mechanism animation, per-language/viewport/entry matrix,
// 1440x900 stage font floor, and bilingual deep drawers at 360/390/430.
// usage: BASE=http://localhost:4323/learning-sglang node .bot/out/voxt08-learn-audit.mjs
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { launch, sleep } from '../../scripts/lib/browser.mjs';

const base = (process.env.BASE || 'http://localhost:4321/learning-sglang').replace(/\/$/, '');
const out = '.bot/out/voxt08-learn';
mkdirSync(out, { recursive: true });
const browser = await launch({ width: 1440, height: 900 });
const states = [];
const failures = [];
const check = (name, ok, detail) => { states.push({ name, ok, detail }); if (!ok) failures.push(`${name}: ${JSON.stringify(detail)}`); };
const path = (step) => `${base}/voxt/ch/personal-dictionary/?step=${step}`;

const waitStepPhase = async (page, stepIndex, phase) => {
  const deadline = Date.now() + 30000;
  while (Date.now() < deadline) {
    const s = await page.evaluate(`(() => { const r = document.querySelector('.viz'); return r ? { step: Number(r.dataset.animationStep), phase: Number(r.dataset.animationPhase) } : null; })()`);
    if (s && s.step === stepIndex && s.phase === phase) { await sleep(60); return; }
    await sleep(40);
  }
  throw new Error(`step ${stepIndex + 1} did not reach phase ${phase}`);
};

const readStage = (page) => page.evaluate(`(() => {
  const svg = document.querySelector('.canvas svg');
  const texts = [...svg.querySelectorAll('text')].filter((t) => !t.closest('foreignObject'));
  const visible = texts.filter((t) => { const b = t.getBBox(); return b.width > 0 && b.height > 0; });
  const font = visible.map((t) => { const m = t.getScreenCTM(); const sc = m ? Math.hypot(m.a, m.b) : 1; return parseFloat(getComputedStyle(t).fontSize) * sc; }).filter((n) => n > 0);
  const focus = svg.querySelector('.motion-focus');
  const mark = svg.querySelector('line[stroke-dasharray]');
  const cap = document.querySelector('.caption');
  const lh = cap ? parseFloat(getComputedStyle(cap).lineHeight) : 0;
  return {
    texts: texts.map((t) => t.textContent.trim()).filter(Boolean),
    focus: focus ? { x: focus.getBBox().x, w: focus.getBBox().width } : null,
    mark: mark ? Number(mark.getAttribute('x1')) : null,
    fontMin: font.length ? Math.min(...font) : null,
    captionLines: cap && lh ? cap.getBoundingClientRect().height / lh : null,
    caption: cap ? cap.textContent.trim() : '',
  };
})()`);

const open = async (page, lang, step) => {
  await page.goto(path(step));
  await page.evaluate(`localStorage.setItem('lang', '${lang}'); localStorage.setItem('deep', '0')`);
  await page.goto(path(step));
};

for (const [lang, langName] of [['en', 'en'], ['zh', 'zh']]) {
  for (const [vp, opts] of [['desktop', {}], ['phone390', { width: 390, height: 844, mobile: true }]]) {
    for (const entry of ['direct', 'previous']) {
      const page = await browser.tab(opts);
      try {
        if (entry === 'direct') await open(page, lang, 9);
        else { await open(page, lang, 8); await waitStepPhase(page, 7, 0); await page.press('ArrowRight'); }
        await waitStepPhase(page, 8, 0);
        const p0 = await readStage(page);
        writeFileSync(join(out, `${langName}-${vp}-${entry}-s9-p0.png`), await page.screenshot());
        await waitStepPhase(page, 8, 4);
        const p4 = await readStage(page);
        writeFileSync(join(out, `${langName}-${vp}-${entry}-s9-p4.png`), await page.screenshot());
        const tag = `${langName}-${vp}-${entry}-s9`;
        check(`${tag} p0 hides the fix`, !p0.texts.some((t) => t.includes('call Priya.')), p0.texts);
        const hasAdd = (r) => r.texts.some((t) => t === 'Add' || t === '添加');
        const hasHeard = (r) => r.texts.some((t) => t.startsWith('heard as') || t.startsWith('听成'));
        check(`${tag} p0 has no suggestion`, !p0.texts.some((t) => t === 'Priya') && !hasHeard(p0) && !hasAdd(p0), p0.texts);
        check(`${tag} p4 shows the fix`, p4.texts.some((t) => t.includes('call Priya.')), p4.texts);
        check(`${tag} p4 shows the suggestion`, p4.texts.some((t) => t === 'Priya') && hasHeard(p4) && hasAdd(p4), p4.texts);
        check(`${tag} mechanism changes`, p0.texts.join('|') !== p4.texts.join('|'), { p0: p0.texts.length, p4: p4.texts.length });
        check(`${tag} desktop font floor`, vp !== 'desktop' || (p4.fontMin !== null && p4.fontMin >= 10), p4.fontMin);
        const addOnly = /Nothing enters the dictionary until you click Add|你不点「添加」，词典什么都不变|until you click Add/;
        check(`${tag} caption rejects the Add-only absolute`, !addOnly.test(p4.caption) && /Edit|编辑/.test(p4.caption) && /Add|添加/.test(p4.caption), p4.caption);
        check(`${tag} stage rejects the one-word rule`, !p4.texts.includes('one whole word') && !p4.texts.includes('一个整词'), p4.texts);
        check(`${tag} stage says a term of up to four words`, p4.texts.some((t) => /up to 4 words|最多 4 个词/.test(t)), p4.texts);
        check(`${tag} card says Edit changes it first`, p4.texts.some((t) => /Edit changes it first|先改再存/.test(t)), p4.texts);

        if (entry === 'direct') await open(page, lang, 10);
        else await page.press('ArrowRight');
        await waitStepPhase(page, 9, 0);
        const q0 = await readStage(page);
        writeFileSync(join(out, `${langName}-${vp}-${entry}-s10-p0.png`), await page.screenshot());
        await waitStepPhase(page, 9, 2);
        const q2 = await readStage(page);
        writeFileSync(join(out, `${langName}-${vp}-${entry}-s10-p2.png`), await page.screenshot());
        await waitStepPhase(page, 9, 4);
        const q4 = await readStage(page);
        writeFileSync(join(out, `${langName}-${vp}-${entry}-s10-p4.png`), await page.screenshot());
        const tag10 = `${langName}-${vp}-${entry}-s10`;
        const unread = (r, n) => r.texts.some((t) => t.includes(`${n} results not read yet`) || t.includes(`${n} 条结果没读`) || t.includes(`${n} not read`) || t.includes(`${n} 条没读`));
        check(`${tag10} p0 shows 30 unread`, unread(q0, 30), q0.texts);
        check(`${tag10} p0 waits for a batch`, q0.texts.some((t) => /waits for a scan|等一次扫描/.test(t)), q0.texts);
        check(`${tag10} p2 takes 12`, q2.texts.some((t) => /12 results taken|取了 12 条/.test(t)), q2.texts);
        check(`${tag10} p2 asks for names and terms`, q2.texts.some((t) => /asks for names and terms|要名字和术语/.test(t)), q2.texts);
        check(`${tag10} p2 not yet 18`, !unread(q2, 18), q2.texts);
        check(`${tag10} p4 shows 18 unread`, unread(q4, 18), q4.texts);
        check(`${tag10} p4 shows 30-12=18`, q4.texts.some((t) => t.includes('30 − 12 = 18')), q4.texts);
        check(`${tag10} p4 keeps 3 names`, q4.texts.some((t) => /keeps 3 names|留下 3 个名字/.test(t)), q4.texts);
        check(`${tag10} p4 dictionary not sent`, q4.texts.some((t) => /the dictionary is not sent|词典不发出去/.test(t)), q4.texts);
        check(`${tag10} p4 suggestions appear`, q4.texts.some((t) => t === 'Kubernetes') && q4.texts.some((t) => t === 'Qwen3'), q4.texts);
        check(`${tag10} mark advances`, q0.mark !== null && q4.mark !== null && q4.mark > q0.mark, { from: q0.mark, to: q4.mark });
        check(`${tag10} mechanism changes`, q0.texts.join('|') !== q4.texts.join('|'), { p0: q0.texts.length, p4: q4.texts.length });
        check(`${tag10} desktop font floor`, vp !== 'desktop' || (q4.fontMin !== null && q4.fontMin >= 10), q4.fontMin);
      } finally { await page.close(); }
    }
  }
}

const readDrawer = (page) => page.evaluate(`(() => {
  const body = document.querySelector('.deep-body');
  const panel = document.querySelector('dialog#deep-panel');
  const button = document.querySelector('button.deep');
  const svg = document.querySelector('.canvas svg');
  const texts = svg ? [...svg.querySelectorAll('text')].filter((t) => !t.closest('foreignObject')) : [];
  const font = texts.map((t) => { const b = t.getBBox(); if (b.width <= 0 || b.height <= 0) return null; const m = t.getScreenCTM(); const sc = m ? Math.hypot(m.a, m.b) : 1; return parseFloat(getComputedStyle(t).fontSize) * sc; }).filter((n) => n && n > 0);
  const cap = document.querySelector('.caption');
  const lh = cap ? parseFloat(getComputedStyle(cap).lineHeight) : 0;
  return {
    missing: !body || !panel || !button,
    expanded: button?.getAttribute('aria-expanded'),
    panelOpen: Boolean(panel?.open),
    focusInside: Boolean(panel && panel.contains(document.activeElement)),
    client: body?.clientWidth, scroll: body?.scrollWidth,
    docOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    katexError: Boolean(body?.querySelector('.katex-error')),
    rawMath: (body?.textContent || '').includes('$$'),
    fontMin: font.length ? Math.min(...font) : null,
    captionLines: cap && lh ? cap.getBoundingClientRect().height / lh : null,
  };
})()`);

for (const step of [9, 10]) {
  for (const lang of ['en', 'zh']) {
    for (const width of [360, 390, 430]) {
      const page = await browser.tab({ width, height: 900, mobile: true });
      try {
        await page.goto(path(step));
        await page.evaluate(`localStorage.setItem('lang', '${lang}'); localStorage.setItem('deep', '1')`);
        await page.goto(path(step));
        await sleep(1200);
        const r = await readDrawer(page);
        const tag = `drawer-${lang}-${width}-s${step}`;
        check(`${tag} identity`, !r.missing && r.expanded === 'true' && r.panelOpen && r.focusInside, r);
        check(`${tag} body overflow <=1`, r.scroll <= r.client + 1, { client: r.client, scroll: r.scroll });
        check(`${tag} document overflow <=1`, r.docOverflow <= 1, r.docOverflow);
        check(`${tag} no math errors`, !r.katexError && !r.rawMath, r);
        writeFileSync(join(out, `${tag}.png`), await page.screenshot());
      } finally { await page.close(); }
    }
  }
  const page = await browser.tab({ width: 1440, height: 900 });
  try {
    await page.goto(path(step));
    await page.evaluate(`localStorage.setItem('lang', 'en'); localStorage.setItem('deep', '1')`);
    await page.goto(path(step));
    await sleep(1200);
    const r = await readDrawer(page);
    const tag = `drawer-open-desktop-s${step}`;
    check(`${tag} identity`, !r.missing && r.expanded === 'true' && r.panelOpen && r.focusInside, r);
    check(`${tag} stage font floor`, r.fontMin !== null && r.fontMin >= 10, r.fontMin);
    check(`${tag} caption <=3 lines`, r.captionLines !== null && r.captionLines <= 3.4, r.captionLines);
    writeFileSync(join(out, `${tag}.png`), await page.screenshot());
  } finally { await page.close(); }
}

await browser.close();
writeFileSync(join(out, 'report.json'), JSON.stringify({ base, states, failures }, null, 2) + '\n');
console.log(`${states.length} assertions, failures=${failures.length}`);
for (const f of failures) console.log('FAIL ' + f);
if (failures.length) process.exit(1);
