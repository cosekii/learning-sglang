// Voxt-132 audit: answer-cards-and-sessions Step 3.
// The rule must put "once used" / "用过才" in the same desktop and phone
// title (review.md:2456 rejects leaving it to the next line), keep the
// in-card follow-up and fresh-slot reuse, and show two mechanism states
// (phase 2 with one chip, final phase 5 with the second chip) for English
// desktop, Chinese desktop and Chinese 390 px, through direct and previous
// entry. Sources: session_hotkeys.go:192-200, session_slots.go:171-201 and
// :182-184, session_slots_test.go:577-595.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { launch, sleep } from '../../scripts/lib/browser.mjs';

const base = 'http://localhost:4321/learning-sglang';
const chapter = `${base}/voxt/ch/answer-cards-and-sessions/`;
const out = '.bot/out/voxt132-audit';
mkdirSync(out, { recursive: true });

const probe = `(() => {
  const viz = document.querySelector('.viz');
  const svg = viz?.querySelector('svg');
  const sr = svg?.getBoundingClientRect();
  const texts = [...(svg?.querySelectorAll('text') || [])].map((t) => {
    const r = t.getBoundingClientRect();
    return { s: t.textContent.replace(/\\s+/g, ' ').trim(), left: r.left - (sr?.left || 0), right: r.right - (sr?.left || 0), w: sr?.width || 0 };
  });
  return {
    step: viz?.getAttribute('data-animation-step'),
    phase: viz?.getAttribute('data-animation-phase'),
    finalPhase: viz?.getAttribute('data-animation-final-phase'),
    counter: (document.querySelector('.counter')?.textContent || '').replace(/\\s+/g, ' ').trim(),
    caption: (document.querySelector('.caption')?.textContent || '').replace(/\\s+/g, ' ').trim(),
    aria: svg?.getAttribute('aria-label') || '',
    texts,
  };
})()`;

const views = [
  { name: 'en-desktop', lang: 'en', width: 1440, height: 900, phone: false },
  { name: 'zh-desktop', lang: 'zh', width: 1440, height: 900, phone: false },
  { name: 'zh-390', lang: 'zh', width: 390, height: 844, phone: true },
];

const need = (lang, phone) => ({
  caption: lang === 'en'
    ? ["in the card's app Rewrite may continue its answer", 'Elsewhere, or with nothing to continue, it starts a new session unless this is empty']
    : ['卡片那个 app 里改写接着答案问', '在别处，或没有答案可接，就开新会话'],
  used: lang === 'en' ? /ONCE USED/i : /用过才/,
  aria: lang === 'en' ? "may continue the card's answer" : '可能接着卡片的答案问',
});

const browser = await launch({ width: 1440, height: 900 });
const keepAlive = setInterval(() => {}, 1000);
const failures = [], rows = [];

const mdxEn = readFileSync('src/pages/voxt/ch/answer-cards-and-sessions.mdx', 'utf8');
const mdxZh = readFileSync('src/pages/voxt/ch/answer-cards-and-sessions.mdx', 'utf8');
if (!mdxEn.includes('a session still new keeps the answer (`session_slots.go:182-184`)'))
  failures.push('MDX EN: fresh-slot reuse not cited to session_slots.go:182-184');
if (!mdxEn.includes('session_answer.go:249-257`, `session_slots_test.go:577-595`'))
  failures.push('MDX EN: follow-up claim not cited to session_slots_test.go:577-595');
if (!mdxZh.includes('还没用过的会话直接留下这个答案（`session_slots.go:182-184`）'))
  failures.push('MDX ZH: fresh-slot reuse not cited to session_slots.go:182-184');

try {
  for (const view of views) {
    const want = need(view.lang, view.phone);
    const page = await browser.tab({ width: view.width, height: view.height, mobile: view.phone });
    for (const entry of ['direct', 'previous']) {
      await page.goto(chapter);
      await page.evaluate(`localStorage.setItem('lang', '${view.lang}'); localStorage.setItem('deep', '0')`);
      if (entry === 'direct') await page.goto(`${chapter}?step=3`);
      else { await page.goto(`${chapter}?step=2`); await sleep(1200); await page.press('ArrowRight'); }
      const name = `${view.name}-${entry}`;
      let before = null, after = null;
      for (let i = 0; i < 160; i++) {
        const state = await page.evaluate(probe);
        if (state.step === '2' && state.phase === '2' && !before) {
          before = state;
          writeFileSync(`${out}/${name}-before.png`, await page.screenshot());
        }
        if (state.step === '2' && state.phase === String(Number(state.finalPhase))) {
          after = state;
          writeFileSync(`${out}/${name}-after.png`, await page.screenshot());
          break;
        }
        await sleep(100);
      }
      const chips = (s, lang) => (s?.texts || []).filter((t) => (lang === 'en' ? /^2 New session/.test(t.s) : /^2 新/.test(t.s)));
      const note = (s, lang) => (s?.texts || []).some((t) => (lang === 'en' ? t.s.includes('added session 2') : t.s.includes('多出会话 2')));
      const overflow = (s) => (s?.texts || []).filter((t) => t.left < -0.5 || t.right > t.w + 0.5);
      const row = {
        name,
        before: before && { phase: before.phase, counter: before.counter, title: (before.texts || []).find((t) => want.used.test(t.s))?.s, chips: chips(before, view.lang).map((t) => t.s) },
        after: after && { phase: after.phase, counter: after.counter, title: (after.texts || []).find((t) => want.used.test(t.s))?.s, chips: chips(after, view.lang).map((t) => t.s), note: note(after, view.lang) },
        overflowBefore: overflow(before),
        overflowAfter: overflow(after),
      };
      rows.push(row);
      if (!before) failures.push(`${name}: never captured phase 2 (one chip)`);
      if (!after) failures.push(`${name}: never reached the final phase`);
      for (const [label, s] of [['before', before], ['after', after]]) {
        if (!s) continue;
        if (!s.caption.includes(want.caption[0]) || !s.caption.includes(want.caption[1]))
          failures.push(`${name} ${label}: caption missing the scoped rule: ${s.caption}`);
        if (!s.aria.includes(want.aria)) failures.push(`${name} ${label}: aria missing "${want.aria}"`);
        if (!(s.texts || []).some((t) => want.used.test(t.s)))
          failures.push(`${name} ${label}: rule line lacks the use condition (once used / 用过才)`);
        if (overflow(s).length) failures.push(`${name} ${label}: text past the stage: ${JSON.stringify(overflow(s))}`);
        if (s.counter !== '03 / 06') failures.push(`${name} ${label}: counter ${s.counter} != 03 / 06`);
      }
      if (before && chips(before, view.lang).length !== 0) failures.push(`${name}: phase 2 already has the second chip`);
      if (after && chips(after, view.lang).length === 0) failures.push(`${name}: final phase has no second chip`);
      if (after && !note(after, view.lang)) failures.push(`${name}: final phase has no elsewhere note`);
      if (before && note(before, view.lang)) failures.push(`${name}: phase 2 already has the elsewhere note (held state wrong)`);
    }
    await page.close();
  }
} finally {
  clearInterval(keepAlive);
  await browser.close();
}

const report = { chapter: 'voxt/answer-cards-and-sessions', step: 3, failures, rows };
writeFileSync(`${out}/report.json`, JSON.stringify(report, null, 2));
console.log(JSON.stringify({ failures, rows }, null, 2));
if (failures.length) process.exit(1);
