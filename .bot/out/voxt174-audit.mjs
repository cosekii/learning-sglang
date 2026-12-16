import { readFileSync } from 'node:fs';
import { launch, sleep } from '../../scripts/lib/browser.mjs';

const base = (process.env.BASE ?? 'http://127.0.0.1:4402/learning-sglang').replace(/\/$/, '');
const baseUrl = new URL(base);
const origin = baseUrl.origin;
const basePath = baseUrl.pathname.replace(/\/$/, '');
const fails = [];
const rows = [];
const phoneRows = [];
const boundaries = [];
const check = (ok, msg) => { if (!ok) fails.push(msg); };

const source = readFileSync('src/voxt/chapters.ts', 'utf8');
const roster = [...source.matchAll(/slug: '([^']+)'[^\n]*ready: (true|false)/g)].map((m) => ({ slug: m[1], ready: m[2] === 'true' }));
const ready = roster.filter((c) => c.ready);
const expected = (slug) => {
  const i = roster.findIndex((c) => c.slug === slug);
  return {
    prev: roster.slice(0, i).reverse().find((c) => c.ready)?.slug,
    next: roster.slice(i + 1).find((c) => c.ready)?.slug,
  };
};
const voxtHref = (slug) => `${basePath}/voxt/ch/${slug}/`;

async function waitFor(tab, expr, timeout = 6000) {
  const start = Date.now();
  while (Date.now() - start < timeout) {
    try { if (await tab.evaluate(expr)) return true; } catch {}
    await sleep(40);
  }
  return false;
}

const read = (tab) => tab.evaluate(`(() => {
  const links = [...document.querySelectorAll('.controls a.chapter')].map((a) => ({ href: a.getAttribute('href'), cls: a.className, text: a.textContent.replace(/\\s+/g, ' ').trim() }));
  const navLinks = [...document.querySelectorAll('.chapter-nav a')].map((a) => ({ href: a.getAttribute('href'), text: a.textContent.replace(/\\s+/g, ' ').trim() }));
  const navSpans = [...document.querySelectorAll('.chapter-nav > span')].map((s) => s.textContent.replace(/\\s+/g, ' ').trim());
  const counter = document.querySelector('.controls .counter')?.textContent.replace(/\\s+/g, ' ').trim() ?? '';
  const m = counter.match(/(\\d+)\\s*\\/\\s*(\\d+)/);
  const figure = document.querySelector('figure.viz');
  return {
    lang: document.documentElement.dataset.lang,
    counter,
    step: m ? Number(m[1]) : null,
    total: m ? Number(m[2]) : null,
    animStep: figure?.getAttribute('data-animation-step') ?? null,
    links,
    navLinks,
    navSpans,
    caption: document.querySelector('.controls .caption')?.textContent.replace(/\\s+/g, ' ').trim().slice(0, 90) ?? '',
  };
})()`);

const browser = await launch({ port: 9417 });
try {
  for (const lang of ['en', 'zh']) {
    const tab = await browser.tab({ width: 1280, height: 900 });
    await tab.goto(`${base}/`);
    await tab.evaluate(`localStorage.setItem('lang', '${lang}')`);
    for (const c of ready) {
      const want = expected(c.slug);
      const url = `${base}/voxt/ch/${c.slug}/`;
      await tab.goto(url);
      await waitFor(tab, `document.querySelector('.controls .counter')?.textContent.includes('/')`);
      await sleep(80);
      const first = await read(tab);
      const prev = first.links.find((l) => !l.cls.includes('next'));
      const nextFirst = first.links.find((l) => l.cls.includes('next'));
      const wantNav = [want.prev, want.next].filter(Boolean).map(voxtHref).sort();
      const gotNav = first.navLinks.map((l) => l.href).sort();
      check(JSON.stringify(gotNav) === JSON.stringify(wantNav), `${lang} ${c.slug}: header nav ${gotNav.join(',')} != ${wantNav.join(',')}`);
      check(first.navSpans.length === 0, `${lang} ${c.slug}: header still has unready span: ${first.navSpans.join(' | ')}`);
      check(first.lang === lang, `${lang} ${c.slug}: lang=${first.lang}`);
      check(first.step === 1, `${lang} ${c.slug}: direct opens step ${first.step}`);
      check(nextFirst === undefined, `${lang} ${c.slug}: step 1 shows a next-chapter link`);
      if (want.prev) {
        check(prev?.href === `${voxtHref(want.prev)}?step=last`, `${lang} ${c.slug}: prev href ${prev?.href} != ${want.prev}/?step=last`);
      } else check(prev === undefined, `${lang} ${c.slug}: unexpected prev ${prev?.href}`);

      await tab.goto(`${url}?step=last`);
      const landed = await waitFor(tab, `(() => { const m = document.querySelector('.controls .counter')?.textContent.match(/(\\d+)\\s*\\/\\s*(\\d+)/); return m && m[1] === m[2]; })()`);
      check(landed, `${lang} ${c.slug}: ?step=last did not land on the last step`);
      const last = await read(tab);
      const prevLast = last.links.find((l) => !l.cls.includes('next'));
      const nextLast = last.links.find((l) => l.cls.includes('next'));
      const wantNavLast = [want.prev, want.next].filter(Boolean).map(voxtHref).sort();
      const gotNavLast = last.navLinks.map((l) => l.href).sort();
      check(JSON.stringify(gotNavLast) === JSON.stringify(wantNavLast), `${lang} ${c.slug} last: header nav ${gotNavLast.join(',')} != ${wantNavLast.join(',')}`);
      check(last.navSpans.length === 0, `${lang} ${c.slug} last: header still has unready span: ${last.navSpans.join(' | ')}`);
      check(last.step === last.total && last.total > 0, `${lang} ${c.slug}: last step is ${last.step}/${last.total}`);
      check(prevLast === undefined, `${lang} ${c.slug}: last step shows a prev-chapter link`);
      if (want.next) {
        check(nextLast?.href === voxtHref(want.next), `${lang} ${c.slug}: next href ${nextLast?.href} != ${want.next}/`);
      } else check(nextLast === undefined, `${lang} ${c.slug}: unexpected next ${nextLast?.href}`);
      rows.push({ lang, slug: c.slug, steps: last.total, header: gotNav, prev: prev?.href ?? null, next: nextLast?.href ?? null });
    }

    // Continuous traversal through every ready-chapter boundary.
    for (const c of ready) {
      const want = expected(c.slug);
      if (!want.prev) continue;
      await tab.goto(`${base}/voxt/ch/${c.slug}/`);
      await waitFor(tab, `document.querySelector('.controls .counter')?.textContent.includes('/')`);
      await sleep(80);
      const first = await read(tab);
      const prev = first.links.find((l) => !l.cls.includes('next'));
      if (!prev) { check(false, `${lang} ${c.slug}: prev link missing`); continue; }
      await tab.goto(new URL(prev.href, baseUrl).href);
      const arrived = await waitFor(tab, `(() => { const m = document.querySelector('.controls .counter')?.textContent.match(/(\\d+)\\s*\\/\\s*(\\d+)/); return m && m[1] === m[2]; })()`);
      const at = await read(tab);
      check(arrived, `${lang} ${c.slug} -> ${want.prev}: did not land on last step`);
      check(at.total > 0 && at.step === at.total, `${lang} ${c.slug} -> ${want.prev}: landed ${at.step}/${at.total}`);
      const prevPath = await tab.evaluate(`location.pathname`);
      check(prevPath === `${basePath}/voxt/ch/${want.prev}/`, `${lang} ${c.slug} -> prev: path ${prevPath}`);
      const nextBack = at.links.find((l) => l.cls.includes('next'));
      check(nextBack?.href === voxtHref(c.slug), `${lang} after landing ${want.prev}, next link ${nextBack?.href} != ${c.slug}/`);
    }
    await tab.close();
  }

  // Shared parser works outside Voxt too, including the first book and other lanes' books.
  const tab = await browser.tab({ width: 1280, height: 900 });
  for (const path of ['ch/02-attention/', 'omni/ch/02-spg-topology/', 'ml-sys/ch/02-inference-memory-budget/']) {
    await tab.goto(`${base}/${path}?step=last`);
    const landed = await waitFor(tab, `(() => { const m = document.querySelector('.controls .counter')?.textContent.match(/(\\d+)\\s*\\/\\s*(\\d+)/); return m && m[1] === m[2]; })()`);
    const at = await read(tab);
    check(landed && at.step === at.total, `shared ?step=last failed on ${path}: ${at.counter}`);
    rows.push({ shared: path, counter: at.counter });
  }
  // First book and Omni header keep their existing adjacent/soon behavior.
  await tab.goto(`${base}/ch/21-full-duplex/`);
  const fb = await read(tab);
  check(fb.navSpans.some((t) => /soon|即将上线/.test(t)), `first-book header lost its soon span: ${JSON.stringify(fb.navSpans)}`);
  await tab.goto(`${base}/omni/ch/16-false-barge-in-recovery/`);
  const om = await read(tab);
  check(om.navSpans.some((t) => /soon|即将上线/.test(t)), `omni header lost its soon span: ${JSON.stringify(om.navSpans)}`);
  // Voxt header agrees with nearest ready neighbours at every gap.
  for (const slug of ['floating-pill', 'meeting-detection', 'settings-page', 'helper-supervisor', 'release-pipeline', 'find-search']) {
    await tab.goto(`${base}/voxt/ch/${slug}/`);
    const at = await read(tab);
    const want = expected(slug);
    const wantNav = [want.prev, want.next].filter(Boolean).map(voxtHref).sort();
    check(JSON.stringify(at.navLinks.map((l) => l.href).sort()) === JSON.stringify(wantNav), `header mismatch on ${slug}: ${JSON.stringify(at.navLinks)} expected ${JSON.stringify(wantNav)}`);
    check(at.navSpans.length === 0, `header has unready span on ${slug}: ${JSON.stringify(at.navSpans)}`);
  }
  await tab.close();

  // Phone geometry: every newly connected boundary, first and last steps, en/zh x 360/390/430.
  for (const c of ready) {
    const want = expected(c.slug);
    if (!want.next) continue;
    const i = roster.findIndex((x) => x.slug === c.slug);
    const j = roster.findIndex((x) => x.slug === want.next);
    if (j > i + 1) boundaries.push({ from: c.slug, to: want.next });
  }
  const cases = [];
  for (const { from, to } of boundaries) {
    for (const [slug, step] of [[from, 'last'], [to, 'first']]) {
      if (!cases.some((c) => c.slug === slug && c.step === step)) cases.push({ slug, step });
    }
  }
  for (const lang of ['en', 'zh']) for (const width of [360, 390, 430]) {
    const phone = await browser.tab({ width, height: 844, mobile: true });
    await phone.goto(`${base}/`);
    await phone.evaluate(`localStorage.setItem('lang', '${lang}')`);
    for (const { slug, step } of cases) {
      const url = `${base}/voxt/ch/${slug}/${step === 'last' ? '?step=last' : ''}`;
      await phone.goto(url);
      if (step === 'last') {
        await waitFor(phone, `(() => { const m = document.querySelector('.controls .counter')?.textContent.match(/(\\d+)\\s*\\/\\s*(\\d+)/); return m && m[1] === m[2]; })()`);
      } else {
        await waitFor(phone, `document.querySelector('.controls .counter')?.textContent.includes('/')`);
      }
      await sleep(100);
      const g = await phone.evaluate(`(() => {
        const rect = (el) => { const r = el.getBoundingClientRect(); return { t: +r.top.toFixed(2), b: +r.bottom.toFixed(2), l: +r.left.toFixed(2), r: +r.right.toFixed(2), w: +r.width.toFixed(2), h: +r.height.toFixed(2) }; };
        const ctl = document.querySelector('.controls'); const counter = document.querySelector('.controls .counter'); const btns = document.querySelector('.controls .buttons');
        const kids = [...document.querySelectorAll('.controls .buttons > *')].map((el) => ({ cls: el.className || el.tagName, ...rect(el) }));
        const visible = [...document.querySelectorAll('.controls button, .controls a')].filter((el) => { const r = el.getBoundingClientRect(); return r.width && r.height; }).map((el) => ({ cls: el.className || el.tagName, text: el.textContent.replace(/\\s+/g, ' ').trim().slice(0, 24), ...rect(el) }));
        const firstTop = Math.min(...kids.map((k) => k.t));
        const firstRow = kids.filter((k) => Math.abs(k.t - firstTop) < 1);
        const rowWidth = firstRow.length ? Math.max(...firstRow.map((k) => k.r)) - Math.min(...firstRow.map((k) => k.l)) : 0;
        return {
          lang: document.documentElement.dataset.lang, vw: innerWidth, vh: innerHeight,
          counter: counter?.textContent.replace(/\\s+/g, ' ').trim(),
          controls: rect(ctl), counterRect: rect(counter), buttons: rect(btns), kids, visible,
          firstRowWidth: +rowWidth.toFixed(2), rowGap: getComputedStyle(btns).columnGap,
          docH: document.documentElement.scrollHeight,
        };
      })()`);
      const baseline = await phone.evaluate(`(() => {
        document.querySelectorAll('.controls a.chapter').forEach((el) => { el.style.display = 'none'; });
        const ctl = document.querySelector('.controls'); const counter = document.querySelector('.controls .counter');
        return { controlsBottom: +ctl.getBoundingClientRect().bottom.toFixed(2), counterBottom: +counter.getBoundingClientRect().bottom.toFixed(2), controlsHeight: +ctl.getBoundingClientRect().height.toFixed(2) };
      })()`);
      const withBottom = g.controls.b;
      const counterBottom = g.counterRect.b;
      const baselineBottom = baseline.controlsBottom;
      const preExisting = baselineBottom > g.vh + 0.01;
      const noGrowth = withBottom <= baselineBottom + 0.01 && counterBottom <= baseline.counterBottom + 0.01;
      const counterInside = counterBottom <= withBottom + 0.01;
      const fits = withBottom <= g.vh + 0.01 && counterBottom <= g.vh + 0.01;
      const oneRow = g.kids.every((k) => k.h <= 40.01) && g.buttons.h <= 40.01;
      const rowFits = g.firstRowWidth <= g.vw - 24 + 0.5;
      const controlsFitWidth = g.visible.every((v) => v.r <= g.vw - 12 + 0.5 && v.l >= 12 - 0.5);
      check(noGrowth, `${lang} ${width} ${slug} ${step}: link grows controls ${withBottom} vs baseline ${baselineBottom} or counter ${counterBottom} vs ${baseline.counterBottom}`);
      check(counterInside, `${lang} ${width} ${slug} ${step}: counter bottom ${counterBottom} below? controls ${withBottom}`);
      check(oneRow, `${lang} ${width} ${slug} ${step}: chapter link wrapped to a new row (buttons h=${g.buttons.h})`);
      check(rowFits, `${lang} ${width} ${slug} ${step}: first row width ${g.firstRowWidth} > ${g.vw - 24}`);
      check(controlsFitWidth, `${lang} ${width} ${slug} ${step}: visible control past content width`);
      if (!preExisting) {
        check(fits, `${lang} ${width} ${slug} ${step}: controls ${withBottom} or counter ${counterBottom} exceeds viewport ${g.vh}`);
      } else {
        check(withBottom <= baselineBottom + 0.01, `${lang} ${width} ${slug} ${step}: pre-existing overflow worsened ${withBottom} > ${baselineBottom}`);
      }
      phoneRows.push({
        lang, width, slug, step, vh: g.vh, controlsBottom: withBottom, counterBottom,
        baselineControlsBottom: baselineBottom, baselineCounterBottom: baseline.counterBottom,
        buttonsHeight: g.buttons.h, firstRowWidth: g.firstRowWidth, rowGap: g.rowGap,
        chapterLinks: g.kids.filter((k) => String(k.cls).includes('chapter')).map((k) => ({ w: k.w, l: k.l, r: k.r, h: k.h })),
        preExistingOverflow: preExisting, fitsViewport: fits,
      });
    }
    await phone.close();
  }
} finally {
  await browser.close();
}

console.log(JSON.stringify({ boundaries, rows, phoneRows, fails }, null, 2));
if (fails.length) process.exitCode = 1;
