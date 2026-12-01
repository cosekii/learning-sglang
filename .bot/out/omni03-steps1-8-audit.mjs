// Lane k1: Omni-03 mechanism and deep-drawer matrix for Omni 08.
import { mkdirSync, writeFileSync } from 'node:fs';
import { launch, sleep } from '../../scripts/lib/browser.mjs';

const origin = process.env.BASE ?? 'http://localhost:4343';
const chapter = `${origin}/learning-sglang/omni/ch/08-measure-streaming/`;
const previousChapter = `${origin}/learning-sglang/omni/ch/07-shared-gpu-budgets/?step=7`;
const outDir = new URL('./omni03-final-matrix/', import.meta.url).pathname;
const FINALS = [2, 3, 3, 3, 3, 3, 3, 2];
mkdirSync(outDir, { recursive: true });

const probe = `(() => {
  const root = document.querySelector('[data-animation-step]');
  const svg = document.querySelector('.canvas svg');
  const srect = svg.getBoundingClientRect();
  const visible = (el) => {
    const r = el.getBoundingClientRect();
    let opacity = 1;
    for (let node = el; node && node !== svg; node = node.parentElement) opacity *= Number(getComputedStyle(node).opacity);
    return r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== 'hidden' && opacity > 0.05;
  };
  const texts = [...svg.querySelectorAll('text')].filter((el) => el.textContent.trim() && visible(el));
  let minFont = Infinity;
  const boxes = texts.map((el) => {
    const r = el.getBoundingClientRect();
    minFont = Math.min(minFont, parseFloat(getComputedStyle(el).fontSize) * (srect.width / svg.viewBox.baseVal.width));
    return { x0: r.x, y0: r.y, x1: r.right, y1: r.bottom, text: el.textContent.slice(0, 40) };
  });
  const outOfSvg = boxes.filter((b) => b.x0 < srect.x - 1 || b.x1 > srect.right + 1);
  const overlaps = [];
  for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) {
    const a = boxes[i], b = boxes[j];
    if (Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0) > 2 && Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0) > 2) overlaps.push([a.text, b.text]);
  }
  const rects = [...svg.querySelectorAll('rect')].filter(visible).map((el) => ({
    x: el.getAttribute('x'), y: el.getAttribute('y'), width: el.getAttribute('width'), height: el.getAttribute('height'), fill: el.getAttribute('fill'), stroke: el.getAttribute('stroke'),
  }));
  const row = (y) => {
    const el = [...svg.querySelectorAll('rect')].find((node) => Number(node.getAttribute('y')) === y);
    return el ? { x: Number(el.getAttribute('x')), y, width: Number(el.getAttribute('width')) } : null;
  };
  const dialog = document.querySelector('dialog.deep-panel');
  const body = dialog?.querySelector('.deep-body');
  const caption = document.querySelector('.caption');
  const captionSpan = caption?.querySelector('span');
  const bodyRect = body?.getBoundingClientRect();
  const deepOffenders = body && bodyRect ? [...body.querySelectorAll('*')].map((el) => {
    const r = el.getBoundingClientRect();
    return { tag: el.tagName, class: el.getAttribute('class'), text: el.textContent?.trim().slice(0, 140), left: Math.round(r.left), right: Math.round(r.right), scrollWidth: el.scrollWidth, clientWidth: el.clientWidth };
  }).filter((el) => el.right > bodyRect.right + 1 || el.left < bodyRect.left - 1 || (el.clientWidth > 0 && el.scrollWidth > el.clientWidth + 1)).slice(0, 24) : [];
  return {
    step: root.getAttribute('data-animation-step'),
    phase: root.getAttribute('data-animation-phase'),
    final: root.getAttribute('data-animation-final-phase'),
    counter: document.querySelector('.counter')?.textContent.replace(/\s+/g, ' ').trim(),
    language: document.documentElement.dataset.lang,
    text: texts.map((el) => el.textContent).join('|'),
    mechanism: texts.map((el) => el.textContent).join('|') + JSON.stringify(rects),
    minFont: Math.round(minFont * 1000) / 1000,
    outOfSvg, overlaps,
    hostRow: row(220), gpuRow: row(303),
    pageOverflow: document.documentElement.scrollWidth - innerWidth,
    deepOpen: dialog?.open ?? false,
    ariaExpanded: document.querySelector('button.deep')?.getAttribute('aria-expanded'),
    deepTitle: dialog?.querySelector('#deep-title')?.textContent ?? '',
    deepText: body?.textContent ?? '',
    deepOverflow: body ? body.scrollWidth - body.clientWidth : 0,
    deepOffenders,
    focusInside: dialog ? dialog.contains(document.activeElement) : null,
    captionClipped: caption && captionSpan ? captionSpan.getBoundingClientRect().height > caption.clientHeight + 1 : null,
    rawMath: body ? /\$[^$]+\$/.test(body.textContent) : null,
  };
})()`;

const waitPhase = async (page, target, expectedStep, timeout = 24000) => {
  const start = Date.now();
  while (Date.now() - start < timeout) {
    if (await page.evaluate(`document.querySelector('[data-animation-step]')?.getAttribute('data-animation-phase')`) === String(target)
      && await page.evaluate(`document.querySelector('[data-animation-step]')?.getAttribute('data-animation-step')`) === String(expectedStep)) return true;
    await sleep(60);
  }
  return false;
};
const setLang = async (page, lang, url) => {
  await page.goto(url);
  await page.evaluate(`localStorage.setItem('lang', '${lang}')`);
  await page.goto(url);
};

const browser = await launch({ port: 0 });
const failures = [];
const states = [];
const finalText = new Map();
const check = (condition, message) => { if (!condition) failures.push(message); };
try {
  for (let step = process.env.DEEP_ONLY ? 9 : 1; step <= 8; step++) {
    for (const combo of [
      { name: 'en-desktop', lang: 'en', tab: {} },
      { name: 'zh-desktop', lang: 'zh', tab: {} },
      { name: 'zh-390', lang: 'zh', tab: { width: 390, height: 844, mobile: true } },
    ]) {
      for (const entry of ['direct', 'previous']) {
        const page = await browser.tab(combo.tab);
        const name = `s${step}-${combo.name}-${entry}`;
        if (step === 1 && entry === 'previous') {
          await setLang(page, combo.lang, previousChapter);
          await sleep(800);
          await page.evaluate(`document.querySelector('a.chapter.next').click()`);
          await sleep(900);
        } else {
          await setLang(page, combo.lang, `${chapter}?step=${entry === 'direct' ? step : step - 1}`);
          if (entry === 'previous') { await sleep(800); await page.press('ArrowRight'); await sleep(300); }
        }
        const ok0 = await waitPhase(page, 0, step - 1);
        const early = await page.evaluate(probe);
        states.push({ name, moment: 'early', ...early });
        check(ok0 && early.step === String(step - 1) && early.counter?.replace(/\s/g, '') === `0${step}/08`, `${name}: wrong early identity`);
        check(early.language === combo.lang, `${name}: wrong early language`);
        writeFileSync(`${outDir}${name}-p0.png`, await page.screenshot());

        const okFinal = await waitPhase(page, FINALS[step - 1], step - 1);
        await sleep(450);
        const final = await page.evaluate(probe);
        states.push({ name, moment: 'final', ...final });
        check(okFinal && final.phase === final.final && final.step === String(step - 1) && final.counter?.replace(/\s/g, '') === `0${step}/08`, `${name}: wrong final identity`);
        check(final.mechanism !== early.mechanism, `${name}: no mechanism change`);
        check(final.minFont >= 10, `${name}: minimum font ${final.minFont}`);
        check(final.outOfSvg.length === 0 && final.overlaps.length === 0 && final.pageOverflow <= 0, `${name}: layout failure`);
        if (step === 4) {
          check(final.text.includes(combo.lang === 'zh' ? 'server read 结束' : 'server read done') && final.text.includes('comm_stream_read.elapsed_ms'), `${name}: server-read scope missing`);
          check(final.text.includes(combo.lang === 'zh' ? (combo.name === 'zh-390' ? '客户端 ≠ server' : '客户端到达与 server 读取') : (combo.name === 'zh-390' ? 'client ≠ server' : 'Client arrival and server read')), `${name}: client/server distinction missing`);
        }
        if (step === 5) {
          check(final.hostRow && final.gpuRow && final.hostRow.x === final.gpuRow.x && final.hostRow.y !== final.gpuRow.y, `${name}: bars are not independent rows`);
          check(Math.abs(final.hostRow.width / 12 - final.gpuRow.width / 5) < 0.001, `${name}: bars do not share one scale`);
          check(final.text.includes('not a time segment') || final.text.includes('arithmetic difference only') || final.text.includes('只是两数之差'), `${name}: difference boundary missing`);
        }
        if (step === 8) {
          check(final.text.includes(combo.lang === 'zh' ? '逐次记录' : 'RECORD EACH RUN') && final.mechanism.includes('var(--gen-soft)'), `${name}: added-record card missing`);
          check(final.text.includes(combo.lang === 'zh' ? (combo.name === 'zh-390' ? '不能归因 PR #1235' : '不能解释 PR #1235') : 'they do not explain PR #1235'), `${name}: partial-start attribution boundary missing`);
        }
        const key = `${step}-${combo.name}`;
        if (finalText.has(key)) check(finalText.get(key) === final.text, `${name}: direct/previous final text differs`);
        finalText.set(key, final.text);
        writeFileSync(`${outDir}${name}-p${FINALS[step - 1]}.png`, await page.screenshot());
        await page.close();
      }
    }
  }

  for (const step of [4, 5, 8]) {
    for (const lang of ['en', 'zh']) {
      for (const width of [1440, 360, 390, 430]) {
        const page = await browser.tab(width === 1440 ? {} : { width, height: 844, mobile: true });
        const name = `s${step}-${lang}-${width}-deep`;
        await setLang(page, lang, `${chapter}?step=${step}`);
        await waitPhase(page, FINALS[step - 1], step - 1);
        await page.evaluate(`document.querySelector('button.deep').click()`);
        await sleep(400);
        const deep = await page.evaluate(probe);
        states.push({ name, moment: 'deep', ...deep });
        check(deep.deepOpen && deep.ariaExpanded === 'true' && deep.focusInside, `${name}: drawer/focus not open`);
        check(deep.deepTitle.includes(String(step)) && deep.deepOverflow <= 1 && deep.pageOverflow <= 0, `${name}: wrong section or overflow=${deep.deepOverflow} ${JSON.stringify(deep.deepOffenders)}`);
        check(deep.minFont >= 10 && !deep.captionClipped && !deep.rawMath, `${name}: font/caption/math failure`);
        for (let i = 0; i < 6; i++) {
          await page.press('Tab');
          check(await page.evaluate(`document.querySelector('dialog.deep-panel').contains(document.activeElement)`), `${name}: Tab escaped at ${i + 1}`);
        }
        writeFileSync(`${outDir}${name}.png`, await page.screenshot());
        await page.press('Escape');
        await sleep(250);
        check(await page.evaluate(`document.activeElement === document.querySelector('button.deep')`), `${name}: focus did not return`);
        await page.close();
      }
    }
  }
} finally {
  await browser.close();
}
writeFileSync(`${outDir}report.json`, JSON.stringify({ failures, stateCount: states.length, states }, null, 2));
console.log(JSON.stringify({ failures, stateCount: states.length }, null, 2));
process.exit(failures.length ? 1 : 0);
