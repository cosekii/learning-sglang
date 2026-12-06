// Audits Voxt Ch.11 Step 1 in the six language/viewport/entry combinations:
// English desktop, Chinese desktop and Chinese 390 px, each opened by ?step=1
// and by ?step=2 -> ArrowLeft. Saves phase 0 / phase 3 DOM states and PNGs.
// usage: node scripts/voxt84-animation-audit.mjs [outDir]
// Needs a dev server on the usual base URL and Node 22+; finds Chrome itself.
import { mkdirSync, writeFileSync } from 'node:fs';
import { launch, sleep } from './lib/browser.mjs';

const BASE = 'http://localhost:4321/learning-sglang/voxt/ch/models-and-app-updates/';
const OUT = process.argv[2] ?? '.bot/out/voxt84-evidence';
mkdirSync(OUT, { recursive: true });

const probe = () => {
  const isZh = document.documentElement.dataset.lang === 'zh';
  const texts = [...document.querySelectorAll('svg text')].map((el) => {
    const r = el.getBoundingClientRect();
    const s = getComputedStyle(el);
    return {
      text: el.textContent,
      x: +r.x.toFixed(1), y: +r.y.toFixed(1), w: +r.width.toFixed(1), h: +r.height.toFixed(1),
      fontSize: +parseFloat(s.fontSize).toFixed(2),
      visible: s.display !== 'none' && s.visibility !== 'hidden' && Number(s.opacity) !== 0,
    };
  }).filter((t) => t.visible && t.text.trim());
  const find = (needle) => texts.find((t) => t.text === needle)?.text ?? null;
  const root = document.querySelector('figure.viz');
  const serverWords = isZh ? ['本地服务器', '第一次用时启动', '没人用', '还没启动'] : ['local server', 'starts on first', '10 min', 'not started yet'];
  const formula = [...document.querySelectorAll('svg text.formula')].map((el) => el.textContent).filter(Boolean);
  return {
    step: root?.getAttribute('data-animation-step'),
    counter: document.querySelector('.counter')?.textContent?.trim() ?? null,
    phase: root?.getAttribute('data-animation-phase'),
    finalPhase: root?.getAttribute('data-animation-final-phase'),
    lang: document.documentElement.dataset.lang,
    width: document.documentElement.clientWidth,
    modelResult: texts.find((t) => t.text === '0 B' || t.text.startsWith('≈ 2.47 GB'))?.text ?? null,
    modelDetail: texts.find((t) => t.text.includes(isZh ? '还没下载' : 'not yet downloaded') || t.text.includes(isZh ? '模型的' : "the model's"))?.text ?? null,
    libraryLine: texts.find((t) => t.text.includes(isZh ? '模型库' : 'model library'))?.text ?? null,
    formula,
    formulaRounded: formula.some((t) => t.includes('≈ 2.47 GB')) && formula.every((t) => !t.includes('2.47 GB') || t.includes('≈ 2.47 GB')),
    footnote: texts.find((t) => t.text.includes(isZh ? 'B = 字节' : 'B = bytes'))?.text ?? null,
    roundingNote: texts.find((t) => t.text.includes(isZh ? '四舍五入' : 'rounded'))?.text ?? null,
    ratioLine: texts.find((t) => t.text.includes('÷ 280,000,000 ≈'))?.text ?? null,
    server: texts.filter((t) => serverWords.some((w) => t.text.includes(w))).map((t) => t.text),
    phoneStart: find('starts on first use · 10 min no use → stop'),
    phoneStartZh: find('第一次用时启动 · 没人用 10 分钟 → 停'),
    badStart: find('starts on use · no use 10 min → stop'),
    ariaLabel: document.querySelector('svg[role="img"]')?.getAttribute('aria-label') ?? null,
    texts,
  };
};

const browser = await launch({ port: 9377 });
const results = [];
const combos = [
  { name: 'en-desktop-direct', lang: 'en', width: 1440, height: 900, entry: 'direct' },
  { name: 'en-desktop-prev', lang: 'en', width: 1440, height: 900, entry: 'prev' },
  { name: 'zh-desktop-direct', lang: 'zh', width: 1440, height: 900, entry: 'direct' },
  { name: 'zh-desktop-prev', lang: 'zh', width: 1440, height: 900, entry: 'prev' },
  { name: 'zh-phone-direct', lang: 'zh', width: 390, height: 844, mobile: true, entry: 'direct' },
  { name: 'zh-phone-prev', lang: 'zh', width: 390, height: 844, mobile: true, entry: 'prev' },
];

for (const c of combos) {
  const page = await browser.tab({ width: c.width, height: c.height, mobile: !!c.mobile });
  if (c.lang === 'zh') {
    await page.goto(BASE + '?step=1');
    await page.evaluate("localStorage.setItem('lang', 'zh')");
  }
  if (c.entry === 'direct') {
    await page.goto(BASE + '?step=1');
  } else {
    await page.goto(BASE + '?step=2');
    await sleep(700);
    await page.press('ArrowLeft');
  }
  const stateNow = () => page.evaluate(`(() => { const r = document.querySelector('figure.viz'); const lang = document.documentElement.dataset.lang; const ready = [...document.querySelectorAll('svg text')].some((el) => el.textContent.includes(lang === 'zh' ? '模型文件' : 'MODEL FILES')); return { phase: Number(r?.dataset.animationPhase), step: Number(r?.dataset.animationStep), counter: document.querySelector('.counter')?.textContent?.trim(), lang, ready }; })()`);
  const waitPhase = async (p) => {
    const started = Date.now();
    while (Date.now() - started < 9000) {
      const st = await stateNow();
      if (st.phase === p && st.step === 0 && st.counter === '01 / 06' && st.lang === c.lang && st.ready) return;
      await sleep(80);
    }
    throw new Error(`phase ${p} / 01 / 06 / ${c.lang} / hydrated not reached`);
  };
  await sleep(600);
  const states = [];
  for (let p = 0; p < 4; p++) {
    for (let attempt = 0; attempt < 3; attempt++) {
      await waitPhase(p);
      const state = await page.evaluate(`(${probe.toString()})()`);
      const shot = await page.screenshot();
      const after = await stateNow();
      if (Number(state.phase) === p && after.phase === p && after.counter === '01 / 06') {
        states.push(state);
        writeFileSync(`${OUT}/${c.name}-p${p}.png`, shot);
        break;
      }
      if (attempt === 2) throw new Error(`phase ${p} changed before capture`);
    }
  }
  const first = states[0], second = states[3];
  results.push({ name: c.name, entry: c.entry, lang: c.lang, viewport: `${c.width}x${c.height}`, states, first, second });
  console.log(c.name, 'phases', states.map((st) => st.phase).join(' -> '), '| detail', JSON.stringify(first.modelDetail), '| server', first.server.length);
  await page.close();
}
browser.close();

const assertions = [];
for (const r of results) {
  const a = (ok, msg) => assertions.push({ combo: r.name, ok, msg });
  const zh = r.lang === 'zh';
  const hasText = (state, needle) => state.texts.some((t) => t.text.includes(needle));
  const num = (s) => Number(s.replace(/,/g, ''));
  const phases = r.states;
  a(phases.map((st) => st.phase).join(',') === '0,1,2,3', `four phases sampled (got ${phases.map((st) => st.phase).join(',')})`);
  a(phases[0].formula.length === 0 && phases[1].formula.length === 0, 'formula is empty in phases 0 and 1');
  a(phases[1].modelResult === '≈ 2.47 GB', `phase 1 model result is 2.47 GB (got ${phases[1].modelResult})`);
  a(phases[2].formula.length > 0 && phases[3].formula.length > 0, 'formula is visible in phases 2 and 3');
  for (const p of [2, 3]) {
    const f = phases[p].formula.join(' ');
    const m = f.match(/([\d,]+) B \+ (?:other(?: files)? )?([\d,]+) B = (?:total )?([\d,]+) B ≈ ([\d.]+) GB/);
    a(!!m, `phase ${p} formula shape (got ${f})`);
    if (m) {
      const left = num(m[1]), right = num(m[2]), total = num(m[3]), gb = Number(m[4]);
      a(left + right === total, `phase ${p} sum ${left} + ${right} = ${total}`);
      a(Math.round(total / 1e9 * 100) / 100 === gb, `phase ${p} GB rounding ${total} / 1e9 -> ${gb}`);
    }
  }
  a(!phases[2].ratioLine, `phase 2 ratio is not visible yet (got ${phases[2].ratioLine})`);
  const ratio = phases[3].ratioLine ?? '';
  const ratioMatch = ratio.match(/([\d,]+) ÷ ([\d,]+) ≈ ([\d.]+)×/);
  a(!!ratioMatch, `phase 3 ratio has operands and result (got ${ratio})`);
  if (ratioMatch) {
    const shown = Number(ratioMatch[3]);
    const calculated = num(ratioMatch[1]) / num(ratioMatch[2]);
    a(Math.round(calculated * 10) / 10 === shown, `phase 3 ratio ${ratioMatch[1]} / ${ratioMatch[2]} -> ${calculated}, shown ${shown}`);
  }
  a(r.first.phase === '0', `first state phase 0 (got ${r.first.phase})`);
  a(r.second.phase === '3', `second state phase 3 (got ${r.second.phase})`);
  a(r.first.step === '0' && r.second.step === '0', 'data-animation-step is 0');
  a(r.first.counter === '01 / 06' && r.second.counter === '01 / 06', `step counter is 01 / 06 (got ${r.first.counter} / ${r.second.counter})`);
  a(r.first.modelResult === '0 B', `phase 0 model result is 0 B (got ${r.first.modelResult})`);
  a(r.second.modelResult === '≈ 2.47 GB', `phase 3 model result is 2.47 GB (got ${r.second.modelResult})`);
  a(r.first.modelDetail?.includes(zh ? '0 个文件 · 还没下载' : '0 files · not yet downloaded'), `phase 0 detail shows nothing downloaded (got ${r.first.modelDetail})`);
  a(r.second.modelDetail?.includes(zh ? '模型的 9 个文件' : "the model's 9 files"), `phase 3 detail names the model's nine files (got ${r.second.modelDetail})`);
  a(r.first.libraryLine?.includes(zh ? '模型库就是' : 'model library is a Mac folder'), `phase 0 defines the model library standalone (got ${r.first.libraryLine})`);
  a(r.second.libraryLine?.includes(zh ? '模型库' : 'model library'), `phase 3 keeps the model library definition (got ${r.second.libraryLine})`);
  a(r.first.formula.length === 0, 'phase 0 formula is empty');
  a(r.second.formula.length > 0, 'phase 3 formula appears');
  a(r.second.formulaRounded === true, 'phase 3 formula uses ≈ 2.47 GB, never = 2.47 GB');
  a(r.second.footnote?.includes(zh ? 'B = 字节' : 'B = bytes') && r.second.footnote?.includes('1 GB = 1,000,000,000 B'), `footnote defines B and the decimal GB (got ${r.second.footnote})`);
  a(hasText(r.second, '1 MB = 1,000,000 B'), 'footnote defines the decimal MB');
  a(hasText(r.second, '280 MB = 280,000,000 B'), 'footnote converts 280 MB to bytes');
  a(hasText(r.second, 'model.safetensors 2,463,307,541 B'), 'formula names model.safetensors');
  a(r.second.roundingNote?.includes(zh ? '四舍五入' : 'rounded'), `stage says 2.47 GB is rounded (got ${r.second.roundingNote})`);
  a(r.first.server.length >= 3 && r.first.server.some((s) => s.includes(zh ? '本地服务器把音频变成文字' : 'local server turns audio into text')), `server card names the local audio-to-text consumer (got ${JSON.stringify(r.first.server)})`);
  a(r.first.server.some((s) => s.includes(zh ? '第一次用时启动' : 'starts on first use')), `server card keeps first-use startup (got ${JSON.stringify(r.first.server)})`);
  a(r.first.server.some((s) => (zh ? s.includes('没人用 10') : s.includes('10 min no use'))), `server card keeps ten-minute idle stop (got ${JSON.stringify(r.first.server)})`);
  if (r.viewport === '390x844') {
    a(!r.first.badStart, 'phone does not drop first from the startup condition');
    a(!!(r.first.phoneStart || r.first.phoneStartZh), 'phone shows first use and idle stop on the same line');
  }
  a(r.first.lang === r.lang, `language is ${r.lang} (got ${r.first.lang})`);
  a(r.first.ariaLabel?.includes(zh ? '把录下的音频变成文字' : 'turns recorded audio into text'), 'ARIA names the audio-to-text consumer');
  a(r.first.ariaLabel?.includes(zh ? '第一次使用时启动' : 'starts on first use'), 'ARIA keeps first-use startup');
  a(r.first.ariaLabel?.includes(zh ? '十分钟没人用后被要求停止' : 'ten minutes with no use'), 'ARIA keeps ten-minute idle stop');
}

const failures = assertions.filter((a) => !a.ok);
writeFileSync(`${OUT}/matrix.json`, JSON.stringify({ results, assertions, failures }, null, 2));
console.log(`assertions ${assertions.length - failures.length}/${assertions.length}, failures ${failures.length}`);
if (failures.length) {
  console.log(failures.map((f) => `${f.combo}: ${f.msg}`).join('\n'));
  process.exit(1);
}
