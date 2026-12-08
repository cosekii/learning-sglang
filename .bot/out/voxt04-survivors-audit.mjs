// Voxt-04 surviving steps 1/2/4/7/8: sample every mechanism phase and record
// the title, card state, route links, candidate scan and new-run tag, then run
// semantic assertions and negative controls for title/phase consistency, the
// desktop-only route links, the search-and-tie demonstration and the Step 8
// new-run label. Geometry (overlap, bounds, font size) is gated per phase too.
import { mkdirSync, writeFileSync } from 'node:fs';
import { launch, sleep } from '../../scripts/lib/browser.mjs';

const base = (process.env.BASE || 'http://localhost:4831/learning-sglang').replace(/\/$/, '');
const out = '.bot/out/voxt04-survivors';
mkdirSync(out, { recursive: true });

const PHASE = { 1: 5, 2: 7, 4: 10, 7: 4, 8: 4 };
const VIEWS = [
  { name: 'en-1440', lang: 'en', width: 1440, height: 900 },
  { name: 'zh-1440', lang: 'zh', width: 1440, height: 900 },
  { name: 'zh-390', lang: 'zh', width: 390, height: 844, mobile: true },
];
// EVAL §90: every changed step (1/2/4/7/8) × English desktop, Chinese desktop,
// Chinese 390 × direct and previous-step entry. Step 1 has no earlier step, so
// its "previous" entry opens the chapter at Step 1 (same as direct) and is kept
// for completeness.
const CASES = [];
for (const view of VIEWS) for (const step of [1, 2, 4, 7, 8]) for (const entry of ['direct', 'previous']) CASES.push({ view, step, entry });
// Step 4 drawer checks: English and Chinese at 360/390/430, plus both desktops.
const DRAWER_VIEWS = [
  { name: 'en-1440', lang: 'en', width: 1440, height: 900 },
  { name: 'zh-1440', lang: 'zh', width: 1440, height: 900 },
  ...['en', 'zh'].flatMap((lang) => [360, 390, 430].map((w) => ({ name: `${lang}-${w}`, lang, width: w, height: 844, mobile: true }))),
];

const read = `(() => {
  const root = document.querySelector('.viz');
  if (!root) return { missing: true };
  const svg = root.querySelector('svg');
  if (!svg) return { missing: true };
  const box = svg.getBoundingClientRect();
  const visible = (el) => {
    if (!el.textContent || !el.textContent.trim()) return false;
    for (let node = el; node && node !== svg; node = node.parentElement) {
      const st = getComputedStyle(node);
      if (st.display === 'none' || st.visibility === 'hidden' || Number(st.opacity) < 0.01) return false;
    }
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0;
  };
  const texts = [...svg.querySelectorAll('text')].filter(visible).map((el) => {
    const r = el.getBoundingClientRect();
    const ctm = el.getScreenCTM();
    const size = ctm ? parseFloat(getComputedStyle(el).fontSize) * Math.hypot(ctm.b, ctm.d) : null;
    return {
      text: el.textContent.trim().replace(/\\s+/g, ' '),
      cls: el.getAttribute('class'),
      x: Math.round((r.left - box.left) * 1000) / 1000,
      y: Math.round((r.top - box.top) * 1000) / 1000,
      w: Math.round(r.width * 1000) / 1000,
      h: Math.round(r.height * 1000) / 1000,
      size: size === null ? null : Math.round(size * 1000) / 1000,
    };
  });
  const attrText = (sel, attr) => {
    const el = svg.querySelector(sel);
    return el ? el.getAttribute(attr) : null;
  };
  const lines = [...svg.querySelectorAll('line')];
  const routeLinks = lines.filter((el) => el.getAttribute('y1') === '175').length;
  const probes = [...svg.querySelectorAll('rect[data-probe]')].map((el) => ({
    t: Number(el.getAttribute('data-probe')),
    e: Number(el.getAttribute('data-e')),
    best: el.getAttribute('data-best') === '1',
    tie: el.getAttribute('data-tie') === '1',
  }));
  const overlaps = [];
  for (let i = 0; i < texts.length; i++) {
    for (let j = i + 1; j < texts.length; j++) {
      const a = texts[i], b = texts[j];
      const ox = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
      const oy = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
      if (ox > 1 && oy > 1) overlaps.push([a.text, b.text]);
    }
  }
  const outOfBounds = texts.filter((t) => t.x < -1 || t.x + t.w > box.width + 1).map((t) => t.text);
  return {
    step: Number(root.getAttribute('data-animation-step')),
    phase: Number(root.getAttribute('data-animation-phase')),
    counter: document.querySelector('.counter')?.textContent?.trim() ?? null,
    title: texts.find((t) => t.cls && /title/.test(t.cls))?.text ?? null,
    titleKey: attrText('[data-step2-title]', 'data-step2-title'),
    cardKey: attrText('[data-step2-card]', 'data-step2-card'),
    hasWavHeader: texts.some((t) => /44 B header|44 字节头|WAV 文件|WAV FILE/.test(t.text)),
    routeLinks,
    probes,
    bestLabel: (svg.querySelector('[data-best-label]')?.textContent ?? '').trim() || null,
    newRun: !!svg.querySelector('[data-step8="new-run"]'),
    texts, overlaps, outOfBounds,
    minFont: texts.filter((t) => t.size !== null).length ? Math.min(...texts.filter((t) => t.size !== null).map((t) => t.size)) : null,
    small: texts.filter((t) => t.size !== null && t.size < 10).map((t) => ({ text: t.text.slice(0, 40), size: t.size })),
  };
})()`;

async function waitPhase(page, stepIndex, k, ms = 14000) {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    const s = await page.evaluate(read);
    if (s && !s.missing && s.step === stepIndex && s.phase === k) {
      await sleep(400);
      const t = await page.evaluate(read);
      if (t && !t.missing && t.step === stepIndex && t.phase === k) return t;
    }
    await sleep(40);
  }
  return null;
}

// Semantic checks per step; each returns a list of failure strings.
function semantic(step, view, phases) {
  const p = [];
  if (step === 2) {
    const expect = { 0: 'speaking', 1: 'speaking', 2: 'speaking', 3: 'stopped', 4: 'wav', 5: 'final', 6: 'final' };
    for (const [k, want] of Object.entries(expect)) {
      const s = phases[Number(k)];
      if (!s || s.missing) { p.push(`step2 phase ${k} missing`); continue; }
      if (s.titleKey !== want) p.push(`step2 phase ${k} title=${s.titleKey} want ${want}`);
      if (s.cardKey !== want) p.push(`step2 phase ${k} card=${s.cardKey} want ${want}`);
      if (s.titleKey !== s.cardKey) p.push(`step2 phase ${k} title ${s.titleKey} != card ${s.cardKey}`);
    }
    // negative control: the WAV/upload title and header must not appear before phase 4
    for (const k of [0, 1, 2, 3]) {
      const s = phases[k];
      if (s && !s.missing && s.hasWavHeader) p.push(`step2 phase ${k} shows a WAV header before the WAV phase`);
    }
  }
  if (step === 1) {
    const last = phases[phases.length - 1];
    if (!last || last.missing) return ['step1 last phase missing'];
    if (view.mobile ? last.routeLinks !== 0 : last.routeLinks < 3) {
      p.push(`step1 route links: ${last.routeLinks} on ${view.name} (mobile wants 0, desktop >=3)`);
    }
  }
  if (step === 4) {
    const need = [
      { p: 2, vis: '[8.9]', best: 8.9, tie: [] },
      { p: 3, vis: '[8.7,8.9]', best: 8.7, tie: [] },
      { p: 4, vis: '[8.6,8.7,8.9]', best: 8.7, tie: [8.6] },
      { p: 5, vis: '[8.2,8.6,8.7,8.9]', best: 8.7, tie: [8.6] },
      { p: 6, vis: '[7.6,8.2,8.6,8.7,8.9]', best: 8.7, tie: [8.6] },
      { p: 7, vis: '[6.9,7.6,8.2,8.6,8.7,8.9]', best: 8.7, tie: [8.6] },
    ];
    for (const n of need) {
      const s = phases[n.p];
      if (!s || s.missing) { p.push(`step4 phase ${n.p} missing`); continue; }
      const vis = JSON.stringify(s.probes.map((q) => q.t).sort((a, b) => a - b));
      if (vis !== n.vis) p.push(`step4 phase ${n.p} scanned=${vis} want ${n.vis}`);
      const best = s.probes.find((q) => q.best);
      if (!best || best.t !== n.best) p.push(`step4 phase ${n.p} best=${best && best.t} want ${n.best}`);
      const ties = s.probes.filter((q) => q.tie).map((q) => q.t).sort((a, b) => a - b);
      if (JSON.stringify(ties) !== JSON.stringify(n.tie)) p.push(`step4 phase ${n.p} tie=${JSON.stringify(ties)} want ${JSON.stringify(n.tie)}`);
    }
    const s2 = phases[2], s3 = phases[3], s4 = phases[4], s8 = phases[8], s9 = phases[9];
    if (!s2 || !s2.bestLabel || !/8\.9/.test(s2.bestLabel) || !/26/.test(s2.bestLabel)) p.push(`step4 phase2 label=${s2 && s2.bestLabel}`);
    if (s2 && s2.bestLabel && /8\.7/.test(s2.bestLabel)) p.push('step4 phase2 label already names 8.7');
    if (!s3 || !s3.bestLabel || !/8\.7/.test(s3.bestLabel) || !/(lower|更低|new best|新最优)/.test(s3.bestLabel)) p.push(`step4 phase3 label=${s3 && s3.bestLabel}`);
    if (s3 && s3.bestLabel && /8\.6/.test(s3.bestLabel)) p.push('step4 phase3 label already names 8.6');
    if (!s4 || !s4.bestLabel || !/(tie|并列)/.test(s4.bestLabel)) p.push(`step4 phase4 label lacks tie: ${s4 && s4.bestLabel}`);
    for (const k of [5, 6, 7]) {
      const sk = phases[k];
      if (!sk || sk.missing || !sk.bestLabel || !/8\.7/.test(sk.bestLabel) || !/(higher|更高|stays|仍是)/.test(sk.bestLabel)) p.push(`step4 phase${k} label=${sk && sk.bestLabel}`);
    }
    const chain = /BEST 8\.7.*CUT 8\.75.*2 PIECES|最优窗 8\.7.*切点 8\.75.*2 块/;
    if (!s8 || s8.missing || !(s8.texts || []).some((t) => chain.test(t))) p.push('step4 phase8 lost the best→cut→2 pieces chain');
    if (!s9 || s9.missing || !(s9.texts || []).some((t) => chain.test(t))) p.push('step4 phase9 lost the best→cut→2 pieces chain');
    if (!s8 || s8.missing || !(s8.texts || []).some((t) => /cut inside|在 .* ms 停顿里切开/.test(t))) p.push('step4 phase8 missing the cut label');
    if (!s9 || s9.missing || !(s9.texts || []).some((t) => /EACH FITS|每块都不超过/.test(t))) p.push('step4 phase9 missing the pieces label');
  }
  if (step === 8) {
    for (const [k, s] of phases.entries()) if (!s || s.missing || !s.newRun) p.push(`step8 phase ${k} missing the new-run label`);
  }
  if (step === 7) {
    // Step 7 stays the degraded preview: no closing period.
    const last = phases[phases.length - 1];
    if (last && !last.missing && last.texts.some((t) => /“Good morning\.”/.test(t))) p.push('step7 last phase shows the successful period text');
  }
  return p;
}

const browser = await launch({ width: 1440, height: 900 });
const keepAlive = setInterval(() => {}, 1000);
const cases = [];
const drawers = [];
let failures = 0;
const drawerRead = `(() => {
  const btn = document.querySelector('button.deep');
  const panel = document.querySelector('#deep-panel');
  const body = panel && panel.querySelector('.deep-body');
  const active = document.activeElement;
  const de = document.documentElement;
  return {
    open: !!(panel && panel.hasAttribute('open')),
    expanded: btn ? btn.getAttribute('aria-expanded') : null,
    focusInside: !!(panel && active && panel.contains(active)),
    bodyOverflow: body ? body.scrollWidth - body.clientWidth : null,
    pageOverflow: de.scrollWidth - de.clientWidth,
    hasScan: body ? /loudness score|响度分数/.test(body.textContent) : false,
  };
})()`;
try {
  for (const c of CASES) {
    const { view, step, entry } = c;
    const page = await browser.tab({ width: view.width, height: view.height, mobile: !!view.mobile });
    const idx = step - 1;
    const url = `${base}/voxt/ch/speech-recognition-routes/?step=`;
    await page.goto(`${url}${step}`);
    await page.evaluate(`localStorage.setItem('lang', '${view.lang}')`);
    if (entry === 'previous' && step > 1) {
      await page.goto(`${url}${step - 1}`);
      await sleep(1200);
      await page.press('ArrowRight');
    } else {
      await page.goto(`${url}${step}`);
    }
    const phases = [];
    const problems = [];
    const count = PHASE[step];
    for (let k = 0; k < count; k++) {
      const s = await waitPhase(page, idx, k);
      if (!s) { problems.push(`missed phase ${k}`); phases.push({ phase: k, missing: true }); continue; }
      phases.push({ phase: k, title: s.title, titleKey: s.titleKey, cardKey: s.cardKey, routeLinks: s.routeLinks, probes: s.probes, bestLabel: s.bestLabel, newRun: s.newRun, texts: s.texts.map((t) => t.text), overlaps: s.overlaps, outOfBounds: s.outOfBounds, minFont: s.minFont, small: s.small });
      if (s.overlaps.length) problems.push(`phase ${k} overlap ${JSON.stringify(s.overlaps.slice(0, 2))}`);
      if (s.outOfBounds.length) problems.push(`phase ${k} OOB ${JSON.stringify(s.outOfBounds.slice(0, 2))}`);
      if (s.small.length) problems.push(`phase ${k} <10px ${JSON.stringify(s.small.slice(0, 2))}`);
    }
    const semanticProblems = semantic(step, view, phases);
    await page.goto(`${url}${step}`);
    await waitPhase(page, idx, count - 1);
    writeFileSync(`${out}/s${step}-${view.name}-${entry}-final.png`, await page.screenshot());
    const worst = phases.filter((p) => p.minFont).map((p) => p.minFont);
    const all = [...problems, ...semanticProblems];
    if (all.length) failures++;
    cases.push({ view: view.name, step, entry, count, minFont: worst.length ? Math.min(...worst) : null, phases, problems: all });
    await page.close();
  }
  // Step 4 drawer checks: English and Chinese at 360/390/430, plus both desktops.
  for (const view of DRAWER_VIEWS) {
    const page = await browser.tab({ width: view.width, height: view.height, mobile: !!view.mobile });
    const url = `${base}/voxt/ch/speech-recognition-routes/?step=4`;
    await page.goto(url);
    await page.evaluate(`localStorage.setItem('lang', '${view.lang}')`);
    await page.goto(url);
    await sleep(1200);
    await page.evaluate(`(() => { const b = document.querySelector('button.deep'); if (b && b.getAttribute('aria-expanded') !== 'true') b.click(); })()`);
    await sleep(900);
    const d = await page.evaluate(drawerRead);
    writeFileSync(`${out}/drawer-s4-${view.name}.png`, await page.screenshot());
    const probs = [];
    if (!d.open) probs.push('drawer not open');
    if (d.expanded !== 'true') probs.push(`aria-expanded=${d.expanded}`);
    if (!d.focusInside) probs.push('focus not inside panel');
    if (d.bodyOverflow > 1) probs.push(`deep-body overflow ${d.bodyOverflow}`);
    if (d.pageOverflow > 1) probs.push(`page overflow ${d.pageOverflow}`);
    if (!d.hasScan) probs.push('deep body lacks the Step 4 scan text');
    if (probs.length) failures++;
    drawers.push({ view: view.name, ...d, problems: probs });
    await page.close();
  }
} finally {
  clearInterval(keepAlive);
  await browser.close();
}

writeFileSync(`${out}/report.json`, JSON.stringify({ failures, cases, drawers }, null, 2));
for (const c of cases) {
  const titles = c.phases.filter((p) => !p.missing).map((p) => `p${p.phase}: ${c.step === 2 ? `${p.titleKey}/${p.cardKey}` : p.title}`);
  console.log(`\n[${c.view}${c.entry === 'previous' ? ' prev' : ''}] Step ${c.step} (${c.count} phases) minFont=${c.minFont} problems=${JSON.stringify(c.problems)}`);
  console.log('  ' + titles.join('\n  '));
}
for (const d of drawers) console.log(`drawer [${d.view}] open=${d.open} expanded=${d.expanded} focus=${d.focusInside} bodyOverflow=${d.bodyOverflow} pageOverflow=${d.pageOverflow} scan=${d.hasScan} problems=${JSON.stringify(d.problems)}`);
console.log(`\nfailures=${failures}`);
if (failures) process.exit(1);
