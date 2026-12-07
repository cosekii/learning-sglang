// ML 16 Step 8: CI trigger sequence, geometry, color and deep-drawer audit.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { launch, sleep } from '../../scripts/lib/browser.mjs';

const base = (process.env.BASE || 'http://localhost:4812/learning-sglang').replace(/\/$/, '');
const out = process.env.OUT || '.bot/out/ml16-ci-trigger-audit';
const url = `${base}/ml-sys/ch/16-engineering-practice/`;
const states = [];
const deepStates = [];
const failures = [];
mkdirSync(out, { recursive: true });
const check = (condition, message) => { if (!condition) failures.push(message); };
const componentSource = readFileSync('src/components/ml-sys/EngineeringPractice.svelte', 'utf8');
const pushCard = componentSource.match(/\{ title: 'PUSH A → B'[\s\S]*?tone: 'blue' \}/)?.[0] || '';
check((pushCard.match(/body2Zh:/g) || []).length === 1, 'PUSH card must have exactly one body2Zh key');
const ideasSource = readFileSync('docs/ideas.md', 'utf8');
check(ideasSource.includes('Steps 9–10 保留原作者六问和非代码贡献'), 'Z25 keeps the shifted checklist step numbers');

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
  for (const group of svg.querySelectorAll('[data-card]')) {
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
  const fills = (name) => [...svg.querySelectorAll('rect[fill*="' + name + '"]')].filter((el) => opacity(el) >= 0.9).map((el) => getComputedStyle(el).fill);
  const caption = document.querySelector('.caption');
  const cards = [...svg.querySelectorAll('[data-card]')].filter((el) => opacity(el) >= 0.9).map((el) => el.textContent.trim().replace(/ +/g, ' '));
  return {
    step: Number(root.getAttribute('data-animation-step')) + 1,
    phase: Number(root.getAttribute('data-animation-phase')),
    finalPhase: Number(root.getAttribute('data-animation-final-phase')),
    counter: document.querySelector('.counter')?.textContent.trim().replace(/ +/g, ' '),
    aria: svg.getAttribute('aria-label') || '',
    caption: caption?.textContent.trim().replace(/ +/g, ' ') || '',
    captionClipped: caption ? caption.scrollHeight > caption.clientHeight + 1 : true,
    texts: texts.map((el) => el.textContent.trim().replace(/ +/g, ' ')),
    cards,
    legends: [...svg.querySelectorAll('[data-legend]')].filter((el) => opacity(el) >= 0.9).map((el) => el.textContent.trim().replace(/ +/g, ' ')),
    minFont: sizes.length ? Math.min(...sizes.map((item) => item.size)) : 0,
    minFontText: sizes.sort((a, b) => a.size - b.size)[0]?.text || '',
    blueFills: fills('--accent-soft'),
    orangeFills: fills('--gen-soft'),
    overlaps, overflow, shapeCrossings,
    pageOverflow: document.documentElement.scrollWidth > document.documentElement.clientWidth + 1,
    svgBottom: svgRect.bottom,
    captionTop: caption?.getBoundingClientRect().top || 0,
    controlsBottom: document.querySelector('.controls')?.getBoundingClientRect().bottom || 0,
    viewportHeight: window.innerHeight,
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
    check(await openStep(page, combo.lang, entry), `${combo.name} ${entry}: Step 8 did not open`);
    for (let phase = 0; phase <= 3; phase++) {
      const reached = await waitFor(page, `document.querySelector('.viz')?.getAttribute('data-animation-phase') === '${phase}'`);
      await sleep(600);
      const state = await page.evaluate(inspect);
      const name = `${combo.name}-${entry}-p${phase}`;
      check(reached && !state.missing, `${name}: phase or viz missing`);
      if (state.missing) continue;
      check(state.step === 8 && state.phase === phase && state.finalPhase === 3 && state.counter === '08 / 10', `${name}: wrong identity`);
      check(state.aria.includes(state.caption) && !state.captionClipped, `${name}: ARIA or caption failed`);
      check(state.caption.includes('/tag-and-rerun-ci'), `${name}: caption does not name the trigger command`);
      check(state.legends.length === 1 && state.legends[0].includes(combo.lang === 'zh' ? '状态或操作' : 'trigger state or action'), `${name}: missing trigger-state/action legend ${JSON.stringify(state.legends)}`);
      check(state.minFont >= 10, `${name}: minimum font ${state.minFont} on ${state.minFontText}`);
      check(!state.overlaps.length && !state.overflow.length && !state.shapeCrossings.length && !state.pageOverflow, `${name}: geometry failed ${JSON.stringify({ overlaps: state.overlaps, overflow: state.overflow, shapeCrossings: state.shapeCrossings })}`);
      check(state.blueFills.every((fill) => fill !== 'rgb(0, 0, 0)') && state.orangeFills.every((fill) => fill !== 'rgb(0, 0, 0)'), `${name}: unresolved black fill`);
      check(state.cards.length === Math.min(phase + 1, 3), `${name}: visible card count ${state.cards.length}`);
      const joinedCards = state.cards.join(' ');
      if (phase === 0) check(joinedCards.includes(combo.lang === 'zh' ? '没有标签' : 'NO LABEL') && !joinedCards.includes('/tag-and-rerun-ci'), `${name}: command appeared before its phase`);
      if (phase >= 1) check(joinedCards.includes('/tag-and-rerun-ci'), `${name}: missing trigger command`);
      if (phase >= 2) check(joinedCards.includes(combo.lang === 'zh' ? '从 A 推到 B' : 'PUSH A') && joinedCards.includes(combo.lang === 'zh' ? '在 B 上重跑' : 'rerun on B'), `${name}: missing new-commit recheck`);
      const joined = state.texts.join(' ');
      for (const marker of ['run-ci', combo.lang === 'zh' ? '当前提交' : 'current commit']) check(joined.includes(marker), `${name}: missing ${marker}`);
      check(joined.includes(combo.name.endsWith('desktop') ? (combo.lang === 'zh' ? 'label = PR 上的命名开关' : 'label = a named PR switch') : (combo.lang === 'zh' ? 'label = PR 开关' : 'label = PR switch')), `${name}: missing plain label definition`);
      check(joined.includes(combo.lang === 'zh' ? 'CI 机器有限' : 'CI machines are limited'), `${name}: missing limited-CI boundary`);
      if (combo.lang === 'en') check(!joined.includes('green'), `${name}: unexplained green wording remains`);
      if (combo.name.startsWith('zh-') && combo.name !== 'zh-desktop') {
        check(state.captionTop >= state.svgBottom - 1, `${name}: caption starts inside the SVG`);
        check(state.controlsBottom <= state.viewportHeight + 1, `${name}: input, caption and controls do not fit one reading context ${JSON.stringify({ svgBottom: state.svgBottom, captionTop: state.captionTop, controlsBottom: state.controlsBottom, viewportHeight: state.viewportHeight })}`);
      }
      if (phase === 0 || phase === 1 || phase === 3) writeFileSync(join(out, `${name}.png`), await page.screenshot());
      states.push({ name, combo: combo.name, entry, ...state });
    }
    await page.close();
  }

  for (const lang of ['en', 'zh']) for (const width of [1440, 360, 390, 430]) {
    const page = await browser.tab(width === 1440 ? {} : { width, height: 844, mobile: true });
    check(await openStep(page, lang, 'direct'), `${lang}-${width}-deep: step did not open`);
    await waitFor(page, `document.querySelector('.viz')?.getAttribute('data-animation-phase') === '3'`);
    await page.evaluate(`document.querySelector('button.deep')?.click()`);
    await sleep(500);
    const state = await page.evaluate(`(() => {
      const body = document.querySelector('.deep-body');
      const panel = document.querySelector('#deep-panel');
      const stage = ${inspect};
      const guide = [...body.querySelectorAll('a')].find((a) => a.href.includes('50ed4c'));
      return {
        expanded: document.querySelector('button.deep')?.getAttribute('aria-expanded'),
        open: panel?.open,
        focusInside: panel?.contains(document.activeElement),
        text: body?.innerText || '',
        guideHref: guide?.href || '',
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
    check(state.stageMinFont >= 10, `${name}: drawer-open stage font ${state.stageMinFont} on ${state.stageMinFontText}`);
    check(state.guideHref.includes('docs_new/docs/developer_guide/contribution_guide.mdx'), `${name}: wrong pinned guide URL ${state.guideHref}`);
    check(!state.text.includes('non-draft') && !state.text.includes('非草稿'), `${name}: stale non-draft claim remains`);
    check(state.text.includes(lang === 'zh' ? '状态或操作' : 'trigger state or action'), `${name}: deep color key mismatch`);
    for (const marker of ['/tag-and-rerun-ci', '/tag-run-ci-label', '50ed4c', lang === 'zh' ? '第 9 步' : 'Step 9']) check(state.text.includes(marker), `${name}: missing deep marker ${marker}`);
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
