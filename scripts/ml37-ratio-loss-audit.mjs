import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { launch, sleep } from './lib/browser.mjs';

const BASE = process.env.BASE || 'http://localhost:4325/learning-sglang/ml-sys/ch/37-off-policy-loss/';
const OUT = process.env.OUT || new URL('../.bot/out/ml37-ratio-loss-audit/', import.meta.url).pathname;
mkdirSync(OUT, { recursive: true });
const browser = await launch({ port: 0 });
const failures = [];
const stageSteps = (process.env.STEPS || '2,4,5').split(',').map(Number);
const runChain = process.env.CHAIN !== '0';
const stageEntries = [];
const chainEntries = [];
const deepEntries = [];
const fail = (scope, message) => failures.push(`${scope}: ${message}`);

async function waitFor(page, expression, timeout = 20000) {
  const start = Date.now();
  while (Date.now() - start < timeout) {
    if (await page.evaluate(expression)) return;
    await sleep(80);
  }
  throw new Error(`Timed out: ${expression}`);
}

const stateExpression = `(() => {
  const fig = document.querySelector('figure.viz');
  const svg = fig?.querySelector('svg');
  if (!fig || !svg) return null;
  const shown = (el) => {
    for (let node = el; node; node = node.parentElement) {
      const style = getComputedStyle(node);
      if (style.display === 'none' || style.visibility === 'hidden' || +style.opacity < 0.05) return false;
      if (node === svg) break;
    }
    return true;
  };
  const sr = svg.getBoundingClientRect();
  const texts = [...svg.querySelectorAll('text')].filter(shown).map((el) => {
    const r = el.getBoundingClientRect();
    const ctm = el.getScreenCTM();
    return { text: el.textContent.trim(), left: r.left, right: r.right, top: r.top, bottom: r.bottom,
      size: parseFloat(getComputedStyle(el).fontSize) * (ctm ? Math.hypot(ctm.b, ctm.d) : 1) };
  });
  const overflow = texts.filter((r) => r.left < sr.left - 1 || r.right > sr.right + 1 || r.top < sr.top - 1 || r.bottom > sr.bottom + 1)
    .map((r) => ({ text: r.text, left: r.left - sr.left, right: r.right - sr.right }));
  const cardOverflow = [...fig.querySelectorAll('[data-card]')].flatMap((card) => {
    const boundary = card.querySelector('rect')?.getBoundingClientRect();
    if (!boundary) return [];
    return [...card.querySelectorAll('text')].filter(shown).map((el) => {
      const r = el.getBoundingClientRect();
      return {
        card: card.dataset.card, text: el.textContent.trim(),
        left: Math.max(boundary.left - r.left, 0), right: Math.max(r.right - boundary.right, 0),
        top: Math.max(boundary.top - r.top, 0), bottom: Math.max(r.bottom - boundary.bottom, 0),
      };
    }).filter((r) => Math.max(r.left, r.right, r.top, r.bottom) > 1);
  });
  const overlaps = [];
  for (let i = 0; i < texts.length; i++) for (let j = i + 1; j < texts.length; j++) {
    const a = texts[i], b = texts[j];
    const x = Math.min(a.right, b.right) - Math.max(a.left, b.left);
    const y = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
    if (x > 1 && y > 1) overlaps.push([a.text, b.text, x, y]);
  }
  const controls = document.querySelector('.controls')?.getBoundingClientRect();
  const caption = document.querySelector('.caption');
  return {
    step: +fig.dataset.animationStep + 1, phase: +fig.dataset.animationPhase, finalPhase: +fig.dataset.animationFinalPhase,
    counter: document.querySelector('.counter')?.textContent.replace(/\\s+/g, ' ').trim(),
    aria: svg.getAttribute('aria-label'), captionText: caption?.textContent.replace(/\\s+/g, ' ').trim(),
    captionOverflow: caption ? caption.scrollHeight - caption.clientHeight : null,
    visibleText: texts.map((r) => r.text).join(' | '),
    cards: [...fig.querySelectorAll('[data-card]')].map((el) => el.dataset.card),
    identity: fig.querySelector('[data-wr-identity]')?.getAttribute('data-state') ?? null,
    ratioMarker: fig.querySelector('[data-ratio-marker]')?.getAttribute('data-ratio-marker') ?? null,
    minFont: texts.length ? Math.min(...texts.map((r) => r.size)) : null,
    overflow, cardOverflow, overlaps, documentOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    controlsBottom: controls?.bottom, captionTop: caption?.getBoundingClientRect().top,
    svgHeight: sr.height, viewportHeight: innerHeight,
  };
})()`;

function checkGeometry(scope, state, width, height) {
  for (const item of state.overflow) fail(scope, `phase ${state.phase} overflow ${JSON.stringify(item)}`);
  for (const item of state.cardOverflow) fail(scope, `phase ${state.phase} own-card overflow ${JSON.stringify(item)}`);
  for (const item of state.overlaps) fail(scope, `phase ${state.phase} overlap ${JSON.stringify(item)}`);
  if (state.documentOverflow > 1 || state.captionOverflow > 1) fail(scope, `page=${state.documentOverflow} caption=${state.captionOverflow}`);
  if (state.minFont < 10) fail(scope, `phase ${state.phase} font ${state.minFont}`);
  if (width < 600 && state.controlsBottom > height + 1) fail(scope, `controls ${state.controlsBottom} > viewport ${height}`);
  if (width < 600 && state.captionTop >= state.controlsBottom) fail(scope, 'caption/control order');
  if (state.aria !== state.captionText) fail(scope, `ARIA/caption mismatch at phase ${state.phase}`);
}

async function stageEntry(step, lang, width, height, entry) {
  const scope = `s${step}-${lang}-${width}-${entry}`;
  const page = await browser.tab({ width, height, mobile: width < 600, reducedMotion: entry === 'reduced' });
  const states = [];
  let previousText = null;
  try {
    const url = `${BASE}?step=${entry === 'previous' ? step - 1 : step}`;
    await page.goto(url);
    await page.evaluate(`localStorage.setItem('lang','${lang}'); localStorage.setItem('deep','0')`);
    await page.goto(url);
    if (entry === 'previous') {
      await waitFor(page, `document.querySelector('figure.viz')?.dataset.animationStep === '${step - 2}'`);
      await waitFor(page, `document.querySelector('figure.viz')?.dataset.animationPhase === document.querySelector('figure.viz')?.dataset.animationFinalPhase`);
      previousText = await page.evaluate(`[...document.querySelectorAll('figure.viz svg text')].map((el) => el.textContent.trim()).join(' | ')`);
      if (step === 2) {
        for (const text of width < 600 ? ['p_behave=0.25', 'p_prox=0.50', 'p_theta=0.75'] : ['p_behave = 0.25', 'p_prox = 0.50', 'p_theta = 0.75']) {
          if (!previousText.includes(text)) fail(scope, `missing Step 1 probability ${text}`);
        }
      }
      if (step === 6) {
        for (const text of ['−1.70', '−1.80']) {
          if (!previousText.includes(text)) fail(scope, `Step 5→6 seam lost ${text}`);
        }
      }
      await page.press('ArrowRight');
    }
    await waitFor(page, `document.querySelector('figure.viz')?.dataset.animationStep === '${step - 1}'`);
    await sleep(250);
    const seen = new Set();
    const started = Date.now();
    while (Date.now() - started < 12000) {
      let state = await page.evaluate(stateExpression);
      if (!state) throw new Error('missing figure');
      if (!seen.has(state.phase)) {
        await sleep(350);
        state = await page.evaluate(stateExpression);
        seen.add(state.phase);
        states.push(state);
        if (state.counter !== `0${step} / 06`) fail(scope, `counter ${state.counter}`);
        checkGeometry(scope, state, width, height);
        if (step === 2) {
          const expectedCards = state.phase === 0 ? ['behavior-ratio'] : ['behavior-ratio', 'policy-ratio'];
          if (state.cards.join(',') !== expectedCards.join(',')) fail(scope, `phase ${state.phase} cards ${state.cards.join(',')}`);
          if (state.identity !== (state.phase >= 2 ? 'shown' : null)) fail(scope, `phase ${state.phase} identity ${state.identity}`);
          if (state.phase === 2) {
            const formula = width < 600 ? 'w×r=(0.50/0.25)×(0.75/0.50)=3.00' : 'w × r = (0.50 ÷ 0.25) × (0.75 ÷ 0.50) = 3.00';
            for (const text of [formula, '3.00']) if (!state.visibleText.includes(text)) fail(scope, `missing identity ${text}`);
            const boundary = lang === 'zh' ? '另一种算法' : 'another algorithm';
            if (!state.visibleText.includes(boundary)) fail(scope, `missing product-clip boundary ${boundary}`);
            const clip = lang === 'zh' ? '只裁 r' : 'clip only r';
            if (!state.visibleText.includes(clip)) fail(scope, `missing r-only clip ${clip}`);
            const correction = lang === 'zh' ? '校正' : 'corrects';
            const measure = lang === 'zh' ? '衡量' : 'measures';
            if (!state.visibleText.includes(correction) || !state.visibleText.includes(measure)) fail(scope, 'missing ratio meanings');
          }
        } else if (step === 4) {
          const expectedCards = state.phase === 0 ? ['default-cap'] : ['default-cap', 'optional-cap'];
          if (state.cards.join(',') !== expectedCards.join(',')) fail(scope, `phase ${state.phase} cards ${state.cards.join(',')}`);
          if (state.phase === 2) {
            const fullLoss = width < 600 ? 't1: w1ℓ1=2.00×max(−3.00,−2.40)=−4.80' : 't1: w1 = 2.00 · ℓ1 = max(−3.00, −2.40) = −2.40';
            if (!state.visibleText.includes(fullLoss)) fail(scope, `missing full default loss ${fullLoss}`);
            const secondInputs = width < 600 ? ['t2: p_prox=p_behave=0.40', 'w2=1.00', 'r2 = 1.00', 'a2 = +1', 'ℓ2 = −1.00'] : ['t2: p_prox = p_behave = 0.40', 'w2 = 1.00', 'r2 = 1.00', 'a2 = +1', 'ℓ2 = −1.00'];
            for (const text of [...secondInputs, '−4.80', '−2.90', '−0.50', 'valid = 2']) {
              if (!state.visibleText.includes(text)) fail(scope, `missing cap input/result ${text}`);
            }
            for (const text of ['k1=0', 'k2=1', '(0−1)÷2 = −0.50', '÷1 = −1.00']) {
              if (!state.visibleText.includes(text)) fail(scope, `missing cap/mask arithmetic ${text}`);
            }
            for (const text of lang === 'zh'
              ? ['真实回答 token = 1', 'padding = 0', '硬筛选', '不把 w1 改成 1.50', '不重新归一化', '反事实']
              : ['real response token = 1', 'padding = 0', 'hard filter', 'not w1=1.50', 'no renormalization', 'counterfactual']) {
              if (!state.visibleText.includes(text)) fail(scope, `missing cap/mask explanation ${text}`);
            }
            for (const text of ['A:', 'A：', 'B:', 'B：']) {
              if (state.visibleText.includes(text)) fail(scope, `stale token label ${text}`);
            }
          }
        } else if (step === 5) {
          const expectedCards = state.phase === 0 ? ['token-level'] : ['token-level', 'sequence-level'];
          if (state.cards.join(',') !== expectedCards.join(',')) fail(scope, `phase ${state.phase} cards ${state.cards.join(',')}`);
          if (state.phase === 2) {
            for (const text of ['r_seq', 'log 1.50', 'a_seq', '−1.70', '−1.80']) {
              if (!state.visibleText.includes(text)) fail(scope, `missing sequence arithmetic ${text}`);
            }
            for (const text of lang === 'zh'
              ? ['新回答', '生成 token，不含 prompt', '几何平均', '平均 advantage']
              : ['new response', 'generated tokens, not prompt', 'geometric mean', 'mean advantage']) {
              if (!state.visibleText.includes(text)) fail(scope, `missing sequence definition ${text}`);
            }
            const plainMean = width < 600 ? (lang === 'zh' ? '先相乘，再开根号' : 'multiply, then √') : (lang === 'zh' ? '先相乘，再开平方' : 'multiply them, then take the square root');
            if (!state.visibleText.includes(plainMean)) fail(scope, `missing plain geometric-mean explanation ${plainMean}`);
            for (const text of ['A_seq', 'A=+', 'A =']) {
              if (state.visibleText.includes(text)) fail(scope, `stale advantage notation ${text}`);
            }
          }
        } else {
          const expectedCards = state.phase === 0 ? ['recompute-prox'] : ['recompute-prox', 'loglinear-prox'];
          if (state.cards.join(',') !== expectedCards.join(',')) fail(scope, `phase ${state.phase} cards ${state.cards.join(',')}`);
          const defaultTitle = width < 600
            ? (lang === 'zh' ? '默认 · ln0.50' : 'DEFAULT · ln0.50')
            : (lang === 'zh' ? '默认 · 重算 v1' : 'DEFAULT · recompute v1');
          for (const text of [...(lang === 'zh'
            ? ['同一个 x', 'v0=0,v1=1,v2=2', 'p=(0.25,0.50,0.75)']
            : ['same x', 'v0=0,v1=1,v2=2', 'p=(0.25,0.50,0.75)']), defaultTitle]) {
            if (!state.visibleText.includes(text)) fail(scope, `missing original-token identity ${text}`);
          }
          if (state.phase === 0 && !state.visibleText.includes('−0.6931')) fail(scope, 'missing exact proximal logp');
          if (state.phase >= 1) {
            for (const text of ['clamp', 'v_prox−v_behave', 'v_theta−v_behave', 'ln 0.25 + 0.50(ln 0.75−ln 0.25)', '−0.8370', '0.4330', width < 600 ? (lang === 'zh' ? 'v1 前向 = 0' : 'v1 forward = 0') : (lang === 'zh' ? '不算 v1 前向' : 'v1 forward=0'), lang === 'zh' ? '可选 · log-linear' : 'OPTIONAL · log-linear']) {
              if (!state.visibleText.includes(text)) fail(scope, `missing approximation input ${text}`);
            }
            for (const text of ['1.0986', 'ln 0.25 + ln 0.75']) {
              if (state.visibleText.includes(text)) fail(scope, `stale or unexplained interpolation ${text}`);
            }
          }
          if (state.phase === 2) {
            for (const text of ['2.0000', '1.5000', '1.7321', '−3.4641', '−4.80', '−4.1569', '+0.6431', lang === 'zh' && width < 600 ? 'v1 前向 = 1' : 'v1 forward = 1']) {
              if (!state.visibleText.includes(text)) fail(scope, `missing exact/approx loss arithmetic ${text}`);
            }
            for (const text of ['new v0→v2 token', 'r=w=0.7788', 'zero error']) {
              if (state.visibleText.includes(text)) fail(scope, `stale zero-error example ${text}`);
            }
            const noTiming = lang === 'zh' ? '未测耗时' : 'no timing measured';
            if (!state.visibleText.includes(noTiming)) fail(scope, `missing timing boundary ${noTiming}`);
          }
        }
        if (entry === 'direct' && ((lang === 'en' && width === 1440) || (lang === 'zh' && width === 390))) {
          writeFileSync(`${OUT}s${step}-${lang}-${width}-p${state.phase}.png`, await page.screenshot());
        }
      }
      if (state.phase === state.finalPhase) break;
      await sleep(80);
    }
    const expectedCount = entry === 'reduced' ? 1 : 3;
    if (seen.size !== expectedCount) fail(scope, `phase coverage ${seen.size}/${expectedCount}`);
    if (!states.at(-1) || states.at(-1).phase !== 2) fail(scope, 'did not reach final phase');
    stageEntries.push({ scope, step, lang, width, entry, previousText, states });
  } catch (error) {
    fail(scope, error.stack || error.message);
  } finally {
    await page.close();
  }
}

async function chainEntry(lang, width, height) {
  const scope = `chain-${lang}-${width}`;
  const page = await browser.tab({ width, height, mobile: width < 600 });
  const states = [];
  try {
    await page.goto(`${BASE}?step=1`);
    await page.evaluate(`localStorage.setItem('lang','${lang}'); localStorage.setItem('deep','0')`);
    await page.goto(`${BASE}?step=1`);
    for (let step = 1; step <= 3; step++) {
      await waitFor(page, `document.querySelector('figure.viz')?.dataset.animationStep === '${step - 1}'`);
      await waitFor(page, `document.querySelector('figure.viz')?.dataset.animationPhase === document.querySelector('figure.viz')?.dataset.animationFinalPhase`);
      await sleep(350);
      const state = await page.evaluate(stateExpression);
      states.push(state);
      checkGeometry(`${scope}-s${step}`, state, width, height);
      if (step === 1) {
        for (const text of width < 600 ? ['p_behave=0.25', 'p_prox=0.50', 'p_theta=0.75'] : ['p_behave = 0.25', 'p_prox = 0.50', 'p_theta = 0.75']) {
          if (!state.visibleText.includes(text)) fail(scope, `Step 1 missing ${text}`);
        }
      } else if (step === 2) {
        for (const text of ['w = 2.00', 'r = 1.50', '3.00']) {
          if (!state.visibleText.includes(text)) fail(scope, `Step 2 does not preserve Step 1 arithmetic: ${text}`);
        }
      } else {
        if (state.ratioMarker !== '1.2') fail(scope, `Step 3 ratio ${state.ratioMarker}`);
        for (const text of ['[1, 0]', '0.50', 'Ch. 19 Step 1']) {
          if (!state.visibleText.includes(text)) fail(scope, `Step 3 lost reward chain ${text}`);
        }
      }
      if ((lang === 'en' && width === 1440) || (lang === 'zh' && width === 390)) {
        writeFileSync(`${OUT}chain-${lang}-${width}-s${step}.png`, await page.screenshot());
      }
      if (step < 3) await page.press('ArrowRight');
    }
    chainEntries.push({ scope, lang, width, states });
  } catch (error) {
    fail(scope, error.stack || error.message);
  } finally {
    await page.close();
  }
}

async function deepEntry(step, lang, width, height) {
  const scope = `deep-s${step}-${lang}-${width}`;
  const page = await browser.tab({ width, height, mobile: width < 600 });
  try {
    await page.goto(`${BASE}?step=${step}`);
    await page.evaluate(`localStorage.setItem('lang','${lang}'); localStorage.setItem('deep','0')`);
    await page.goto(`${BASE}?step=${step}`);
    await waitFor(page, `document.querySelector('figure.viz')?.dataset.animationStep === '${step - 1}'`);
    await sleep(700);
    await page.press('D');
    await waitFor(page, `document.querySelector('#deep-panel')?.open === true`);
    const record = await page.evaluate(`(() => {
      const panel = document.querySelector('#deep-panel');
      const body = document.querySelector('.deep-body');
      return {
        expanded: document.querySelector('button.deep')?.getAttribute('aria-expanded'),
        open: panel.open, focusInside: panel.contains(document.activeElement),
        bodyOverflow: body.scrollWidth - body.clientWidth,
        documentOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        formulaOverflow: [...body.querySelectorAll('.katex-display')].map((el) => el.scrollWidth - el.clientWidth),
        tableOverflow: [...body.querySelectorAll('table')].map((el) => {
          const br = body.getBoundingClientRect(), r = el.getBoundingClientRect();
          return Math.max(br.left - r.left, r.right - br.right, 0);
        }),
        heading: body.querySelector('h2')?.textContent,
        text: body.textContent.replace(/\\s+/g, ' ').trim(),
      };
    })()`);
    if (record.expanded !== 'true' || !record.open || !record.focusInside) fail(scope, 'drawer did not open with focus');
    if (record.bodyOverflow > 1 || record.documentOverflow > 1) fail(scope, `overflow body=${record.bodyOverflow} document=${record.documentOverflow}`);
    if (record.formulaOverflow.some((n) => n > 1) || record.tableOverflow.some((n) => n > 1)) fail(scope, 'formula or table overflow');
    if (!record.heading?.includes(String(step))) fail(scope, `wrong heading ${record.heading}`);
    const expected = step === 2 ? ['3.00', 'pθ/pbehave', lang === 'zh' ? '另一种算法' : 'different algorithm'] : step === 4 ? [
      'max(-3.00,-2.40)', '−4.80', 'w×r', 't1', 't2', 'loss_mask',
      lang === 'zh' ? '真实回答 token' : 'real response token',
      lang === 'zh' ? '反事实' : 'counterfactual',
      lang === 'zh' ? '重新归一化' : 'renormaliz',
    ] : step === 5 ? [
      'rseq', 'aseq', '−1.70', '−1.80',
      lang === 'zh' ? '生成 token' : 'generated tokens',
      lang === 'zh' ? '不含 prompt' : 'prompt',
      lang === 'zh' ? '几何平均' : 'geometric',
      lang === 'zh' ? '算术平均' : 'arithmetic',
    ] : [
      '−0.6931', '−0.8370', '0.4330', '1.7321', '−4.80', '−4.1569', '+0.6431',
      '0.7788', '0.80', '−1.5576', '−1.6000', '−1.2131',
      lang === 'zh' ? '同一个 x' : 'same token x',
      lang === 'zh' ? '未测耗时' : 'no timing',
      lang === 'zh' ? '图外推导' : 'Derived · not drawn',
    ];
    for (const text of expected) if (!record.text.includes(text)) fail(scope, `missing deep content ${text}`);
    await page.press('Escape');
    await waitFor(page, `document.querySelector('#deep-panel')?.open === false`);
    const focusReturned = await page.evaluate(`document.activeElement?.classList.contains('deep')`);
    if (!focusReturned) fail(scope, 'focus did not return');
    deepEntries.push({ scope, step, lang, width, ...record, focusReturned });
  } catch (error) {
    fail(scope, error.message);
  } finally {
    await page.close();
  }
}

for (const [lang, width, height] of [
  ['en', 1440, 900], ['zh', 1440, 900],
  ['en', 360, 780], ['zh', 360, 780],
  ['en', 390, 844], ['zh', 390, 844],
  ['en', 430, 932], ['zh', 430, 932],
]) {
  await Promise.all([
    ...stageSteps.map((step) => stageEntry(step, lang, width, height, 'direct')),
    ...(runChain ? [chainEntry(lang, width, height)] : []),
  ]);
  await Promise.all(stageSteps.map((step) => stageEntry(step, lang, width, height, 'previous')));
  await Promise.all(stageSteps.map((step) => stageEntry(step, lang, width, height, 'reduced')));
}
for (const step of stageSteps) for (const lang of ['en', 'zh']) for (const [width, height] of [[1440, 900], [360, 780], [390, 844], [430, 932]]) {
  await deepEntry(step, lang, width, height);
}
const mdx = readFileSync(new URL('../src/pages/ml-sys/ch/37-off-policy-loss.mdx', import.meta.url), 'utf8');
const step3Prose = [
  mdx.match(/Step 3 follows[\s\S]*?(?=\n\nStep 4 follows)/)?.[0],
  mdx.match(/第 3 步依据[\s\S]*?(?=\n\n第 4 步依据)/)?.[0],
];
for (const [index, prose] of step3Prose.entries()) {
  if (!prose) { fail(`prose-${index}`, 'missing scoped Step 3 source note'); continue; }
  for (const text of ['−A r', '−A clip(r)', 'positive-A', 'negative-A']) {
    if (prose.includes(text)) fail(`prose-${index}`, `stale advantage notation ${text}`);
  }
}
const step4Prose = [
  mdx.match(/Step 4 follows[\s\S]*?(?=\n\nStep 5 follows)/)?.[0],
  mdx.match(/第 4 步依据[\s\S]*?(?=\n\n第 5 步依据)/)?.[0],
];
for (const [index, prose] of step4Prose.entries()) {
  if (!prose) { fail(`prose4-${index}`, 'missing scoped Step 4 source note'); continue; }
  for (const text of index === 0
    ? ['hard filter', 'real response token', 'padding', 'counterfactual', 'renormalization']
    : ['硬筛选', '真实回答 token', 'padding', '反事实', '重新归一化']) {
    if (!prose.includes(text)) fail(`prose4-${index}`, `missing cap/mask source note ${text}`);
  }
}
const step5Prose = [
  mdx.match(/Step 5 follows[\s\S]*?(?=\n\nStep 6 follows)/)?.[0],
  mdx.match(/第 5 步依据[\s\S]*?(?=\n\n第 6 步依据)/)?.[0],
];
for (const [index, prose] of step5Prose.entries()) {
  if (!prose) { fail(`prose5-${index}`, 'missing scoped Step 5 source note'); continue; }
  for (const text of index === 0
    ? ['generated tokens', 'prompt', 'geometric mean', 'arithmetic mean', '−1.70', '−1.80']
    : ['生成 token', 'prompt', '几何平均', '算术平均', '−1.70', '−1.80']) {
    if (!prose.includes(text)) fail(`prose5-${index}`, `missing sequence source note ${text}`);
  }
}
const step6Prose = [
  mdx.match(/Step 6 follows[\s\S]*?(?=\n\n<\/details>)/)?.[0],
  mdx.match(/第 6 步依据[\s\S]*?(?=\n\n<\/details>)/)?.[0],
];
for (const [index, prose] of step6Prose.entries()) {
  if (!prose) { fail(`prose6-${index}`, 'missing scoped Step 6 source note'); continue; }
  for (const text of index === 0
    ? ['same token x', 'clamp', '−0.6931', '−0.8370', '0.4330', '1.7321', '−4.80', '−4.1569', '+0.6431', '0.7788', '0.80', '−1.5576', '−1.6000', '−1.2131', 'No timing']
    : ['同一个 x', 'clamp', '−0.6931', '−0.8370', '0.4330', '1.7321', '−4.80', '−4.1569', '+0.6431', '0.7788', '0.80', '−1.5576', '−1.6000', '−1.2131', '未测耗时']) {
    if (!prose.includes(text)) fail(`prose6-${index}`, `missing approximation source note ${text}`);
  }
}
browser.close();
const report = {
  stageEntryCount: stageEntries.length,
  stageStateCount: stageEntries.reduce((sum, entry) => sum + entry.states.length, 0),
  chainEntryCount: chainEntries.length,
  chainStateCount: chainEntries.reduce((sum, entry) => sum + entry.states.length, 0),
  deepEntryCount: deepEntries.length,
  failures,
  stageEntries,
  chainEntries,
  deepEntries: deepEntries.map(({ text, ...entry }) => entry),
};
writeFileSync(`${OUT}report.json`, JSON.stringify(report, null, 2));
console.log(JSON.stringify({ out: `${OUT}report.json`, stageEntryCount: report.stageEntryCount, stageStateCount: report.stageStateCount, chainEntryCount: report.chainEntryCount, chainStateCount: report.chainStateCount, deepEntryCount: report.deepEntryCount, failures }, null, 2));
if (failures.length) process.exitCode = 1;
