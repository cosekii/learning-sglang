// Voxt-132 audit: answer-cards-and-sessions Step 3 must scope the
// new-session rule to a Rewrite outside the card's app (session_hotkeys.go
// 192-200), keep the fresh-slot reuse, and mention the card's-own-app
// follow-up in caption, title, detail and aria. Checks English desktop,
// Chinese desktop and Chinese 390 px, direct and previous entry, at the
// step's final phase.
import { mkdirSync, writeFileSync } from 'node:fs';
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
  title: lang === 'en'
    ? "THE CARD'S APP MAY CONTINUE ITS ANSWER"
    : (phone ? '卡片 app 里接着答案' : '卡片 app 里接着答案'),
  detail: lang === 'en'
    ? 'otherwise it starts one unless this session is new'
    : (phone ? '别处或没答案：开新会话' : '其余开新会话；本会话还空着就直接用它'),
  aria: lang === 'en' ? "may continue the card's answer" : '可能接着卡片的答案问',
});

const browser = await launch({ width: 1440, height: 900 });
const keepAlive = setInterval(() => {}, 1000);
const failures = [], rows = [];

try {
  for (const view of views) {
    const want = need(view.lang, view.phone);
    const page = await browser.tab({ width: view.width, height: view.height, mobile: view.phone });
    for (const entry of ['direct', 'previous']) {
      await page.goto(chapter);
      await page.evaluate(`localStorage.setItem('lang', '${view.lang}'); localStorage.setItem('deep', '0')`);
      if (entry === 'direct') await page.goto(`${chapter}?step=3`);
      else { await page.goto(`${chapter}?step=2`); await sleep(1200); await page.press('ArrowRight'); }
      let state = null;
      for (let i = 0; i < 120; i++) {
        state = await page.evaluate(probe);
        if (state.step === '2' && state.phase === String(Number(state.finalPhase))) break;
        await sleep(100);
      }
      const name = `${view.name}-${entry}`;
      const texts = state?.texts || [];
      const has = (needle) => texts.some((t) => t.s.includes(needle));
      const overflow = texts.filter((t) => t.left < -0.5 || t.right > t.w + 0.5);
      const row = { name, step: state?.step, phase: state?.phase, counter: state?.counter, aria: state?.aria, overflow };
      rows.push(row);
      if (!state || state.step !== '2' || state.phase !== String(Number(state.finalPhase))) {
        failures.push(`${name}: step 3 never reached its final phase (${state?.step}/${state?.phase})`);
        continue;
      }
      if (!state.caption.includes(want.caption[0]) || !state.caption.includes(want.caption[1]))
        failures.push(`${name}: caption missing the scoped rule: ${state.caption}`);
      if (!has(want.title)) failures.push(`${name}: title missing "${want.title}"`);
      if (!has(want.detail)) failures.push(`${name}: detail missing "${want.detail}"`);
      if (!state.aria.includes(want.aria)) failures.push(`${name}: aria missing "${want.aria}"`);
      if (state.counter !== '03 / 06') failures.push(`${name}: counter ${state.counter} != 03 / 06`);
      if (overflow.length) failures.push(`${name}: text past the stage: ${JSON.stringify(overflow)}`);
      if (entry === 'direct') {
        writeFileSync(`${out}/${view.name}-final.png`, await page.screenshot());
      }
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
