// ML-256 Step 8: constructed PR head/check history, geometry, reduced motion and deep drawers.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { launch, sleep } from '../../scripts/lib/browser.mjs';

const base = (process.env.BASE || 'http://localhost:4998/learning-sglang').replace(/\/$/, '');
const out = process.env.OUT || '.bot/out/ml256-ci-history-audit';
const url = `${base}/ml-sys/ch/16-engineering-practice/`;
const states = [];
const deepStates = [];
const seamStates = [];
const failures = [];
const negativeControls = [];
mkdirSync(out, { recursive: true });
const check = (condition, message) => { if (!condition) failures.push(message); };
const componentSource = readFileSync('src/components/ml-sys/EngineeringPractice.svelte', 'utf8');
for (const marker of ['PR #123', 'data-check="A"', 'data-check="B"', "'queued'", "'running'", "'passed'"]) {
  check(componentSource.includes(marker), `component is missing ${marker}`);
}
check(!componentSource.includes('/tag-and-rerun-ci(A)'), 'head annotation must not look like literal command syntax');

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
  const shapeCrossings = [];
  for (const group of svg.querySelectorAll('[data-pr-card], [data-check]')) {
    if (opacity(group) < 0.9) continue;
    const frame = group.querySelector('rect');
    if (!frame) continue;
    const rect = frame.getBoundingClientRect();
    for (const { el, rect: textRect } of boxes) {
      const x = Math.min(rect.right, textRect.right) - Math.max(rect.left, textRect.left);
      const y = Math.min(rect.bottom, textRect.bottom) - Math.max(rect.top, textRect.top);
      if (group.contains(el)) {
        if (textRect.left < rect.left - 1 || textRect.right > rect.right + 1 || textRect.top < rect.top - 1 || textRect.bottom > rect.bottom + 1) shapeCrossings.push(['inside', group.textContent.trim(), el.textContent.trim()]);
      } else if (x > 1 && y > 1) shapeCrossings.push(['outside', group.textContent.trim(), el.textContent.trim()]);
    }
  }
  const caption = document.querySelector('.caption');
  const pr = svg.querySelector('[data-pr-card]');
  return {
    step: Number(root.getAttribute('data-animation-step')) + 1,
    phase: Number(root.getAttribute('data-animation-phase')),
    finalPhase: Number(root.getAttribute('data-animation-final-phase')),
    counter: document.querySelector('.counter')?.textContent.trim().replace(/ +/g, ' '),
    aria: svg.getAttribute('aria-label') || '',
    caption: caption?.textContent.trim().replace(/ +/g, ' ') || '',
    captionClipped: caption ? caption.scrollHeight > caption.clientHeight + 1 : true,
    texts: texts.map((el) => el.textContent.trim().replace(/ +/g, ' ')),
    pr: pr ? { id: pr.getAttribute('data-pr'), head: pr.getAttribute('data-head'), label: pr.getAttribute('data-label') } : null,
    event: svg.querySelector('[data-event]')?.getAttribute('data-event'),
    eventFill: svg.querySelector('[data-event] rect')?.getAttribute('fill'),
    prFill: pr?.querySelector('rect')?.getAttribute('fill'),
    records: [...svg.querySelectorAll('[data-check]')].map((el) => ({ id: el.getAttribute('data-check'), status: el.getAttribute('data-status'), text: el.textContent.trim().replace(/ +/g, ' ') })),
    legends: [...svg.querySelectorAll('[data-legend]')].filter((el) => opacity(el) >= 0.9).map((el) => el.textContent.trim().replace(/ +/g, ' ')),
    minFont: sizes.length ? Math.min(...sizes.map((item) => item.size)) : 0,
    minFontText: sizes.sort((a, b) => a.size - b.size)[0]?.text || '',
    overlaps, overflow, shapeCrossings,
    pageOverflow: document.documentElement.scrollWidth > document.documentElement.clientWidth + 1,
    svgBottom: svgRect.bottom,
    captionTop: caption?.getBoundingClientRect().top || 0,
    controlsBottom: document.querySelector('.controls')?.getBoundingClientRect().bottom || 0,
    viewportHeight: window.innerHeight,
  };
})()`;

function mechanismDefects(state, lang) {
  const bad = [];
  const phase = state.phase;
  const expectedA = [null, 'queued', 'running', 'passed', 'passed', 'passed'][phase];
  const expectedB = [null, null, null, null, 'queued', 'running'][phase];
  const a = state.records.find((record) => record.id === 'A');
  const b = state.records.find((record) => record.id === 'B');
  if (!state.pr || state.pr.id !== '123' || state.pr.head !== (phase >= 4 ? 'B' : 'A') || state.pr.label !== (phase >= 1 ? 'run-ci' : 'none')) bad.push('wrong PR/head/label record');
  if ((a?.status ?? null) !== expectedA || (b?.status ?? null) !== expectedB) bad.push(`wrong checks: ${JSON.stringify(state.records)}`);
  if (state.records.length !== (phase === 0 ? 0 : phase < 4 ? 1 : 2)) bad.push('wrong check-history row count');
  if (phase === 0 && !state.texts.some((text) => text.includes('checks = []'))) bad.push('empty initial checks not visible');
  if (phase >= 1 && !state.aria.includes('/tag-and-rerun-ci')) bad.push('ARIA lost the trigger command');
  if (phase >= 4) {
    if (a?.status !== 'passed') bad.push('push B erased A passing');
    if (!(lang === 'zh' ? a?.text.includes('留在历史里') || a?.text.includes('后仍保留') : a?.text.includes('kept in history') || a?.text.includes('kept after push B'))) bad.push('A history retention is not visible');
  }
  if (phase === 5 && (b?.status !== 'running' || (lang === 'zh' ? !state.texts.some((text) => text.includes('尚未通过')) : !state.texts.some((text) => text.includes('not passed'))))) bad.push('B was presented as passed without its own result');
  return bad;
}

async function waitFor(page, expression, timeout = 30000) {
  const start = Date.now();
  while (Date.now() - start < timeout) {
    if (await page.evaluate(expression)) return true;
    await sleep(50);
  }
  return false;
}
async function openStep(page, lang, entry) {
  const target = `${url}?step=${entry === 'direct' ? 8 : 7}`;
  await page.goto(target);
  await page.evaluate(`localStorage.setItem('lang', '${lang}'); localStorage.setItem('deep', '0')`);
  await page.goto(target);
  if (entry === 'previous') {
    await waitFor(page, `document.querySelector('.viz')?.getAttribute('data-animation-step') === '6'`);
    await page.press('ArrowRight');
  }
  return waitFor(page, `document.querySelector('.viz')?.getAttribute('data-animation-step') === '7'`);
}
function checkGeometry(state, name, phone) {
  check(!state.overlaps.length && !state.overflow.length && !state.shapeCrossings.length && !state.pageOverflow, `${name}: geometry failed ${JSON.stringify({ overlaps: state.overlaps, overflow: state.overflow, shapeCrossings: state.shapeCrossings })}`);
  check(state.minFont >= 10, `${name}: minimum font ${state.minFont} on ${state.minFontText}`);
  if (phone) {
    check(state.captionTop >= state.svgBottom - 1, `${name}: caption starts inside the SVG`);
    check(state.controlsBottom <= state.viewportHeight + 1, `${name}: controls outside first screen ${JSON.stringify({ controlsBottom: state.controlsBottom, viewportHeight: state.viewportHeight })}`);
  }
}

const browser = await launch({ width: 1440, height: 900 });
try {
  for (const combo of [
    { name: 'en-desktop', lang: 'en', vp: {} },
    { name: 'zh-desktop', lang: 'zh', vp: {} },
    { name: 'en-390', lang: 'en', vp: { width: 390, height: 844, mobile: true } },
    { name: 'zh-360', lang: 'zh', vp: { width: 360, height: 844, mobile: true } },
    { name: 'zh-390', lang: 'zh', vp: { width: 390, height: 844, mobile: true } },
    { name: 'zh-430', lang: 'zh', vp: { width: 430, height: 844, mobile: true } },
  ]) for (const entry of ['direct', 'previous']) {
    const page = await browser.tab(combo.vp);
    check(await openStep(page, combo.lang, entry), `${combo.name} ${entry}: Step 8 did not open`);
    let previousMechanism = '';
    for (let phase = 0; phase <= 5; phase++) {
      const reached = await waitFor(page, `document.querySelector('.viz')?.getAttribute('data-animation-phase') === '${phase}'`);
      await sleep(500);
      const state = await page.evaluate(inspect);
      const name = `${combo.name}-${entry}-p${phase}`;
      check(reached && !state.missing, `${name}: phase or viz missing`);
      if (state.missing) continue;
      check(state.step === 8 && state.phase === phase && state.finalPhase === 5 && state.counter === '08 / 10', `${name}: wrong identity`);
      check(state.event === String(phase), `${name}: wrong current event`);
      check(state.eventFill === (phase <= 1 || phase === 4 ? 'var(--gen-soft)' : 'var(--accent-soft)') && state.prFill === 'var(--accent-soft)', `${name}: event/PR colour contradicts the record-action legend`);
      check(state.aria.includes(state.caption) && !state.captionClipped, `${name}: ARIA or caption failed`);
      check(state.caption.includes('/tag-and-rerun-ci'), `${name}: caption lost the trigger command`);
      check(state.legends.length === 1, `${name}: missing color legend`);
      for (const defect of mechanismDefects(state, combo.lang)) failures.push(`${name}: ${defect}`);
      checkGeometry(state, name, combo.name.includes('-') && !combo.name.endsWith('desktop'));
      const mechanism = JSON.stringify({ pr: state.pr, records: state.records });
      if (previousMechanism && mechanism === previousMechanism) failures.push(`${name}: static mechanism state`);
      previousMechanism = mechanism;
      if ([0, 1, 3, 4, 5].includes(phase)) writeFileSync(join(out, `${name}.png`), await page.screenshot());
      states.push({ name, combo: combo.name, entry, ...state });
    }
    await page.close();
  }

  for (const lang of ['en', 'zh']) for (const width of [1440, 360, 390, 430]) {
    const page = await browser.tab(width === 1440 ? { reducedMotion: true } : { width, height: 844, mobile: true, reducedMotion: true });
    check(await openStep(page, lang, 'direct'), `${lang}-${width}-reduced: step did not open`);
    check(await waitFor(page, `document.querySelector('.viz')?.getAttribute('data-animation-phase') === '5'`), `${lang}-${width}-reduced: not final`);
    const state = await page.evaluate(inspect);
    const name = `${lang}-${width}-reduced-final`;
    for (const defect of mechanismDefects(state, lang)) failures.push(`${name}: ${defect}`);
    check(state.eventFill === 'var(--accent-soft)' && state.prFill === 'var(--accent-soft)', `${name}: reduced event/PR colour contradicts the legend`);
    checkGeometry(state, name, width < 600);
    writeFileSync(join(out, `${name}.png`), await page.screenshot());
    states.push({ name, combo: `${lang}-${width}`, entry: 'direct', reducedMotion: true, ...state });
    await page.close();
  }

  for (const lang of ['en', 'zh']) {
    const page = await browser.tab({ width: 390, height: 844, mobile: true, reducedMotion: true });
    await openStep(page, lang, 'direct');
    await page.press('ArrowRight');
    check(await waitFor(page, `document.querySelector('.viz')?.getAttribute('data-animation-step') === '8'`), `${lang} Step 8→9: wrong next step`);
    const state = await page.evaluate(`({ step: Number(document.querySelector('.viz')?.getAttribute('data-animation-step')) + 1, caption: document.querySelector('.caption')?.textContent.trim(), counter: document.querySelector('.counter')?.textContent.trim().replace(/ +/g, ' ') })`);
    check(state.step === 9 && state.counter === '09 / 10' && state.caption.includes(lang === 'zh' ? '六个问题' : 'six questions'), `${lang} Step 8→9: wrong handoff ${JSON.stringify(state)}`);
    seamStates.push({ name: `${lang}-390-step8-to-9`, ...state });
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
      const guide = [...body.querySelectorAll('a')].find((a) => a.href.includes('50ed4c'));
      const bodyRect = body.getBoundingClientRect();
      return {
        expanded: document.querySelector('button.deep')?.getAttribute('aria-expanded'),
        open: panel?.open,
        focusInside: panel?.contains(document.activeElement),
        text: body?.innerText || '',
        guideHref: guide?.href || '',
        bodyOverflow: body ? body.scrollWidth - body.clientWidth : null,
        pageOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        katexOverflow: body ? [...body.querySelectorAll('.katex-display, .katex')].map((el) => { const r = el.getBoundingClientRect(); return Math.max(0, r.right - bodyRect.right, bodyRect.left - r.left); }) : [],
        tableOverflow: body ? [...body.querySelectorAll('table')].map((el) => { const r = el.getBoundingClientRect(); return Math.max(0, r.right - bodyRect.right, bodyRect.left - r.left); }) : [],
        stageMinFont: stage.minFont,
        stageMinFontText: stage.minFontText,
      };
    })()`);
    const name = `${lang}-${width}-deep`;
    check(state.expanded === 'true' && state.open && state.focusInside, `${name}: drawer or focus did not open`);
    check(state.bodyOverflow <= 1 && state.pageOverflow <= 1, `${name}: body/page overflow ${state.bodyOverflow}/${state.pageOverflow}`);
    check(state.katexOverflow.every((value) => value <= 1) && state.tableOverflow.every((value) => value <= 1), `${name}: KaTeX or table overflow ${JSON.stringify({ katex: state.katexOverflow, table: state.tableOverflow })}`);
    check(state.stageMinFont >= 10, `${name}: drawer-open stage font ${state.stageMinFont} on ${state.stageMinFontText}`);
    check(state.guideHref.includes('docs_new/docs/developer_guide/contribution_guide.mdx'), `${name}: wrong pinned guide URL`);
    for (const marker of ['PR #123', 'checks(A)', 'checks(B)', 'queued', 'running', 'passed', '50ed4c', lang === 'zh' ? '构造' : 'constructed', lang === 'zh' ? '第 9 步' : 'Step 9']) check(state.text.includes(marker), `${name}: missing deep marker ${marker}`);
    check(!state.text.includes('/tag-and-rerun-ci(A)'), `${name}: literal-looking head argument remains`);
    writeFileSync(join(out, `${name}.png`), await page.screenshot());
    await page.press('Escape');
    await sleep(150);
    const closed = await page.evaluate(`({ open: document.querySelector('#deep-panel')?.open, focus: document.activeElement === document.querySelector('button.deep') })`);
    check(!closed.open && closed.focus, `${name}: Escape or focus return failed`);
    deepStates.push({ name, ...state, closed });
    await page.close();
  }

  for (const kind of ['deleted-A', 'passed-B']) {
    const page = await browser.tab({ reducedMotion: true });
    await openStep(page, 'en', 'direct');
    if (kind === 'deleted-A') await page.evaluate(`document.querySelector('[data-check="A"]')?.remove()`);
    else await page.evaluate(`document.querySelector('[data-check="B"]')?.setAttribute('data-status', 'passed')`);
    const state = await page.evaluate(inspect);
    const defects = mechanismDefects(state, 'en');
    check(defects.length > 0, `negative control ${kind} did not detect the broken history`);
    negativeControls.push({ kind, detected: defects });
    await page.close();
  }
} finally {
  browser.close();
}
const normal = states.filter((state) => !state.reducedMotion);
writeFileSync(join(out, 'report.json'), JSON.stringify({ states, deepStates, seamStates, negativeControls, failures }, null, 2) + '\n');
console.log(JSON.stringify({ stageStates: states.length, mechanismTransitions: normal.length - (normal.length / 6), deepStates: deepStates.length, seamStates: seamStates.length, minStageFont: Math.min(...states.map((state) => state.minFont)), minDrawerOpenFont: Math.min(...deepStates.map((state) => state.stageMinFont)), maxControlsBottom: Math.max(...states.filter((state) => state.viewportHeight === 844).map((state) => state.controlsBottom)), negativeControls, failures }, null, 2));
process.exitCode = failures.length ? 1 : 0;
