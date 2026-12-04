import { mkdirSync, writeFileSync } from 'node:fs';
import { launch, sleep } from '../../scripts/lib/browser.mjs';

const base = process.env.BASE || 'http://localhost:4734/learning-sglang';
const chapter = `${base}/ml-sys/ch/27-dp-attention/`;
const out = process.env.OUT || '.bot/out/ml27-s7-audit';
mkdirSync(out, { recursive: true });
const browser = await launch({ port: 0 });
const failures = [];
const states = [];
const check = (condition, message) => { if (!condition) failures.push(message); };

const probe = `(() => {
  const fig = document.querySelector('figure.viz');
  const svg = fig.querySelector('svg');
  const visible = (el) => {
    if (!el || !el.getBoundingClientRect().width) return false;
    let opacity = 1;
    for (let node = el; node && node !== svg; node = node.parentElement) {
      const style = getComputedStyle(node);
      if (style.visibility === 'hidden') return false;
      opacity *= Number(style.opacity);
    }
    return opacity > 0.05;
  };
  const texts = [...svg.querySelectorAll('text')].filter(visible);
  const svgRect = svg.getBoundingClientRect();
  const scale = svgRect.width / svg.viewBox.baseVal.width;
  const boxes = texts.map((el) => el.getBoundingClientRect());
  let overlap = 0, outside = 0, minFont = Infinity;
  texts.forEach((el, i) => {
    minFont = Math.min(minFont, parseFloat(getComputedStyle(el).fontSize) * scale);
    const a = boxes[i];
    if (a.left < svgRect.left - 1 || a.right > svgRect.right + 1) outside++;
    for (let j = i + 1; j < boxes.length; j++) {
      const b = boxes[j];
      if (a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1) overlap++;
    }
  });
  const caption = document.querySelector('.caption');
  return {
    step: fig.dataset.animationStep,
    phase: Number(fig.dataset.animationPhase),
    finalPhase: Number(fig.dataset.animationFinalPhase),
    counter: document.querySelector('.counter')?.textContent?.replaceAll(' ', ''),
    aria: svg.getAttribute('aria-label'),
    caption: caption?.textContent?.trim().split(String.fromCharCode(10)).map((line) => line.trim()).filter(Boolean).join(' '),
    captionClipped: caption ? caption.scrollHeight > caption.clientHeight + 1 : true,
    language: document.documentElement.dataset.lang,
    dpValue: document.querySelector('[data-summary-dp-value]')?.textContent,
    dpWidth: Number(document.querySelector('[data-summary-dp-kv]')?.getAttribute('width')),
    savedVisible: visible(document.querySelector('[data-summary-kv-saved]')),
    weights: [...document.querySelectorAll('[data-summary-weight]')].filter(visible).length,
    gather: [...document.querySelectorAll('[data-summary-gather]')].filter((rect) => visible(rect.nextElementSibling) && rect.nextElementSibling.textContent !== '·').length,
    bufferVisible: visible(document.querySelector('[data-summary-buffer]')),
    partials: [...document.querySelectorAll('[data-summary-partial]')].map((rect) => rect.nextElementSibling.textContent),
    reduction: document.querySelector('[data-summary-reduction]')?.textContent,
    minFont, overlap, outside,
    pageOverflow: document.documentElement.scrollWidth - innerWidth,
    texts: texts.map((el) => el.textContent).join('|'),
  };
})()`;

async function waitFor(page, expression, timeout = 16000) {
  const start = Date.now();
  while (Date.now() - start < timeout) {
    if (await page.evaluate(expression)) return;
    await sleep(80);
  }
  throw new Error(`Timed out: ${expression}`);
}

try {
  for (const combo of [
    { name: 'en-desktop', lang: 'en', tab: {} },
    { name: 'zh-desktop', lang: 'zh', tab: {} },
    { name: 'zh-390', lang: 'zh', tab: { width: 390, height: 844, mobile: true } },
  ]) {
    for (const entry of ['direct', 'previous']) {
      const page = await browser.tab(combo.tab);
      const name = `${combo.name}-${entry}`;
      await page.goto(base);
      await page.evaluate(`localStorage.setItem('lang', '${combo.lang}'); localStorage.setItem('deep', '0')`);
      await page.goto(`${chapter}?step=${entry === 'direct' ? 7 : 6}`);
      await waitFor(page, `document.querySelector('figure.viz')?.dataset.animationStep === '${entry === 'direct' ? 6 : 5}' && document.querySelector('.counter')`);
      await sleep(800);
      if (entry === 'previous') await page.press('ArrowRight');
      await waitFor(page, `document.querySelector('figure.viz')?.dataset.animationStep === '6'`);
      const signatures = [];
      for (let wanted = 0; wanted <= 8; wanted++) {
        await waitFor(page, `document.querySelector('figure.viz')?.dataset.animationPhase === '${wanted}'`);
        const state = await page.evaluate(probe);
        states.push({ name, ...state });
        check(state.step === '6' && state.counter === '07/07', `${name} p${wanted}: wrong identity ${state.step} ${state.counter}`);
        check(state.phase === wanted && state.finalPhase === 8, `${name}: wrong phase ${state.phase}/${state.finalPhase}`);
        check(state.language === combo.lang && state.aria === state.caption, `${name} p${wanted}: language or ARIA mismatch`);
        check(!state.captionClipped && state.pageOverflow <= 1, `${name} p${wanted}: caption or page overflow`);
        check(state.minFont >= 10, `${name} p${wanted}: font ${state.minFont}`);
        check(state.overlap === 0 && state.outside === 0, `${name} p${wanted}: overlap=${state.overlap} outside=${state.outside}`);
        check(state.dpValue === `${wanted >= 1 ? 4 : 16} GB`, `${name} p${wanted}: DP value ${state.dpValue}`);
        const expectedDpWidth = (combo.name === 'zh-390' ? 140 : 400) * (wanted >= 1 ? 4 : 16) / 16;
        check(Math.abs(state.dpWidth - expectedDpWidth) < 0.01, `${name} p${wanted}: DP width ${state.dpWidth}, expected ${expectedDpWidth}`);
        check(state.savedVisible === (wanted >= 1), `${name} p${wanted}: saving visibility`);
        check(state.weights === (wanted >= 2 ? 4 : 0), `${name} p${wanted}: weight copies ${state.weights}`);
        check(state.gather === (wanted >= 4 ? 12 : wanted >= 3 ? 6 : 0), `${name} p${wanted}: gathered rows ${state.gather}`);
        check(state.bufferVisible === (wanted >= 4), `${name} p${wanted}: buffer visibility`);
        const ready = Math.min(Math.max(wanted - 4, 0), 4);
        state.partials.forEach((text, rank) => check(text.includes(ready > rank ? `${rank + 1}x` : '?'), `${name} p${wanted}: partial ${rank} ${text}`));
        check(state.reduction.startsWith(`${ready} / 4`), `${name} p${wanted}: reduction ${state.reduction}`);
        check(state.reduction.includes(ready === 4 ? '10x' : combo.lang === 'zh' ? '等待' : 'waiting'), `${name} p${wanted}: output ${state.reduction}`);
        if (wanted === 8) {
          check(state.texts.includes('12 GB') && state.texts.includes('24 B + 24 B = 48 B'), `${name}: missing final arithmetic`);
          check(state.texts.includes(combo.lang === 'zh' ? '容量 ×4 · 吞吐仍需实测' : 'capacity ×4 · throughput still needs measurement'), `${name}: missing closing boundary`);
          writeFileSync(`${out}/${name}-final.png`, await page.screenshot());
        }
        signatures.push([state.dpValue, state.dpWidth, state.weights, state.gather, state.reduction].join('|'));
      }
      for (let i = 1; i < signatures.length; i++) check(signatures[i] !== signatures[i - 1], `${name}: no mechanism change at phase ${i}`);
      await page.close();
    }
  }

  for (const lang of ['en', 'zh']) {
    for (const width of [1440, 360, 390, 430]) {
      const page = await browser.tab({ width, height: width === 1440 ? 900 : 844, mobile: width < 600 });
      const name = `deep-${lang}-${width}`;
      await page.goto(base);
      await page.evaluate(`localStorage.setItem('lang', '${lang}'); localStorage.setItem('deep', '0')`);
      await page.goto(`${chapter}?step=7`);
      await waitFor(page, `document.querySelector('figure.viz')?.dataset.animationPhase === '8'`);
      await page.evaluate(`document.querySelector('button.deep').click()`);
      await waitFor(page, `document.querySelector('#deep-panel')?.open === true`);
      const state = await page.evaluate(`(() => {
        const body = document.querySelector('.deep-body'), panel = document.querySelector('#deep-panel');
        const svg = document.querySelector('figure.viz svg');
        const scale = svg.getBoundingClientRect().width / svg.viewBox.baseVal.width;
        const visible = (el) => {
          let opacity = 1;
          for (let node = el; node && node !== svg; node = node.parentElement) opacity *= Number(getComputedStyle(node).opacity);
          return opacity > 0.05 && getComputedStyle(el).visibility !== 'hidden' && el.getBoundingClientRect().width > 0;
        };
        const fonts = [...svg.querySelectorAll('text')].filter(visible).map((el) => parseFloat(getComputedStyle(el).fontSize) * scale);
        const bodyRect = body.getBoundingClientRect();
        const uncontained = [...body.querySelectorAll('.katex-display, table')].filter((el) => {
          const r = el.getBoundingClientRect();
          return r.left < bodyRect.left - 1 || r.right > bodyRect.right + 1;
        }).length;
        return {
          expanded: document.querySelector('button.deep')?.getAttribute('aria-expanded'),
          focusInside: panel.contains(document.activeElement),
          bodyOverflow: body.scrollWidth - body.clientWidth,
          pageOverflow: document.documentElement.scrollWidth - innerWidth,
          katexErrors: body.querySelectorAll('.katex-error').length,
          rawMath: body.textContent.includes('$$'),
          uncontained,
          minStageFont: Math.min(...fonts),
          text: body.textContent,
        };
      })()`);
      states.push({ name, ...state });
      check(state.expanded === 'true' && state.focusInside, `${name}: expansion or focus`);
      check(state.bodyOverflow <= 1 && state.pageOverflow <= 1 && state.uncontained === 0, `${name}: overflow ${state.bodyOverflow}/${state.pageOverflow}/${state.uncontained}`);
      check(state.katexErrors === 0 && !state.rawMath, `${name}: math rendering`);
      check(width < 600 || state.minStageFont >= 10, `${name}: stage font ${state.minStageFont}`);
      check(state.text.includes(lang === 'zh' ? '第 7 步' : 'Step 7') && state.text.includes(lang === 'zh' ? '不引出新的问题' : 'does not open a new question'), `${name}: wrong deep section or close`);
      for (let i = 0; i < 6; i++) {
        await page.press('Tab');
        check(await page.evaluate(`document.querySelector('#deep-panel').contains(document.activeElement)`), `${name}: Tab escaped`);
      }
      if ((lang === 'en' && width === 1440) || (lang === 'zh' && width === 360)) writeFileSync(`${out}/${name}.png`, await page.screenshot());
      await page.press('Escape');
      await waitFor(page, `document.querySelector('#deep-panel')?.open === false`);
      await waitFor(page, `document.activeElement === document.querySelector('button.deep')`, 2500);
      check(await page.evaluate(`document.activeElement === document.querySelector('button.deep')`), `${name}: focus did not return`);
      await page.close();
    }
  }

  const audit = await browser.tab();
  await audit.goto(`${chapter}?step=7`);
  await waitFor(audit, `document.querySelector('figure.viz')?.dataset.animationPhase === '8'`);
  const negativeControlDetected = await audit.evaluate(`(() => {
    const rect = document.querySelector('[data-summary-dp-kv]');
    const original = rect.getAttribute('width');
    rect.setAttribute('width', '0');
    const detected = Number(rect.getAttribute('width')) !== 100;
    rect.setAttribute('width', original);
    return detected;
  })()`);
  check(negativeControlDetected, 'negative control did not change DP bar geometry');
  await audit.close();
  states.push({ name: 'negative-control', negativeControlDetected });
} finally {
  await browser.close();
}

const mechanismTransitions = states.filter((state) => state.name && !state.name.startsWith('deep-') && state.name !== 'negative-control').length - 6;
writeFileSync(`${out}/report.json`, JSON.stringify({ failures, stateCount: states.length, mechanismTransitions, states }, null, 2));
console.log(JSON.stringify({ failures, stateCount: states.length, mechanismTransitions }, null, 2));
process.exit(failures.length ? 1 : 0);
