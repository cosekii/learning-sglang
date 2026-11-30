// Z01: ML 16 Steps 6–8 mechanism, loop, legend, layout, entry, and deep-drawer audit.
import { mkdirSync, writeFileSync } from 'node:fs';
import { launch, sleep } from '../../scripts/lib/browser.mjs';

const origin = process.env.BASE ?? 'http://localhost:4399';
const base = `${origin}/learning-sglang/ml-sys/ch/16-engineering-practice/`;
const out = new URL('./z01-author-check-audit/', import.meta.url).pathname;
mkdirSync(out, { recursive: true });
const combos = [
  { name: 'en-desktop', lang: 'en', tab: {} },
  { name: 'zh-desktop', lang: 'zh', tab: {} },
  { name: 'zh-390', lang: 'zh', tab: { width: 390, height: 844, mobile: true } },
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
  const scale = svgRect.width / svg.viewBox.baseVal.width;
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
  const cardOverflows = [];
  for (const card of svg.querySelectorAll('[data-card]')) {
    const frame = card.querySelector('rect').getBoundingClientRect();
    for (const text of card.querySelectorAll('text')) {
      const r = text.getBoundingClientRect();
      if (r.left < frame.left - 1 || r.right > frame.right + 1 || r.top < frame.top - 1 || r.bottom > frame.bottom + 1) {
        cardOverflows.push(text.textContent);
      }
    }
  }
  const cards = [...svg.querySelectorAll('[data-card]')];
  const colourObjects = (fill) => cards.filter((g) => {
    const rect = g.querySelector('rect');
    return rect?.getAttribute('fill') === fill && Number(getComputedStyle(g).opacity) > 0.01 && rect.getBoundingClientRect().width > 0;
  }).length;
  const dialog = document.querySelector('dialog.deep-panel');
  const body = dialog?.querySelector('.deep-body');
  const stage = document.querySelector('.stage').getBoundingClientRect();
  const canvas = document.querySelector('.canvas').getBoundingClientRect();
  return {
    step: fig.dataset.animationStep,
    phase: fig.dataset.animationPhase,
    finalPhase: fig.dataset.animationFinalPhase,
    counter: document.querySelector('.counter')?.textContent?.replace(/\s+/g, ' ').trim() ?? '',
    language: document.documentElement.dataset.lang,
    texts: texts.map((el) => el.textContent).join('|'),
    minFont: Math.round(minFont * 1000) / 1000,
    overlap, out, cardOverflows,
    cards: cards.length,
    opaqueCards: cards.filter((g) => Number(getComputedStyle(g).opacity) > 0.95).length,
    currentCard: cards.findIndex((g) => g.querySelector('rect')?.getAttribute('stroke-width') === '3'),
    blueObjects: colourObjects('var(--accent-soft)'),
    orangeObjects: colourObjects('var(--gen-soft)'),
    loopBadge: Boolean(svg.querySelector('.lp-fill')),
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

const failures = [];
const states = [];
const finals = {};
const check = (condition, message) => { if (!condition) failures.push(message); };
const checkSceneRequirements = (state, name, lang) => {
  const loopLabel = lang === 'zh' ? '循环' : 'loops';
  check(state.loopBadge && state.texts.includes(loopLabel), `${name}: looping step has no loops bar`);
  const needsOrange = state.texts.includes(lang === 'zh' ? '橙' : 'orange');
  check(state.blueObjects > 0 && (!needsOrange || state.orangeObjects > 0), `${name}: legend colour lacks a visible card ${JSON.stringify({ blue: state.blueObjects, orange: state.orangeObjects, needsOrange })}`);
};
const read = (page) => page.evaluate(probe);
const waitState = async (page, step, phase, timeout = 30000) => {
  const start = Date.now();
  while (Date.now() - start < timeout) {
    const state = await read(page);
    if (state.step === String(step - 1) && state.phase === String(phase) && state.counter === `0${step} / 08`) return state;
    await sleep(50);
  }
  throw new Error(`Timed out at step ${step}, phase ${phase}`);
};
const settled = async (page, step, phase) => {
  await waitState(page, step, phase);
  await sleep(500);
  const state = await waitState(page, step, phase);
  check(state.phase === String(phase), `s${step}: phase moved during ${phase} sample`);
  return state;
};

const browser = await launch({ port: 0 });
try {
  for (const step of [6, 7, 8]) {
    for (const combo of combos) {
      for (const entry of ['direct', 'previous']) {
        const page = await browser.tab(combo.tab);
        const name = `s${step}-${combo.name}-${entry}`;
        await page.goto(base);
        await page.evaluate(`localStorage.setItem('lang', '${combo.lang}')`);
        await page.goto(`${base}?step=${entry === 'direct' ? step : step - 1}`);
        if (entry === 'previous') {
          await waitState(page, step - 1, 0);
          await page.press('ArrowRight');
        }
        const early = await settled(page, step, 0);
        states.push({ name, moment: 'early', mechanism: 'H', ...early });
        check(early.language === combo.lang, `${name}: wrong language ${early.language}`);
        checkSceneRequirements(early, name, combo.lang);
        check(early.cards === 4 && early.opaqueCards === 1 && early.currentCard === 0, `${name}: early rendered cards ${early.cards}, opaque ${early.opaqueCards}, current ${early.currentCard}`);
        const lastTitle = step === 6
          ? (combo.lang === 'zh' ? '下一步 · 作者自查' : 'NEXT · AUTHOR CHECK')
          : step === 7
            ? (combo.lang === 'zh' ? '5 测试 · 6 先讨论' : '5 TEST · 6 DISCUSS')
            : (combo.lang === 'zh' ? '找出原因' : 'FIND THE CAUSE');
        check(!early.texts.includes(lastTitle), `${name}: last card exists before its phase`);
        check(early.minFont >= 10 && early.overlap === 0 && early.out === 0 && early.cardOverflows.length === 0 && early.pageOverflow <= 0, `${name}: early geometry ${JSON.stringify({ font: early.minFont, overlap: early.overlap, out: early.out, cards: early.cardOverflows, page: early.pageOverflow })}`);
        writeFileSync(`${out}${name}-p0.png`, await page.screenshot());

        const final = await settled(page, step, 4);
        states.push({ name, moment: 'final', mechanism: 'H', ...final });
        check(final.finalPhase === '4' && final.opaqueCards === final.cards, `${name}: final reveal ${final.opaqueCards}/${final.cards}`);
        check(final.opaqueCards > early.opaqueCards, `${name}: no mechanism reveal`);
        check(final.minFont >= 10 && final.overlap === 0 && final.out === 0 && final.cardOverflows.length === 0 && final.pageOverflow <= 0, `${name}: final geometry ${JSON.stringify({ font: final.minFont, overlap: final.overlap, out: final.out, cards: final.cardOverflows, page: final.pageOverflow })}`);
        checkSceneRequirements(final, name, combo.lang);
        if (step === 6) {
          check(final.texts.includes(combo.lang === 'zh' ? '6 个答案' : '6 answers'), `${name}: missing author-check handoff`);
        } else if (step === 7) {
          const expected = combo.name === 'zh-390'
            ? ['为什么 → 复现', '新依赖？', '依赖 = 其他项目的代码', '抽象 = 多处共用的代码']
            : combo.lang === 'zh'
              ? ['六个答案', '依赖 = 其他项目的代码', '抽象 = 多处共用的代码', '下一步：除了代码']
              : ['six answers', "dependency = another project's code", 'abstraction = a shared helper', 'next: what can you contribute besides code?'];
          for (const text of expected) check(final.texts.includes(text), `${name}: missing ${text}`);
        } else {
          const expected = combo.name === 'zh-390'
            ? ['文档 · 翻译 · 复现', '找出 bug 的原因', '数据：第 1、13 章', '同一系统，四种看法']
            : combo.lang === 'zh'
              ? ['代码是一种方式', '数据（第 1、13 章）', '同一个系统，四种看法']
              : ['code is one way', 'data (Ch. 1, 13)', 'one system, four ways to look at it'];
          for (const text of [...expected, 'update weights', '→ 更新权重']) check(final.texts.includes(text), `${name}: missing ${text}`);
        }
        const key = `s${step}-${combo.name}`;
        if (finals[key] && finals[key] !== final.texts) failures.push(`${name}: direct/previous final text differs`);
        finals[key] ??= final.texts;
        writeFileSync(`${out}${name}-p4.png`, await page.screenshot());

        await page.evaluate(`document.querySelector('button.deep').click()`);
        await sleep(400);
        const deep = await read(page);
        states.push({ name, moment: 'deep', ...deep });
        check(deep.dialogOpen && deep.ariaExpanded === 'true' && deep.focusInside, `${name}: modal/focus not open`);
        check(deep.deepTitle.includes(String(step)), `${name}: wrong deep title ${deep.deepTitle}`);
        if (step >= 7) {
          check(deep.deepText.includes('zero-to-sglang'), `${name}: missing course source`);
          check(deep.deepText.includes(combo.lang === 'zh'
            ? (step === 7 ? '依赖' : '定位问题')
            : (step === 7 ? 'dependency' : 'issue isolation')), `${name}: wrong deep section`);
        }
        check(JSON.stringify(deep.stage) === JSON.stringify(final.stage), `${name}: drawer resized stage`);
        check(deep.deepOverflow <= 1 && deep.pageOverflow <= 0 && deep.minFont >= 10, `${name}: deep overflow/font failure`);
        if (combo.name === 'zh-390') check(deep.canvasVisible && deep.dialogTop > 0, `${name}: drawer covers the whole slide`);
        if (entry === 'direct') writeFileSync(`${out}${name}-deep.png`, await page.screenshot());
        for (let i = 0; i < 8; i++) {
          await page.press('Tab');
          check(await page.evaluate(`document.querySelector('dialog.deep-panel').contains(document.activeElement)`), `${name}: Tab ${i + 1} escaped dialog`);
        }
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
writeFileSync(`${out}report.json`, JSON.stringify({ failures, states }, null, 2));
console.log(JSON.stringify({ failures, stateCount: states.length }, null, 2));
process.exit(failures.length ? 1 : 0);
