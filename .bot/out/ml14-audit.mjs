// ML 14 chapter audit: selected steps × {en-desktop, zh-desktop, zh-390} × {direct ?step=N, prev-step ArrowRight}.
// Two mechanism states per combo (early phase and settled final). Checks counter, data-animation-step,
// phase progression, min visible font, text overlap, SVG overflow; direct and prev final states must match.
// ML-175 also requires the Step 4 → 5 evidence boundary on every direct entry.
import { launch, sleep } from '../../scripts/lib/browser.mjs';
import { mkdirSync, writeFileSync } from 'node:fs';

const base = process.env.BASE || 'http://localhost:4872/learning-sglang/ml-sys/ch/14-profile-rl-systems/';
const outDir = process.env.OUT ? `${process.env.OUT}/` : new URL('./ml14-audit/', import.meta.url).pathname;
mkdirSync(outDir, { recursive: true });
const steps = process.env.STEPS?.split(',').map(Number) ?? [1, 2, 3, 4, 5, 6, 7, 8, 9];
const viewports = [
  { name: 'en-desktop', lang: '', tab: {} },
  { name: 'zh-desktop', lang: '&lang=zh', tab: {} },
  { name: 'en-390', lang: '', tab: { width: 390, height: 844, mobile: true } },
  { name: 'zh-360', lang: '&lang=zh', tab: { width: 360, height: 844, mobile: true } },
  { name: 'zh-390', lang: '&lang=zh', tab: { width: 390, height: 844, mobile: true } },
  { name: 'zh-430', lang: '&lang=zh', tab: { width: 430, height: 844, mobile: true } },
];
const earlyMs = 900; // phase 0, before the first 1400 ms tick
const settleMs = 7600; // phases at 1400 ms; 4 phases -> final at 4200 ms, plus margin

const probe = `(() => {
  const fig = document.querySelector('figure.viz');
  const svg = fig.querySelector('svg');
  const counter = document.querySelector('.counter, [class*="counter"]')?.textContent?.trim() ?? '';
  const texts = [...svg.querySelectorAll('text')].filter((el) => {
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0;
  });
  const svgRect = svg.getBoundingClientRect();
  const vb = svg.viewBox.baseVal;
  const scale = svgRect.width / vb.width;
  let minFont = Infinity;
  const boxes = texts.map((el) => {
    minFont = Math.min(minFont, parseFloat(getComputedStyle(el).fontSize) * scale);
    return { r: el.getBoundingClientRect() };
  });
  let overlap = 0, out = 0;
  const overlapPairs = [];
  for (let i = 0; i < boxes.length; i++) {
    const a = boxes[i].r;
    if (a.left < svgRect.left - 1 || a.right > svgRect.right + 1) out++;
    for (let j = i + 1; j < boxes.length; j++) {
      const b = boxes[j].r;
      if (a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1) {
        overlap++;
        overlapPairs.push(texts[i].textContent + ' <-> ' + texts[j].textContent);
      }
    }
  }
  const caption = document.querySelector('.caption');
  return {
    step: fig.dataset.animationStep,
    phase: Number(fig.dataset.animationPhase),
    finalPhase: Number(fig.dataset.animationFinalPhase),
    counter,
    textCount: texts.length,
    texts: texts.map((el) => el.textContent).join('|'),
    minFont: Math.round(minFont * 1000) / 1000,
    overlap,
    overlapPairs,
    out,
    aria: svg.getAttribute('aria-label') ?? '',
    caption: caption?.textContent?.trim() ?? '',
    captionClipped: caption ? caption.scrollHeight > caption.clientHeight + 1 : true,
    language: document.documentElement.dataset.lang,
    pageOverflow: document.documentElement.scrollWidth - innerWidth,
    svgHeight: svgRect.height,
    captionTop: caption?.getBoundingClientRect().top ?? 0,
    controlsBottom: document.querySelector('.controls')?.getBoundingClientRect().bottom ?? 0,
    documentHeight: document.documentElement.scrollHeight,
  };
})()`;

const browser = await launch({ port: 0 });
const failures = [];
const report = [];
const ordinaryFinals = new Map();
for (const step of steps) {
  const finals = {};
  for (const vp of viewports) {
    for (const entry of ['direct', 'prev']) {
      const page = await browser.tab(vp.tab);
      await page.goto(base);
      await page.evaluate(`localStorage.setItem('lang', '${vp.lang ? 'zh' : 'en'}')`);
      const url = `${base}?step=${step}`;
      await page.goto(entry === 'direct' ? url : url.replace(`step=${step}`, `step=${step - 1}`));
      if (entry === 'prev') {
        if (step === 1) { await page.close(); continue; }
        await sleep(2000);
        await page.press('ArrowRight');
      }
      await sleep(earlyMs);
      const early = await page.evaluate(probe);
      await sleep(settleMs - earlyMs);
      const final = await page.evaluate(probe);
      const key = `s${step}/${vp.name}/${entry}`;
      report.push({ key, early: { ...early, texts: undefined }, final: { ...final, texts: undefined } });
      if (final.step !== String(step - 1)) failures.push(`${key}: data-animation-step=${final.step}, want ${step - 1}`);
      if (!final.counter.startsWith(`0${step} / 09`)) failures.push(`${key}: counter "${final.counter}"`);
      if (final.phase !== final.finalPhase) failures.push(`${key}: final phase ${final.phase} != ${final.finalPhase}`);
      if (final.language !== (vp.lang ? 'zh' : 'en')) failures.push(`${key}: language ${final.language}`);
      if (!final.aria.includes(final.caption) || final.captionClipped || final.pageOverflow > 1) failures.push(`${key}: ARIA, caption or page overflow`);
      if (final.textCount <= early.textCount && final.finalPhase > 1) failures.push(`${key}: texts ${early.textCount} -> ${final.textCount}, no reveal`);
      if (final.overlap > 0) failures.push(`${key}: ${final.overlap} text overlaps`);
      if (final.out > 0) failures.push(`${key}: ${final.out} texts past SVG edge`);
      if (final.minFont < 10) failures.push(`${key}: min font ${final.minFont} CSS px`);
      if (vp.tab.mobile && (step === 4 || step === 5) && final.controlsBottom > 844) failures.push(`${key}: controls bottom ${final.controlsBottom} > 844`);
      if (entry === 'direct' && (step === 4 || step === 5)) {
        const required = step === 4
          ? (vp.lang ? [vp.tab.mobile ? '第 67 步上限 600' : '第 67 步使用上限 600', '下一步：独立上限实验'] : vp.tab.mobile ? ['cap 600 here', 'Next: separate cap test'] : ['step 67 used cap 600', 'Next: a separate cap experiment'])
          : (vp.lang ? ['独立于第 67 步', '没证明第 67 步顶到上限'] : vp.tab.mobile ? ['separate from step 67', 'not shown: step-67 cap hit or CPU-reward fix'] : ['separate from step 67', 'does not show a step-67 cap hit or a CPU-reward fix']);
        for (const text of required) if (!final.texts.includes(text)) failures.push(`${key}: missing ML-175 bridge "${text}"`);
        if (/same GSM8K run|同一 GSM8K 运行/.test(final.texts)) failures.push(`${key}: still merges the anomaly and cap experiment into one run`);
      }
      if (finals[vp.name] && finals[vp.name] !== final.texts) failures.push(`${key}: final state differs between entries`);
      finals[vp.name] = finals[vp.name] ?? final.texts;
      if (entry === 'direct') ordinaryFinals.set(`${step}/${vp.name}`, final);
      if (entry === 'direct' && ((vp.name === 'zh-desktop' && (step === 1 || step === 6)) || step === 4 || step === 5)) {
        writeFileSync(`${outDir}${vp.name}-s${step}.png`, await page.screenshot());
      }
      await page.close();
    }
  }
}

for (const step of steps.filter((value) => value === 4 || value === 5)) {
  for (const vp of [viewports[0], viewports.find((candidate) => candidate.name === 'zh-390')]) {
    const page = await browser.tab({ ...vp.tab, reducedMotion: true });
    const key = `s${step}/${vp.name}/reduced`;
    await page.goto(base);
    await page.evaluate(`localStorage.setItem('lang', '${vp.lang ? 'zh' : 'en'}')`);
    await page.goto(`${base}?step=${step}`);
    await sleep(earlyMs);
    const final = await page.evaluate(probe);
    report.push({ key, reduced: true, final: { ...final, texts: undefined } });
    const ordinary = ordinaryFinals.get(`${step}/${vp.name}`);
    const withoutLoops = (text = '') => text.replace(/^(loops · red = current|循环 · 红 = 当前)\|/, '');
    if (final.phase !== final.finalPhase) failures.push(`${key}: final phase ${final.phase} != ${final.finalPhase}`);
    if (!ordinary || withoutLoops(final.texts) !== withoutLoops(ordinary.texts)) failures.push(`${key}: reduced-motion final mechanism differs`);
    if (final.overlap > 0 || final.out > 0 || final.minFont < 10) failures.push(`${key}: geometry ${final.overlap}/${final.out}/${final.minFont}`);
    if (vp.tab.mobile && final.controlsBottom > 844) failures.push(`${key}: controls bottom ${final.controlsBottom} > 844`);
    writeFileSync(`${outDir}${vp.name}-s${step}-reduced.png`, await page.screenshot());
    await page.close();
  }
}

writeFileSync(`${outDir}report.json`, JSON.stringify({ failures, report }, null, 2));
await browser.close();
console.log(`${report.length} states probed`);
console.log(failures.length ? `FAILURES:\n${failures.join('\n')}` : 'ALL PASS');
process.exit(failures.length ? 1 : 0);
