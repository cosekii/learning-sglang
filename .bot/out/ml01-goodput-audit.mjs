// ML 01 Step 8: two mechanism states, direct/previous entries, desktop/phone and deep-drawer checks.
import { mkdirSync, writeFileSync } from 'node:fs';
import { launch, sleep } from '../../scripts/lib/browser.mjs';

const origin = process.env.BASE ?? 'http://localhost:4323';
const base = `${origin}/learning-sglang/ml-sys/ch/01-measure-inference/`;
const out = new URL('./ml01-goodput-audit/', import.meta.url).pathname;
mkdirSync(out, { recursive: true });
const combos = [
  { name: 'en-desktop', lang: '', tab: {} },
  { name: 'zh-desktop', lang: '&lang=zh', tab: {} },
  { name: 'zh-390', lang: '&lang=zh', tab: { width: 390, height: 844, mobile: true } },
];

const probe = `(() => {
  const fig = document.querySelector('figure.viz');
  const svg = fig.querySelector('svg');
  const visible = (el) => {
    const r = el.getBoundingClientRect();
    let opacity = 1;
    for (let node = el; node && node !== svg; node = node.parentElement) opacity *= Number(getComputedStyle(node).opacity);
    return r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== 'hidden' && opacity > 0.01;
  };
  const texts = [...svg.querySelectorAll('text')].filter(visible);
  const svgRect = svg.getBoundingClientRect();
  const vb = svg.viewBox.baseVal;
  const scale = svgRect.width / vb.width;
  let minFont = Infinity, overlap = 0, out = 0;
  const boxes = texts.map((el) => {
    minFont = Math.min(minFont, parseFloat(getComputedStyle(el).fontSize) * scale);
    return el.getBoundingClientRect();
  });
  for (let i = 0; i < boxes.length; i++) {
    const a = boxes[i];
    if (a.left < svgRect.left - 1 || a.right > svgRect.right + 1) out++;
    for (let j = i + 1; j < boxes.length; j++) {
      const b = boxes[j];
      if (a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1) overlap++;
    }
  }
  const bars = [...svg.querySelectorAll('rect[rx="0.5"],rect[rx="0.3"]')];
  const fills = (fill) => bars.filter((bar) => bar.getAttribute('fill') === fill).length;
  const dialog = document.querySelector('dialog.deep-panel');
  const body = dialog?.querySelector('.deep-body');
  const stage = document.querySelector('.stage').getBoundingClientRect();
  const canvas = document.querySelector('.canvas').getBoundingClientRect();
  return {
    step: fig.dataset.animationStep,
    phase: fig.dataset.animationPhase,
    finalPhase: fig.dataset.animationFinalPhase,
    counter: document.querySelector('.counter')?.textContent?.trim() ?? '',
    language: document.documentElement.dataset.lang,
    texts: texts.map((el) => el.textContent).join('|'),
    minFont: Math.round(minFont * 1000) / 1000,
    overlap,
    out,
    neutralBars: fills('var(--fg)'),
    blueBars: fills('var(--accent)'),
    greyBars: fills('var(--line)'),
    pageOverflow: document.documentElement.scrollWidth - innerWidth,
    stage: [stage.x, stage.y, stage.width, stage.height],
    dialogOpen: dialog?.open ?? false,
    ariaExpanded: document.querySelector('button.deep')?.getAttribute('aria-expanded'),
    deepTitle: dialog?.querySelector('#deep-title')?.textContent ?? '',
    deepText: body?.textContent ?? '',
    deepOverflow: body ? body.scrollWidth - body.clientWidth : 0,
    focusInside: dialog ? dialog.contains(document.activeElement) : null,
    dialogTop: dialog?.getBoundingClientRect().top ?? null,
    canvasVisible: dialog ? canvas.top < dialog.getBoundingClientRect().top && canvas.bottom > 0 : null,
  };
})()`;

const browser = await launch({ port: 0 });
const failures = [];
const states = [];
const finals = {};
const check = (condition, message) => { if (!condition) failures.push(message); };
try {
  for (const combo of combos) {
    for (const entry of ['direct', 'previous']) {
      const page = await browser.tab(combo.tab);
      const name = `${combo.name}-${entry}`;
      await page.goto(base);
      await page.evaluate(`localStorage.setItem('lang', '${combo.lang ? 'zh' : 'en'}')`);
      await page.goto(`${base}?step=${entry === 'direct' ? 8 : 7}`);
      if (entry === 'previous') { await sleep(1800); await page.press('ArrowRight'); }
      await sleep(1500);
      const early = await page.evaluate(probe);
      states.push({ name, moment: 'early', ...early });
      check(early.step === '7' && early.counter.replace(/\s/g, '') === '08/08', `${name}: wrong early identity ${early.step} ${early.counter}`);
      check(early.language === (combo.lang ? 'zh' : 'en'), `${name}: wrong language ${early.language}`);
      check(early.phase === '1', `${name}: early phase ${early.phase}, want 1`);
      check(early.texts.includes('E2E ≤ 250 ms'), `${name}: target missing in phase 1`);
      const blueLegend = combo.lang ? '蓝 = 51 个达标' : 'blue = 51 on target';
      const greyLegend = combo.lang ? '灰 = 49 个超标' : 'grey = 49 over target';
      check(!early.texts.includes(blueLegend) && !early.texts.includes(greyLegend), `${name}: colour legends precede their bars`);
      check(early.neutralBars === 100 && early.blueBars === 0 && early.greyBars === 0, `${name}: bars changed before the target phase`);
      writeFileSync(`${out}${name}-early.png`, await page.screenshot());

      await sleep(3500);
      const final = await page.evaluate(probe);
      states.push({ name, moment: 'final', ...final });
      check(final.step === '7' && final.counter.replace(/\s/g, '') === '08/08', `${name}: wrong final identity`);
      check(final.phase === final.finalPhase && final.phase === '4', `${name}: phase ${final.phase} != final 4`);
      check(final.blueBars === 51 && final.greyBars === 49 && final.neutralBars === 0, `${name}: wrong final bar partition ${final.blueBars}/${final.greyBars}/${final.neutralBars}`);
      for (const text of ['51 ÷ 20 = 2.55 requests/s', '100 ÷ 20 = 5 requests/s', 'GOODPUT', 'GPU']) check(final.texts.includes(text), `${name}: missing ${text}`);
      check(final.texts.includes(combo.lang ? '已存 token 历史' : 'token history'), `${name}: closing card uses unexplained KV`);
      const countText = combo.lang
        ? (combo.name === 'zh-390' ? '51 个达标 · 49 个超标' : '51 个达标 + 49 个超标 = 100')
        : (combo.name === 'zh-390' ? '51 on target · 49 over target' : '51 on target + 49 over target = 100');
      check(final.texts.includes(countText), `${name}: missing 51/49 count`);
      check(final.minFont >= 10, `${name}: minimum font ${final.minFont}`);
      check(final.overlap === 0 && final.out === 0 && final.pageOverflow <= 0, `${name}: overlap=${final.overlap} svgOut=${final.out} pageOverflow=${final.pageOverflow}`);
      if (finals[combo.name] && finals[combo.name] !== final.texts) failures.push(`${name}: direct/previous final states differ`);
      finals[combo.name] ??= final.texts;
      writeFileSync(`${out}${name}-final.png`, await page.screenshot());

      const stageBefore = final.stage;
      await page.evaluate(`document.querySelector('button.deep').click()`);
      await sleep(400);
      const deep = await page.evaluate(probe);
      states.push({ name, moment: 'deep', ...deep });
      check(deep.dialogOpen && deep.ariaExpanded === 'true' && deep.focusInside, `${name}: modal/focus not open`);
      check(deep.deepTitle.includes('8') && deep.deepText.includes('250 ms') && deep.deepText.includes('2.55'), `${name}: wrong deep section`);
      check(JSON.stringify(deep.stage) === JSON.stringify(stageBefore), `${name}: drawer resized stage`);
      check(deep.deepOverflow <= 1 && deep.pageOverflow <= 0 && deep.minFont >= 10, `${name}: deep overflow/font failure`);
      if (combo.name === 'zh-390') check(deep.canvasVisible && deep.dialogTop > 0, `${name}: drawer covers the whole slide`);
      if (entry === 'direct') writeFileSync(`${out}${name}-deep.png`, await page.screenshot());
      await page.press('Escape');
      await sleep(250);
      const focusReturned = await page.evaluate(`document.activeElement === document.querySelector('button.deep')`);
      check(focusReturned, `${name}: focus did not return to Deep dive`);
      await page.close();
    }
  }
} finally {
  await browser.close();
}
const report = { failures, states };
writeFileSync(`${out}report.json`, JSON.stringify(report, null, 2));
console.log(JSON.stringify({ failures, stateCount: states.length }, null, 2));
process.exit(failures.length ? 1 : 0);
