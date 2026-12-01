import { mkdirSync, writeFileSync } from 'node:fs';
import { launch, sleep } from '../../scripts/lib/browser.mjs';

const base = process.env.BASE || 'http://localhost:4472/learning-sglang';
const out = '.bot/out/z21b-audit';
mkdirSync(out, { recursive: true });
const browser = await launch({ port: 9447 });
let page;
const failures = [];
const records = [];

async function waitFor(expression, timeout = 15000) {
  const start = Date.now();
  while (Date.now() - start < timeout) {
    if (await page.evaluate(expression)) return;
    await sleep(100);
  }
  throw new Error(`Timed out: ${expression}`);
}

async function snapshot(lang, entry, moment) {
  const state = await page.evaluate(`(() => {
    const figure = document.querySelector('figure.viz');
    const svg = figure?.querySelector('svg');
    return {
      url: location.pathname + location.search,
      viewport: innerWidth,
      step: figure?.dataset.animationStep,
      phase: Number(figure?.dataset.animationPhase),
      finalPhase: Number(figure?.dataset.animationFinalPhase),
      counter: document.querySelector('.counter')?.textContent?.replace(/\\s+/g, ' ').trim(),
      text: [...(svg?.querySelectorAll('text') || [])].map((node) => node.textContent),
      groups: [...(svg?.querySelectorAll('g') || [])].map((node, index) => [index, node.getAttribute('opacity'), getComputedStyle(node).opacity]),
      minFont: (() => {
        if (!svg) return 0;
        const scale = svg.getBoundingClientRect().width / svg.viewBox.baseVal.width;
        const sizes = [...svg.querySelectorAll('text')].filter((node) => {
          let opacity = 1;
          for (let el = node; el && el !== svg; el = el.parentElement) opacity *= Number(getComputedStyle(el).opacity);
          return opacity > 0.05 && getComputedStyle(node).visibility !== 'hidden' && node.getBoundingClientRect().width > 0;
        }).map((node) => parseFloat(getComputedStyle(node).fontSize) * scale);
        return sizes.length ? Math.min(...sizes) : 0;
      })(),
      pageOverflow: document.documentElement.scrollWidth - innerWidth,
    };
  })()`);
  const record = { lang, entry, moment, ...state };
  records.push(record);
  if (state.step !== '0') failures.push(`${lang}/${entry}/${moment}: wrong step ${state.step}`);
  if (!state.counter?.includes('01') || !state.counter.includes('10')) failures.push(`${lang}/${entry}/${moment}: wrong counter ${state.counter}`);
  if (state.pageOverflow > 1) failures.push(`${lang}/${entry}/${moment}: page overflow ${state.pageOverflow}`);
  if (state.viewport > 600 && state.minFont < 10) failures.push(`${lang}/${entry}/${moment}: desktop font floor ${state.minFont}`);
  return record;
}

for (const test of [
  { id: 'en-desktop', lang: 'en', width: 1440, height: 900 },
  { id: 'zh-desktop', lang: 'zh', width: 1440, height: 900 },
  { id: 'zh-390', lang: 'zh', width: 390, height: 844 },
]) {
  page = await browser.tab({ width: test.width, height: test.height, mobile: test.width < 600 });
  for (const entry of ['direct', 'previous']) {
    await page.goto(base);
    await page.evaluate(`localStorage.setItem('lang', '${test.lang}'); localStorage.setItem('deep', '0')`);
    if (entry === 'direct') {
      await page.goto(`${base}/ml-sys/ch/05-distributed-serving/?step=1`);
    } else {
      await page.goto(`${base}/ml-sys/ch/04-gpu-communication/?step=7`);
      await waitFor(`document.querySelector('figure.viz')?.dataset.animationStep === '6'`);
      await page.evaluate(`document.querySelector('.chapter.next')?.click()`);
    }
    await waitFor(`document.querySelector('figure.viz')?.dataset.animationStep === '0' && document.querySelector('.counter')`);
    const first = await snapshot(test.id, entry, 'first');
    await waitFor(`document.querySelector('figure.viz')?.dataset.animationPhase === '3'`);
    const final = await snapshot(test.id, entry, 'final');
    if (JSON.stringify(first.groups) === JSON.stringify(final.groups)) failures.push(`${test.lang}/${entry}: no mechanism state change`);
    if (!final.text.some((line) => line.includes('22.447965'))) failures.push(`${test.lang}/${entry}: final total missing`);
    if (entry === 'previous') {
      const directFinal = records.find((r) => r.lang === test.id && r.entry === 'direct' && r.moment === 'final');
      if (JSON.stringify(directFinal?.text) !== JSON.stringify(final.text)) failures.push(`${test.lang}: direct/previous final text differs`);
    }
    if (entry === 'direct') {
      await page.evaluate(`document.querySelector('button.deep')?.click()`);
      await waitFor(`document.querySelector('#deep-panel')?.open === true`);
      const deep = await page.evaluate(`(() => {
        const body = document.querySelector('.deep-body');
        const panel = document.querySelector('#deep-panel');
        const svg = document.querySelector('figure.viz svg');
        const scale = svg.getBoundingClientRect().width / svg.viewBox.baseVal.width;
        const sizes = [...svg.querySelectorAll('text')].filter((node) => {
          let opacity = 1;
          for (let el = node; el && el !== svg; el = el.parentElement) opacity *= Number(getComputedStyle(el).opacity);
          return opacity > 0.05 && getComputedStyle(node).visibility !== 'hidden' && node.getBoundingClientRect().width > 0;
        }).map((node) => parseFloat(getComputedStyle(node).fontSize) * scale);
        return {
          viewport: innerWidth,
          minStageFont: sizes.length ? Math.min(...sizes) : 0,
          expanded: document.querySelector('button.deep')?.getAttribute('aria-expanded'),
          deepOverflow: body.scrollWidth - body.clientWidth,
          pageOverflow: document.documentElement.scrollWidth - innerWidth,
          scope: body.querySelector('h3')?.textContent,
          hasReference: body.textContent.includes(${JSON.stringify(test.lang === 'zh' ? '第 4 章第 1 步已经讲过' : 'Chapter 4 Step 1 already showed')}),
          focusInside: panel.contains(document.activeElement),
        };
      })()`);
      records.push({ lang: test.id, entry, moment: 'deep', ...deep });
      if (deep.expanded !== 'true' || deep.deepOverflow > 1 || deep.pageOverflow > 1 || !deep.hasReference || !deep.focusInside || (deep.viewport > 600 && deep.minStageFont < 10)) failures.push(`${test.id}: deep ${JSON.stringify(deep)}`);
      for (let i = 0; i < 6; i++) {
        await page.press('Tab');
        if (!(await page.evaluate(`document.querySelector('#deep-panel').contains(document.activeElement)`))) failures.push(`${test.lang}: Tab escaped deep panel`);
      }
      await page.press('Escape');
      await waitFor(`document.querySelector('#deep-panel')?.open === false`);
      try {
        await waitFor(`document.activeElement === document.querySelector('button.deep')`, 2000);
      } catch {
        failures.push(`${test.id}: focus did not return to deep launcher`);
      }
    }
  }
  await page.close();
}

writeFileSync(`${out}/report.json`, JSON.stringify({ records, failures }, null, 2));
browser.close();
console.log(JSON.stringify({ states: records.length, failures }, null, 2));
if (failures.length) process.exit(1);
