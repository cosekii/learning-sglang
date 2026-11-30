// ML-22: reproduce Voxt 03's 16 deep states and regress the shared drawer in all four books.
import { mkdirSync, writeFileSync } from 'node:fs';
import { launch, sleep } from '../../scripts/lib/browser.mjs';

const origin = process.env.BASE ?? 'http://localhost:4323';
const root = `${origin}/learning-sglang`;
const out = new URL('./ml22-focus-audit/', import.meta.url).pathname;
mkdirSync(out, { recursive: true });
const combos = [
  { name: 'en-desktop', lang: 'en', tab: {} },
  { name: 'zh-desktop', lang: 'zh', tab: {} },
  { name: 'en-390', lang: 'en', tab: { width: 390, height: 844, mobile: true } },
  { name: 'zh-390', lang: 'zh', tab: { width: 390, height: 844, mobile: true } },
];
const regressions = [
  { book: 'ch', slug: '02-attention', step: 1 },
  { book: 'omni', slug: '14-slow-reader-backpressure', step: 7 },
  { book: 'ml-sys', slug: '06-slime-rollout-loop', step: 1 },
].flatMap((chapter) => combos.filter((combo) => combo.name === 'en-desktop' || combo.name === 'zh-390').map((combo) => ({ ...chapter, combo })));

const probe = `(() => {
  const dialog = document.querySelector('dialog.deep-panel');
  const svg = document.querySelector('figure.viz svg');
  const svgRect = svg.getBoundingClientRect();
  const vb = svg.viewBox.baseVal;
  const scale = svgRect.width / vb.width;
  const texts = [...svg.querySelectorAll('text')].filter((el) => {
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== 'hidden' && Number(getComputedStyle(el).opacity) > 0.01;
  });
  const stage = document.querySelector('.stage').getBoundingClientRect();
  const canvas = document.querySelector('.canvas').getBoundingClientRect();
  const body = dialog?.querySelector('.deep-body');
  const caption = document.querySelector('.caption');
  const captionSpan = caption?.querySelector('span');
  const captionLineHeight = caption ? parseFloat(getComputedStyle(caption).lineHeight) : 0;
  const captionHeight = captionSpan?.getBoundingClientRect().height ?? 0;
  return {
    counter: document.querySelector('.counter')?.textContent?.replace(/\\s/g, '') ?? '',
    language: document.documentElement.dataset.lang,
    stage: [stage.x, stage.y, stage.width, stage.height],
    minFont: Math.min(...texts.map((el) => parseFloat(getComputedStyle(el).fontSize) * scale)),
    captionLines: captionLineHeight ? Math.round(captionHeight / captionLineHeight) : null,
    captionHeight,
    captionLineHeight,
    dialogOpen: dialog?.open ?? false,
    dialogTop: dialog?.getBoundingClientRect().top ?? null,
    ariaExpanded: document.querySelector('button.deep')?.getAttribute('aria-expanded'),
    deepOverflow: body ? body.scrollWidth - body.clientWidth : 0,
    pageOverflow: document.documentElement.scrollWidth - innerWidth,
    canvasVisible: dialog ? canvas.top < dialog.getBoundingClientRect().top && canvas.bottom > 0 : null,
    focusInside: dialog ? dialog.contains(document.activeElement) : null,
  };
})()`;
const active = `(() => ({
  tag: document.activeElement?.tagName,
  className: document.activeElement?.className,
  text: document.activeElement?.textContent?.trim().slice(0, 60),
  inside: document.querySelector('dialog.deep-panel')?.contains(document.activeElement) ?? false,
}))()`;

const browser = await launch({ port: 0 });
const failures = [];
const states = [];
const check = (condition, message) => { if (!condition) failures.push(message); };
async function audit(page, name, lang, phone, screenshot) {
  const before = await page.evaluate(probe);
  await page.evaluate(`document.querySelector('button.deep').click()`);
  await sleep(300);
  const opened = await page.evaluate(probe);
  check(opened.dialogOpen && opened.ariaExpanded === 'true' && opened.focusInside, `${name}: dialog did not open with focus inside`);
  check(JSON.stringify(opened.stage) === JSON.stringify(before.stage), `${name}: drawer resized the stage`);
  check(opened.pageOverflow <= 0, `${name}: page overflow ${opened.pageOverflow}`);
  if (phone) check(opened.dialogTop > 0 && opened.canvasVisible, `${name}: drawer covers the whole slide`);
  else {
    check(opened.minFont >= 10, `${name}: minimum visible SVG font ${opened.minFont}`);
    check(opened.captionLines !== null && opened.captionLines <= 3, `${name}: open-drawer caption has ${opened.captionLines} lines`);
  }

  const tabs = [];
  for (let i = 0; i < 8; i++) {
    await page.press('Tab');
    const current = await page.evaluate(active);
    tabs.push(current);
    check(current.inside && current.tag !== 'BODY', `${name}: Tab ${i + 1} escaped to ${current.tag}`);
  }
  await page.evaluate(`(() => {
    const items = [...document.querySelector('dialog.deep-panel').querySelectorAll('button:not(:disabled), a[href], [tabindex="0"]')];
    items.at(-1)?.focus();
  })()`);
  await page.press('Tab');
  const wrapped = await page.evaluate(active);
  check(wrapped.inside && wrapped.className.includes('close'), `${name}: last-to-first wrap failed`);
  let stepChange = null;
  if (name === 'ch-s1-zh-390') {
    await page.evaluate(`document.querySelector('.deep-body a').focus()`);
    await page.press('ArrowRight');
    await sleep(300);
    stepChange = await page.evaluate(`({
      focusInside: document.querySelector('dialog.deep-panel').contains(document.activeElement),
      title: document.querySelector('#deep-title').textContent,
    })`);
    check(stepChange.focusInside && stepChange.title.includes('第 2'), `${name}: step change lost focus ${JSON.stringify(stepChange)}`);
  }
  if (screenshot) writeFileSync(`${out}${name}-deep.png`, await page.screenshot());
  await page.press('Escape');
  await sleep(200);
  check(await page.evaluate(`document.activeElement === document.querySelector('button.deep')`), `${name}: focus did not return to Deep dive`);
  states.push({ name, ...opened, language: lang, tabs, wrapped, stepChange });
}

try {
  for (const step of [5, 6]) {
    for (const combo of combos) {
      for (const entry of ['direct', 'previous']) {
        const page = await browser.tab(combo.tab);
        const name = `voxt03-s${step}-${combo.name}-${entry}`;
        const base = `${root}/voxt/ch/microphone-to-voice-frames/`;
        await page.goto(base);
        await page.evaluate(`localStorage.setItem('lang', '${combo.lang}')`);
        await page.goto(`${base}?step=${entry === 'direct' ? step : step - 1}`);
        await sleep(1200);
        if (entry === 'previous') { await page.press('ArrowRight'); await sleep(400); }
        const identity = await page.evaluate(probe);
        check(identity.counter === `${String(step).padStart(2, '0')}/08`, `${name}: wrong counter ${identity.counter}`);
        check(identity.language === combo.lang, `${name}: wrong language ${identity.language}`);
        await audit(page, name, combo.lang, combo.tab.mobile, step === 5 && entry === 'direct');
        await page.close();
      }
    }
  }
  for (const item of regressions) {
    const page = await browser.tab(item.combo.tab);
    const name = `${item.book}-s${item.step}-${item.combo.name}`;
    const base = `${root}${item.book === 'ch' ? '' : `/${item.book}`}/ch/${item.slug}/`;
    await page.goto(base);
    await page.evaluate(`localStorage.setItem('lang', '${item.combo.lang}')`);
    await page.goto(`${base}?step=${item.step}`);
    await sleep(1400);
    const identity = await page.evaluate(probe);
    check(identity.counter.startsWith(String(item.step).padStart(2, '0')), `${name}: wrong counter ${identity.counter}`);
    await audit(page, name, item.combo.lang, item.combo.tab.mobile, true);
    await page.close();
  }
} finally {
  await browser.close();
}
const report = { failures, stateCount: states.length, targetStateCount: 16, regressionStateCount: regressions.length, states };
writeFileSync(`${out}report.json`, JSON.stringify(report, null, 2));
console.log(JSON.stringify({ failures, stateCount: states.length, targetStateCount: 16, regressionStateCount: regressions.length }, null, 2));
process.exit(failures.length ? 1 : 0);
