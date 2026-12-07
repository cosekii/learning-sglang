// ML 14 Step 9: local/end-to-end mechanism, geometry, color and deep-drawer audit.
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { launch, sleep } from '../../scripts/lib/browser.mjs';

const base = (process.env.BASE || 'http://localhost:4786/learning-sglang').replace(/\/$/, '');
const out = process.env.OUT || '.bot/out/ml14-pr-trace-audit';
const url = `${base}/ml-sys/ch/14-profile-rl-systems/`;
const states = [];
const deepStates = [];
const failures = [];
mkdirSync(out, { recursive: true });
const check = (condition, message) => { if (!condition) failures.push(message); };

const inspect = `(() => {
  const root = document.querySelector('.viz');
  const svg = root?.querySelector('svg');
  if (!root || !svg) return { missing: true };
  const opacity = (el) => {
    let value = 1;
    for (let node = el; node; node = node.parentElement) {
      const style = getComputedStyle(node);
      if (style.display === 'none' || style.visibility === 'hidden') return 0;
      value *= Number(style.opacity);
      if (node === svg) break;
    }
    return value;
  };
  const texts = [...svg.querySelectorAll('text')].filter((el) => el.textContent.trim() && opacity(el) >= 0.9);
  const boxes = texts.map((el) => ({ el, rect: el.getBoundingClientRect() }));
  const sizes = texts.map((el) => {
    const ctm = el.getScreenCTM();
    return { text: el.textContent.trim(), size: ctm ? parseFloat(getComputedStyle(el).fontSize) * Math.hypot(ctm.b, ctm.d) : 0 };
  });
  const overlaps = [];
  for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) {
    const a = boxes[i].rect, b = boxes[j].rect;
    if (Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1) overlaps.push([boxes[i].el.textContent.trim(), boxes[j].el.textContent.trim()]);
  }
  const svgRect = svg.getBoundingClientRect();
  const overflow = boxes.filter(({ rect }) => rect.left < svgRect.left - 1 || rect.right > svgRect.right + 1).map(({ el, rect }) => ({ text: el.textContent.trim(), by: Math.max(svgRect.left - rect.left, rect.right - svgRect.right) }));
  const fills = (name) => [...svg.querySelectorAll('rect[fill*="' + name + '"]')].filter((el) => opacity(el) >= 0.9).map((el) => getComputedStyle(el).fill);
  const barWidth = (name) => Number(svg.querySelector(name)?.getAttribute('width') || 0);
  const caption = document.querySelector('.caption');
  const head = document.querySelector('.stage-head')?.getBoundingClientRect();
  const titles = document.querySelector('.titles')?.getBoundingClientRect();
  return {
    step: Number(root.getAttribute('data-animation-step')) + 1,
    phase: Number(root.getAttribute('data-animation-phase')),
    finalPhase: Number(root.getAttribute('data-animation-final-phase')),
    counter: document.querySelector('.counter')?.textContent.trim().replace(/ +/g, ' '),
    aria: svg.getAttribute('aria-label') || '',
    caption: caption?.textContent.trim().replace(/ +/g, ' ') || '',
    captionClipped: caption ? caption.scrollHeight > caption.clientHeight + 1 : true,
    texts: texts.map((el) => el.textContent.trim().replace(/ +/g, ' ')),
    after: Boolean(svg.querySelector('[data-trace-after]')),
    remainingWork: Boolean(svg.querySelector('[data-remaining-work]')),
    rows: [...svg.querySelectorAll('[data-benchmark-row]')].map((el) => Number(el.getAttribute('data-benchmark-row'))),
    beforeBar: barWidth('[data-before-duration-bar]'),
    afterBar: barWidth('[data-after-duration-bar]'),
    minFont: sizes.length ? Math.min(...sizes.map((item) => item.size)) : 0,
    minFontText: sizes.sort((a, b) => a.size - b.size)[0]?.text || '',
    blueFills: fills('--accent-soft'),
    orangeFills: fills('--gen-soft'),
    overlaps, overflow,
    pageOverflow: document.documentElement.scrollWidth > document.documentElement.clientWidth + 1,
    svgBottom: svgRect.bottom,
    svgHeight: svgRect.height,
    captionTop: caption?.getBoundingClientRect().top || 0,
    controlsBottom: document.querySelector('.controls')?.getBoundingClientRect().bottom || 0,
    viewportHeight: window.innerHeight,
    documentHeight: document.documentElement.scrollHeight,
    stageHeadHeight: head?.height || 0,
    titlesHeight: titles?.height || 0,
    progressSegments: document.querySelectorAll('.progress > *').length,
  };
})()`;

async function waitFor(page, expression, timeout = 20000) {
  const start = Date.now();
  while (Date.now() - start < timeout) {
    if (await page.evaluate(expression)) return true;
    await sleep(50);
  }
  return false;
}
async function openStep(page, lang, entry) {
  const target = `${url}?step=${entry === 'direct' ? 9 : 8}`;
  await page.goto(target);
  await page.evaluate(`localStorage.setItem('lang', '${lang}'); localStorage.setItem('deep', '0')`);
  await page.goto(target);
  if (entry === 'previous') {
    await waitFor(page, `document.querySelector('.viz')?.getAttribute('data-animation-step') === '7'`);
    await page.press('ArrowRight');
  }
  return waitFor(page, `document.querySelector('.viz')?.getAttribute('data-animation-step') === '8'`);
}

const expectedRows = (phase) => [1, 4, 16, 32].slice(0, Math.max(0, phase - 1));
const browser = await launch({ width: 1440, height: 900 });
try {
  for (const combo of [
    { name: 'en-desktop', lang: 'en', vp: {} },
    { name: 'zh-desktop', lang: 'zh', vp: {} },
    { name: 'zh-360', lang: 'zh', vp: { width: 360, height: 844, mobile: true } },
    { name: 'zh-390', lang: 'zh', vp: { width: 390, height: 844, mobile: true } },
    { name: 'zh-430', lang: 'zh', vp: { width: 430, height: 844, mobile: true } },
  ]) for (const entry of ['direct', 'previous']) {
    const page = await browser.tab(combo.vp);
    check(await openStep(page, combo.lang, entry), `${combo.name} ${entry}: Step 9 did not open`);
    for (let phase = 0; phase <= 5; phase++) {
      const reached = await waitFor(page, `document.querySelector('.viz')?.getAttribute('data-animation-phase') === '${phase}'`);
      await sleep(400);
      const state = await page.evaluate(inspect);
      const name = `${combo.name}-${entry}-p${phase}`;
      check(reached && !state.missing, `${name}: phase or viz missing`);
      if (state.missing) continue;
      check(state.step === 9 && state.phase === phase && state.finalPhase === 5 && state.counter === '09 / 09', `${name}: wrong identity`);
      check(state.aria.includes(state.caption) && !state.captionClipped, `${name}: ARIA or caption failed`);
      check(state.minFont >= 10, `${name}: minimum font ${state.minFont} on ${state.minFontText}`);
      check(!state.overlaps.length && !state.overflow.length && !state.pageOverflow, `${name}: geometry failed ${JSON.stringify({ overlaps: state.overlaps, overflow: state.overflow })}`);
      check(state.blueFills.every((fill) => fill !== 'rgb(0, 0, 0)') && state.orangeFills.every((fill) => fill !== 'rgb(0, 0, 0)'), `${name}: unresolved black fill`);
      check(state.after === (phase >= 1), `${name}: AFTER visibility is wrong`);
      check(state.remainingWork === (phase >= 5), `${name}: remaining-work bar visibility is wrong`);
      check(JSON.stringify(state.rows) === JSON.stringify(expectedRows(phase)), `${name}: benchmark rows ${JSON.stringify(state.rows)}`);
      check(state.beforeBar > 0, `${name}: missing BEFORE duration bar`);
      if (phase >= 1) {
        check(Math.abs(state.afterBar / state.beforeBar - 6.544 / 7.854) < 0.000001, `${name}: duration bars do not share the μs scale`);
        check(state.blueFills.length > 0 && state.orangeFills.length > 0, `${name}: a legend color has no visible object`);
      } else {
        check(state.afterBar === 0, `${name}: AFTER bar appeared early`);
      }
      if (combo.name.startsWith('zh-') && combo.name !== 'zh-desktop') {
        check(state.captionTop >= state.svgBottom - 1, `${name}: caption starts inside the SVG`);
        check(state.controlsBottom <= state.viewportHeight + 1, `${name}: input, caption and controls do not fit one reading context ${JSON.stringify({ svgBottom: state.svgBottom, captionTop: state.captionTop, controlsBottom: state.controlsBottom, viewportHeight: state.viewportHeight })}`);
      }
      const joined = state.texts.join(' ');
      for (const marker of ['7.854', 'alignment', 'PR #13587', combo.lang === 'zh' ? '第 8 步' : 'Step 8', combo.lang === 'zh' ? '局部' : 'local']) check(joined.includes(marker), `${name}: missing ${marker}`);
      if (phase >= 1) for (const marker of ['6.544', '16.7%']) check(joined.includes(marker), `${name}: missing ${marker}`);
      if (phase >= 5) for (const marker of [combo.lang === 'zh' ? '专家计算' : 'expert computation', combo.lang === 'zh' ? '通信' : 'communication', combo.lang === 'zh' ? '条长示意' : 'schematic bar']) check(joined.includes(marker), `${name}: missing ${marker}`);
      if (phase === 0 || phase === 1 || phase === 5) writeFileSync(join(out, `${name}.png`), await page.screenshot());
      states.push({ name, combo: combo.name, entry, ...state });
    }
    await page.close();
  }

  for (const lang of ['en', 'zh']) for (const width of [1440, 360, 390, 430]) {
    const page = await browser.tab(width === 1440 ? {} : { width, height: 844, mobile: true });
    check(await openStep(page, lang, 'direct'), `${lang}-${width}-deep: step did not open`);
    await waitFor(page, `document.querySelector('.viz')?.getAttribute('data-animation-phase') === '5'`);
    await page.evaluate(`document.querySelector('button.deep')?.click()`);
    await sleep(500);
    const state = await page.evaluate(`(() => {
      const body = document.querySelector('.deep-body');
      const panel = document.querySelector('#deep-panel');
      const stage = ${inspect};
      return {
        expanded: document.querySelector('button.deep')?.getAttribute('aria-expanded'),
        open: panel?.open,
        focusInside: panel?.contains(document.activeElement),
        text: body?.innerText || '',
        bodyOverflow: body ? body.scrollWidth - body.clientWidth : null,
        pageOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        katexOverflow: body ? [...body.querySelectorAll('.katex-display')].map((el) => Math.max(0, el.scrollWidth - el.clientWidth)) : [],
        tableOverflow: body ? [...body.querySelectorAll('table')].map((el) => { const r = el.getBoundingClientRect(), b = body.getBoundingClientRect(); return Math.max(0, r.right - b.right, b.left - r.left); }) : [],
        stageMinFont: stage.minFont,
        stageMinFontText: stage.minFontText,
      };
    })()`);
    const name = `${lang}-${width}-deep`;
    check(state.expanded === 'true' && state.open && state.focusInside, `${name}: drawer or focus did not open`);
    check(state.bodyOverflow <= 1 && state.pageOverflow <= 1, `${name}: body/page overflow ${state.bodyOverflow}/${state.pageOverflow}`);
    check(state.katexOverflow.every((value) => value <= 1) && state.tableOverflow.every((value) => value <= 1), `${name}: KaTeX or table overflow`);
    check(state.stageMinFont >= 10, `${name}: drawer-open stage font ${state.stageMinFont}`);
    for (const marker of ['pad_sorted_token_ids', '1,319', 'bfcf15a', '7.854', '6.544', '1.02%', '1.10%', lang === 'zh' ? '接下来' : 'Next']) {
      check(state.text.includes(marker), `${name}: missing deep marker ${marker}`);
    }
    writeFileSync(join(out, `${name}.png`), await page.screenshot());
    await page.press('Escape');
    await sleep(150);
    const closed = await page.evaluate(`({ open: document.querySelector('#deep-panel')?.open, focus: document.activeElement === document.querySelector('button.deep') })`);
    check(!closed.open && closed.focus, `${name}: Escape or focus return failed`);
    deepStates.push({ name, ...state, closed });
    await page.close();
  }
} finally {
  browser.close();
}
writeFileSync(join(out, 'report.json'), JSON.stringify({ states, deepStates, failures }, null, 2) + '\n');
console.log(JSON.stringify({ stageStates: states.length, deepStates: deepStates.length, minStageFont: Math.min(...states.map((state) => state.minFont)), minDrawerOpenFont: Math.min(...deepStates.map((state) => state.stageMinFont)), maxControlsBottom: Math.max(...states.filter((state) => state.combo.startsWith('zh-') && state.combo !== 'zh-desktop').map((state) => state.controlsBottom)), failures }, null, 2));
process.exitCode = failures.length ? 1 : 0;
