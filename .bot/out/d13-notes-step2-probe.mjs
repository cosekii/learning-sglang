// Ch.44 notes Step 2: prove the dictation run shows one History row (pinned inHistory, run.go:577-586),
// in EN/ZH at desktop and phone, and capture the settled stage.
import { mkdirSync, writeFileSync } from 'node:fs';
import { launch, sleep } from '../../scripts/lib/browser.mjs';

const base = process.env.BASE || 'http://localhost:4331/learning-sglang/voxt/ch/notes/';
const out = '.bot/out/d13-notes-step2';
mkdirSync(out, { recursive: true });

const configs = [
  { tag: 'en-desktop', lang: 'en', w: 1440, h: 900, mobile: false, row: /History · 1 row/, empty: /History · empty/, aria: /writes one History row/, cap: /and writes a History row/ },
  { tag: 'zh-desktop', lang: 'zh', w: 1440, h: 900, mobile: false, row: /历史 · 一条/, empty: /历史 · 空/, aria: /并写一条历史/, cap: /并写一条历史/ },
  { tag: 'en-phone', lang: 'en', w: 390, h: 844, mobile: true, row: /History · 1 row/, empty: /History · empty/, aria: /writes one History row/, cap: /and writes a History row/ },
  { tag: 'zh-phone', lang: 'zh', w: 390, h: 844, mobile: true, row: /历史 · 一条/, empty: /历史 · 空/, aria: /并写一条历史/, cap: /并写一条历史/ },
];

const results = [];
let browser;
try {
  browser = await launch({ port: 9333 });
  for (const c of configs) {
    const tab = await browser.tab({ width: c.w, height: c.h, mobile: c.mobile });
    try {
      await tab.goto(base);
      await tab.evaluate(`localStorage.setItem('lang', ${JSON.stringify(c.lang)})`);
      await tab.goto(base + '?step=2');
      await sleep(4200);
      const r = await tab.evaluate(`(() => {
        const viz = document.querySelector('figure.viz');
        const svg = viz && viz.querySelector('svg');
        const caption = document.querySelector('.caption');
        const loops = viz && viz.querySelector('.loops');
        const stage = viz ? viz.innerText : '';
        return {
          phase: viz && viz.dataset.animationPhase,
          finalPhase: viz && viz.dataset.animationFinalPhase,
          counter: (document.querySelector('.counter') || {}).textContent,
          hydrated: !!(loops && loops.style.fontSize),
          stage,
          aria: svg ? svg.getAttribute('aria-label') : '',
          caption: caption ? caption.innerText : '',
        };
      })()`);
      const fails = [];
      if (!r.hydrated) fails.push('not hydrated');
      if (r.phase !== r.finalPhase) fails.push(`phase ${r.phase} != final ${r.finalPhase}`);
      if (!c.row.test(r.stage)) fails.push('no one-row line');
      if (c.empty.test(r.stage)) fails.push('stale empty-history line');
      if (!c.aria.test(r.aria)) fails.push('aria missing one-row claim');
      if (c.row.test(r.aria) === false && !c.aria.test(r.aria)) fails.push('aria mismatch');
      if (!c.cap.test(r.caption)) fails.push('caption missing History row');
      const png = await tab.screenshot();
      writeFileSync(`${out}/${c.tag}-s2-final.png`, png);
      results.push({ tag: c.tag, ...r, fails });
      console.log(`${c.tag} ${fails.length ? 'FAIL ' + fails.join('; ') : 'ok'} phase=${r.phase}/${r.finalPhase} counter=${JSON.stringify(r.counter)} hydrated=${r.hydrated}`);
    } finally {
      await tab.close();
    }
  }
} finally {
  if (browser) await browser.close();
}
writeFileSync(`${out}/report.json`, JSON.stringify(results, null, 2));
if (results.some((r) => r.fails.length)) process.exitCode = 1;
