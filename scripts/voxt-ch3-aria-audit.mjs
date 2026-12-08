// Assert Voxt Ch.3 Step 2's accessible name matches the stage it describes:
// both must show three instants per channel and the averages 18 / 30 / 42, never 54.
// Ten entry groups: English and Chinese desktop, English 360/390/430 px, each by
// ?step=2 and by ?step=3 -> ArrowLeft.
// usage: node scripts/voxt-ch3-aria-audit.mjs [outDir]
// Needs a dev server on the usual base URL and Node 22+; finds Chrome itself.
import { mkdirSync, writeFileSync } from 'node:fs';
import { launch, sleep } from './lib/browser.mjs';

const BASE = process.env.LS_BASE ?? 'http://localhost:4321/learning-sglang/voxt/ch/microphone-to-voice-frames/';
const OUT = process.argv[2] ?? '.bot/out/voxt-ch3-aria';
mkdirSync(OUT, { recursive: true });

const probe = () => {
  const root = document.querySelector('figure.viz');
  const texts = [...document.querySelectorAll('svg text')].map((el) => {
    const s = getComputedStyle(el);
    return { text: el.textContent.trim(), visible: s.display !== 'none' && s.visibility !== 'hidden' && Number(s.opacity) !== 0 };
  }).filter((t) => t.visible && t.text);
  const detailNumbers = texts.filter((t) => /^\d+$/.test(t.text)).map((t) => Number(t.text));
  return {
    step: root?.getAttribute('data-animation-step'),
    phase: Number(root?.getAttribute('data-animation-phase')),
    counter: document.querySelector('.counter')?.textContent?.replace(/\s+/g, ' ').trim() ?? null,
    lang: document.documentElement.dataset.lang,
    ariaLabel: document.querySelector('svg[role="img"]')?.getAttribute('aria-label') ?? null,
    visibleTexts: texts.map((t) => t.text),
    detailNumbers,
    has54: texts.some((t) => t.text === '54'),
  };
};

let browser;
const results = [];
const combos = [
  { name: 'en-desktop', lang: 'en', width: 1200, height: 900 },
  { name: 'zh-desktop', lang: 'zh', width: 1200, height: 900 },
  { name: 'en-360', lang: 'en', width: 360, height: 780, mobile: true },
  { name: 'en-390', lang: 'en', width: 390, height: 844, mobile: true },
  { name: 'en-430', lang: 'en', width: 430, height: 900, mobile: true },
];

try {
  browser = await launch({ port: 9379 });
  for (const c of combos) {
    for (const entry of ['direct', 'prev']) {
      const name = `${c.name}-${entry}`;
      const page = await browser.tab({ width: c.width, height: c.height, mobile: !!c.mobile });
      try {
        await page.goto(BASE + '?step=1');
        await page.evaluate(`localStorage.setItem('lang', '${c.lang}')`);
        if (entry === 'direct') {
          await page.goto(BASE + '?step=2');
        } else {
          await page.goto(BASE + '?step=3');
          await sleep(600);
          await page.press('ArrowLeft');
        }
        const stateNow = () => page.evaluate(`(() => { const r = document.querySelector('figure.viz'); const counter = document.querySelector('.counter')?.textContent?.replace(/\\s+/g, ' ').trim(); return { phase: Number(r?.dataset.animationPhase), step: Number(r?.dataset.animationStep), counter, lang: document.documentElement.dataset.lang, phaseMax: Number(r?.dataset.animationFinalPhase) }; })()`);
        const started = Date.now();
        let finalMax = null;
        let ok = false;
        while (Date.now() - started < 12000) {
          const st = await stateNow();
          if (Number.isFinite(st.phaseMax) && st.phaseMax >= 0) finalMax = st.phaseMax;
          if (st.step === 1 && st.counter === '02 / 10' && st.lang === c.lang && finalMax !== null && st.phase === finalMax) { ok = true; break; }
          await sleep(80);
        }
        if (!ok) throw new Error(`${name}: Step 2 final phase ${finalMax} not reached`);
        await sleep(400); // let the 250 ms fade of the final phase finish
        const state = await page.evaluate(`(${probe.toString()})()`);
        state.finalPhase = finalMax;
        const screenshot = `${OUT}/${name}-final.png`;
        writeFileSync(screenshot, await page.screenshot());
        writeFileSync(`${OUT}/${name}.json`, JSON.stringify(state, null, 2));
        results.push({ name, entry, lang: c.lang, viewport: `${c.width}x${c.height}`, screenshot, state });
        console.log(name, '| step', state.step, '| phase', state.phase, '/', state.finalPhase, '| shot', screenshot);
      } finally {
        await page.close();
      }
    }
  }
} finally {
  browser?.close();
}

const assertions = [];
for (const r of results) {
  const s = r.state;
  const a = (ok, msg) => assertions.push({ combo: r.name, ok, msg });
  const zh = r.lang === 'zh';
  const threeWord = zh ? '三个瞬间' : 'three instants';
  const fourWord = zh ? '四个瞬间' : 'four instants';
  const EXPECTED = [12, 20, 28, 24, 40, 56, 18, 30, 42];
  a(s.step === '1', `data-animation-step is 1 (got ${s.step})`);
  a(s.counter === '02 / 10', `counter is 02 / 10 (got ${s.counter})`);
  a(s.lang === r.lang, `language is ${r.lang} (got ${s.lang})`);
  a(Number.isFinite(s.finalPhase) && s.phase === s.finalPhase, `captured at the final phase ${s.finalPhase} (got ${s.phase})`);
  a(!!s.ariaLabel, 'has an accessible name');
  const aria = s.ariaLabel ?? '';
  a(aria.includes(threeWord), `ARIA says ${threeWord} (got ${aria})`);
  a(!aria.includes(fourWord), `ARIA does not say ${fourWord}`);
  for (const v of ['18', '30', '42']) a(aria.includes(v), `ARIA names average ${v}`);
  a(!/\b54\b/.test(aria), 'ARIA never names 54');
  a(JSON.stringify(s.detailNumbers) === JSON.stringify(EXPECTED), `stage shows the exact ordered values ${JSON.stringify(EXPECTED)} (got ${JSON.stringify(s.detailNumbers)})`);
  a(!s.has54, 'stage never shows 54');
  if (zh) a(aria.includes('18、30、42'), 'Chinese ARIA lists the same 18、30、42 sequence');
  else a(/18, 30 and 42/.test(aria), 'English ARIA lists the same 18, 30 and 42 sequence');
}

const failures = assertions.filter((x) => !x.ok);
writeFileSync(`${OUT}/matrix.json`, JSON.stringify({ results, assertions, failures }, null, 2));
console.log(`assertions ${assertions.length - failures.length}/${assertions.length}, failures ${failures.length}`);
if (failures.length) {
  console.log(failures.map((f) => `${f.combo}: ${f.msg}`).join('\n'));
  process.exit(1);
}
