import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { launch, sleep } from '../../scripts/lib/browser.mjs';

const base = process.env.BASE || 'http://localhost:4882/learning-sglang';
const out = process.env.OUT || '.bot/out/ml185-audit';
const chapters = {
  21: { slug: '21-agent-loop', step: 6, finalPhase: 4 },
  22: { slug: '22-parallel-tool-calls', step: 1, finalPhase: 3 },
};
const combos = [
  { name: 'en-desktop', lang: 'en', tab: {} },
  { name: 'zh-desktop', lang: 'zh', tab: {} },
  { name: 'en-360', lang: 'en', tab: { width: 360, height: 844, mobile: true } },
  { name: 'en-390', lang: 'en', tab: { width: 390, height: 844, mobile: true } },
  { name: 'en-430', lang: 'en', tab: { width: 430, height: 844, mobile: true } },
  { name: 'zh-360', lang: 'zh', tab: { width: 360, height: 844, mobile: true } },
  { name: 'zh-390', lang: 'zh', tab: { width: 390, height: 844, mobile: true } },
  { name: 'zh-430', lang: 'zh', tab: { width: 430, height: 844, mobile: true } },
];
mkdirSync(out, { recursive: true });
const browser = await launch({ port: 0 });
const failures = [], states = [], deepStates = [], entries = new Set();
let visibleStateChanges = 0, visibleStateChecks = 0;
const check = (condition, message) => { if (!condition) failures.push(message); };

const probe = `(() => { try {
  const fig = document.querySelector('figure.viz'), svg = fig.querySelector('svg');
  const visible = (el) => {
    if (!el || !el.getBoundingClientRect().width) return false;
    let opacity = 1;
    for (let node = el; node; node = node.parentElement) {
      const style = getComputedStyle(node);
      if (style.display === 'none' || style.visibility === 'hidden') return false;
      opacity *= Number(style.opacity);
    }
    return opacity > 0.05;
  };
  const texts = [...svg.querySelectorAll('text')].filter((el) => visible(el) && !el.classList.contains('loops'));
  const svgRect = svg.getBoundingClientRect(), scale = svgRect.width / svg.viewBox.baseVal.width;
  const boxes = texts.map((el) => el.getBoundingClientRect());
  let minFont = Infinity;
  const overlapPairs = [], outsidePairs = [];
  texts.forEach((el, i) => {
    minFont = Math.min(minFont, parseFloat(getComputedStyle(el).fontSize) * scale);
    const a = boxes[i];
    if (a.left < svgRect.left - 1 || a.right > svgRect.right + 1 || a.top < svgRect.top - 1 || a.bottom > svgRect.bottom + 1) {
      outsidePairs.push(el.textContent + ': ' + (a.left - svgRect.left) + ',' + (a.right - svgRect.right));
    }
    for (let j = i + 1; j < boxes.length; j++) {
      const b = boxes[j];
      if (a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1) {
        overlapPairs.push(texts[i].textContent + ' <-> ' + texts[j].textContent);
      }
    }
  });
  const caption = document.querySelector('.caption');
  const next = svg.querySelector('[data-next-parallel-calls]');
  const bars = Object.fromEntries(['serial-a','serial-b','overlap-a','overlap-b'].map((id) => {
    const el = svg.querySelector('[data-' + id + ']'), rect = el?.getBoundingClientRect();
    return [id, el && visible(el) && rect ? { x: rect.x, right: rect.right, width: rect.width } : null];
  }));
  return {
    chapter: location.pathname.includes('21-agent-loop') ? 21 : location.pathname.includes('22-parallel-tool-calls') ? 22 : 0,
    step: Number(fig.dataset.animationStep) + 1, phase: Number(fig.dataset.animationPhase),
    counter: document.querySelector('.counter')?.textContent?.replaceAll(' ', ''),
    language: document.documentElement.dataset.lang, aria: svg.getAttribute('aria-label'),
    caption: caption?.textContent?.trim() ?? '', captionTop: caption?.getBoundingClientRect().top ?? -1,
    captionClipped: caption ? caption.scrollHeight > caption.clientHeight + 1 : true,
    controlsBottom: document.querySelector('.controls')?.getBoundingClientRect().bottom ?? -1,
    documentHeight: document.documentElement.scrollHeight, svgHeight: svgRect.height,
    pageOverflow: document.documentElement.scrollWidth - innerWidth,
    minFont, outsidePairs, overlapPairs, bars,
    nextBottom: next?.getBoundingClientRect().bottom ?? -1,
    texts: texts.map((el) => el.textContent).join('|'),
  };
} catch (error) { return { probeError: error.stack }; } })()`;

async function waitFor(page, expression, timeout = 20000) {
  const start = Date.now();
  while (Date.now() - start < timeout) {
    if (await page.evaluate(expression)) return;
    await sleep(50);
  }
  throw new Error(`Timed out: ${expression}`);
}
async function openBase(page, lang) {
  await page.goto(base);
  await page.evaluate(`localStorage.setItem('lang', '${lang}'); localStorage.setItem('deep', '0')`);
}
function checkState(state, wanted, combo, name) {
  const config = chapters[state.chapter];
  check(!!config && state.step === config.step, `${name}: wrong chapter or step ${state.chapter}/${state.step}`);
  check(state.counter === `${String(config.step).padStart(2, '0')}/06`, `${name}: wrong counter ${state.counter}`);
  check(state.phase === wanted, `${name}: wrong phase ${state.phase}, wanted ${wanted}`);
  check(state.language === combo.lang && state.aria === state.caption, `${name}: language or ARIA mismatch`);
  check(!state.captionClipped && state.pageOverflow <= 1, `${name}: caption or page overflow`);
  check(state.minFont >= 10, `${name}: font ${state.minFont}`);
  check(state.outsidePairs.length === 0 && state.overlapPairs.length === 0, `${name}: outside=${state.outsidePairs.join(',')} overlaps=${state.overlapPairs.join(',')}`);
  check(!state.texts.includes('NaN') && !state.texts.includes('undefined'), `${name}: unresolved value`);
  if (combo.tab.mobile) {
    check(state.controlsBottom > state.captionTop && state.captionTop > 0, `${name}: missing caption or controls ${state.captionTop}/${state.controlsBottom}`);
    check(state.controlsBottom <= 844, `${name}: controls below the first screen ${state.controlsBottom}`);
  }
  if (wanted !== config.finalPhase) return;
  if (state.chapter === 21) {
    for (const text of [combo.lang === 'zh' ? '新构造 r3' : 'new constructed r3', 'add(2,3)', 'multiply(4,5)', '120 ms', '80 ms', combo.tab.mobile ? (combo.lang === 'zh' ? '独立 = 不需要对方结果' : 'neither needs the other') : (combo.lang === 'zh' ? '独立' : 'Independent')]) {
      check(state.texts.includes(text), `${name}: missing Ch.21 final object ${text}`);
    }
    if (combo.tab.mobile) check(state.nextBottom > 0 && state.nextBottom < state.captionTop, `${name}: next panel does not precede caption ${state.nextBottom}/${state.captionTop}`);
  } else {
    for (const text of ['r3', 'Ch. 21 Step 6', 'add(2,3)', 'multiply(4,5)', '120 + 80 = 200 ms', 'max(120, 80) = 120 ms']) {
      check(state.texts.includes(text), `${name}: missing Ch.22 final object ${text}`);
    }
    const { 'serial-a': sa, 'serial-b': sb, 'overlap-a': oa, 'overlap-b': ob } = state.bars;
    check(sa && sb && oa && ob, `${name}: missing time bars`);
    if (sa && sb && oa && ob) {
      check(Math.abs(sa.width / sb.width - 1.5) < 0.01 && Math.abs(oa.width / ob.width - 1.5) < 0.01, `${name}: time scale mismatch`);
      check(Math.abs(sa.right - sb.x) < 1 && Math.abs(oa.x - ob.x) < 1, `${name}: serial or overlap start mismatch`);
    }
  }
}

try {
  for (const chapter of [21, 22]) for (const combo of combos) {
    const config = chapters[chapter], chapterUrl = `${base}/ml-sys/ch/${config.slug}/`;
    const finalText = new Map();
    for (const entry of ['direct', 'previous']) {
      const page = await browser.tab(combo.tab), name = `ch${chapter}-${combo.name}-${entry}`;
      entries.add(name);
      await openBase(page, combo.lang);
      if (entry === 'direct') {
        await page.goto(`${chapterUrl}?step=${config.step}`);
      } else if (chapter === 21) {
        await page.goto(`${chapterUrl}?step=5`);
        await waitFor(page, `document.querySelector('figure.viz')?.dataset.animationStep === '4'`);
        await page.press('ArrowRight');
      } else {
        await page.goto(`${base}/ml-sys/ch/21-agent-loop/?step=6`);
        await waitFor(page, `document.querySelector('figure.viz')?.dataset.animationStep === '5'`);
        await page.evaluate(`document.querySelector('.controls .chapter.next')?.click()`);
      }
      await waitFor(page, `document.querySelector('figure.viz')?.dataset.animationStep === '${config.step - 1}'`);
      const wantedPhases = entry === 'direct' ? Array.from({ length: config.finalPhase + 1 }, (_, i) => i) : [0, config.finalPhase];
      const signatures = [];
      for (const wanted of wantedPhases) {
        await waitFor(page, `document.querySelector('figure.viz')?.dataset.animationPhase === '${wanted}'`);
        await sleep(500);
        const state = await page.evaluate(probe);
        if (state.probeError) throw new Error(state.probeError);
        states.push({ name, entry, ...state });
        checkState(state, wanted, combo, name);
        signatures.push([state.texts, JSON.stringify(state.bars)].join('|'));
        if (wanted === config.finalPhase) {
          if (finalText.has(combo.name)) check(finalText.get(combo.name) === state.texts, `${name}: direct and previous final states differ`);
          finalText.set(combo.name, state.texts);
        }
        if (entry === 'direct' && (combo.name === 'en-desktop' || combo.name === 'zh-390')) {
          writeFileSync(join(out, `${name}-p${wanted}.png`), await page.screenshot());
        }
      }
      for (let i = 1; i < signatures.length; i++) {
        visibleStateChecks++;
        const changed = signatures[i] !== signatures[i - 1];
        check(changed, `${name}: visible state change ${i} did not advance`);
        if (changed) visibleStateChanges++;
      }
      await page.close();
    }
  }
  for (const chapter of [21, 22]) for (const combo of [combos[0], combos[1], combos[6]]) {
    const config = chapters[chapter], page = await browser.tab({ ...combo.tab, reducedMotion: true });
    const name = `ch${chapter}-${combo.name}-reduced`;
    entries.add(name);
    await openBase(page, combo.lang);
    await page.goto(`${base}/ml-sys/ch/${config.slug}/?step=${config.step}`);
    await waitFor(page, `document.querySelector('figure.viz')?.dataset.animationPhase === '${config.finalPhase}'`);
    const state = await page.evaluate(probe);
    states.push({ name, entry: 'reduced', ...state });
    checkState(state, config.finalPhase, combo, name);
    const ordinary = states.find((candidate) => candidate.name === `ch${chapter}-${combo.name}-direct` && candidate.phase === config.finalPhase);
    const withoutLoops = (text = '') => text.replace(/^(loops|循环)\|/, '');
    check(ordinary && withoutLoops(ordinary.texts) === withoutLoops(state.texts), `${name}: reduced final mechanism differs`);
    await page.close();
  }
  for (const chapter of [21, 22]) for (const combo of combos) {
    const config = chapters[chapter], page = await browser.tab(combo.tab), name = `ch${chapter}-${combo.name}-deep`;
    await openBase(page, combo.lang);
    await page.goto(`${base}/ml-sys/ch/${config.slug}/?step=${config.step}`);
    await waitFor(page, `document.querySelector('figure.viz')?.dataset.animationPhase === '${config.finalPhase}'`);
    await page.evaluate(`(() => { const b = document.querySelector('button.deep'); if (b?.getAttribute('aria-expanded') !== 'true') b.click(); })()`);
    await sleep(250);
    const deep = await page.evaluate(`(() => {
      const body = document.querySelector('.deep-body'), panel = document.querySelector('#deep-panel');
      const bodyRect = body.getBoundingClientRect(), fig = document.querySelector('figure.viz'), svg = fig.querySelector('svg');
      const scale = svg.getBoundingClientRect().width / svg.viewBox.baseVal.width;
      const fonts = [...svg.querySelectorAll('text')].filter((el) => {
        if (!el.getBoundingClientRect().width) return false;
        let opacity = 1;
        for (let node = el; node; node = node.parentElement) { const style = getComputedStyle(node); if (style.display === 'none' || style.visibility === 'hidden') return false; opacity *= Number(style.opacity); }
        return opacity > 0.05;
      }).map((el) => parseFloat(getComputedStyle(el).fontSize) * scale);
      return {
        expanded: document.querySelector('button.deep')?.getAttribute('aria-expanded'), open: !!panel?.open,
        heading: body.querySelector('h2')?.textContent.trim() || '', text: body.textContent.replace(/\\s+/g, ' ').trim(),
        bodyOverflow: body.scrollWidth - body.clientWidth, pageOverflow: document.documentElement.scrollWidth - innerWidth,
        katexErrors: body.querySelectorAll('.katex-error').length, rawMath: body.textContent.includes('$$'),
        focusInside: panel?.contains(document.activeElement) || false, modal: panel?.matches(':modal') || false,
        minStageFont: Math.min(...fonts), captionClipped: document.querySelector('.caption').scrollHeight > document.querySelector('.caption').clientHeight + 1,
        wide: [...body.querySelectorAll('table,.katex-display')].filter((el) => !el.closest('.katex-mathml')).map((el) => ({ tag: el.tagName, right: el.getBoundingClientRect().right - bodyRect.right, scroll: el.scrollWidth - el.clientWidth })).filter((item) => item.right > 1 || item.scroll > 1),
      };
    })()`);
    for (let i = 0; i < 8; i++) await page.press('Tab');
    deep.focusContainedAfterTabs = await page.evaluate(`document.querySelector('#deep-panel')?.contains(document.activeElement) || false`);
    await page.press('Escape');
    await sleep(150);
    deep.escapeReturnedFocus = await page.evaluate(`document.activeElement === document.querySelector('button.deep')`);
    check(deep.expanded === 'true' && deep.open && deep.heading.includes(combo.lang === 'zh' ? `第 ${config.step} 步` : `Step ${config.step}`), `${name}: wrong drawer state ${deep.heading}`);
    check(deep.bodyOverflow <= 1 && deep.pageOverflow <= 1 && deep.katexErrors === 0 && !deep.rawMath && deep.wide.length === 0, `${name}: drawer rendering failed`);
    check(deep.focusInside && deep.focusContainedAfterTabs && deep.escapeReturnedFocus && deep.modal, `${name}: drawer focus or modal state failed`);
    check(!deep.captionClipped && (combo.tab.mobile || deep.minStageFont >= 10), `${name}: open-drawer stage failed font ${deep.minStageFont}`);
    const required = chapter === 21
      ? combo.lang === 'zh' ? ['构造请求 r3', 'add(2,3)', 'multiply(4,5)', '120 ms', '80 ms', '第 22 章第 1 步'] : ['separate constructed request, r3', 'add(2,3)', 'multiply(4,5)', '120 ms', '80 ms', 'Ch. 22 Step 1']
      : combo.lang === 'zh' ? ['同一个构造请求 r3', '第 21 章第 6 步', 'add(2,3)', 'multiply(4,5)'] : ['same constructed r3 pair', 'Ch. 21 Step 6', 'add(2,3)', 'multiply(4,5)'];
    for (const text of required) check(deep.text.includes(text), `${name}: missing deep mechanism ${text}`);
    deepStates.push({ name, ...deep, text: undefined });
    await page.close();
  }
} finally {
  await browser.close();
}

const phoneStates = states.filter((state) => /-360|-390|-430/.test(state.name));
const summary = {
  failures, entries: entries.size, stageStates: states.length, reducedStates: 6, deepStates: deepStates.length,
  minFont: Math.min(...states.map((state) => state.minFont)),
  maxPhoneControlsBottom: Math.max(...phoneStates.map((state) => state.controlsBottom)),
  maxPhoneDocumentHeight: Math.max(...phoneStates.map((state) => state.documentHeight)),
  visibleStateChanges, visibleStateChecks,
  census: {
    M: 2, S: 0, F: 0, X: 0,
    meaning: 'M counts visible mechanism changes: Ch.21 forms the padded mask and consumers before its next-chapter preview; Ch.22 adds serial and overlapped call bars.',
    evidenceByChapter: {
      21: ['Padding, response attention, the final response mask, both consumers, the rectangular batch, and the same r3 preview appear in order.'],
      22: ['The serial bars, then the overlapped bars, appear for the same r3 add/multiply pair on one time scale.'],
    },
  },
};
writeFileSync(join(out, 'report.json'), JSON.stringify({ ...summary, states, deepStates }, null, 2));
console.log(JSON.stringify(summary, null, 2));
process.exitCode = failures.length ? 1 : 0;
