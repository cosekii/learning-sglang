import { writeFileSync } from 'node:fs';
import { launch, sleep } from '../../scripts/lib/browser.mjs';

const base = (process.env.BASE || 'http://localhost:4974/learning-sglang').replace(/\/$/, '');
const slug = `${base}/omni/ch/10-vocoder-optimization/`;
const failures = [];
let negativeControlDetected = false;
const stageEntries = [];
const deepEntries = [];
const check = (label, got, want) => {
  const ok = typeof want === 'boolean' ? got === want : JSON.stringify(got) === JSON.stringify(want);
  if (!ok) failures.push(`${label}: got ${JSON.stringify(got)}, want ${JSON.stringify(want)}`);
};
const browser = await launch({ port: 0 });

async function waitStep(page, step) {
  for (let i = 0; i < 100; i++) {
    const got = await page.evaluate(`document.querySelector('figure.viz')?.dataset.animationStep`);
    if (Number(got) === step) return;
    await sleep(60);
  }
  throw new Error(`step ${step + 1} did not hydrate`);
}
async function waitPhase(page, phase) {
  for (let i = 0; i < 160; i++) {
    const got = await page.evaluate(`document.querySelector('figure.viz')?.dataset.animationPhase`);
    if (Number(got) === phase) return;
    await sleep(50);
  }
  throw new Error(`phase ${phase} did not arrive`);
}
async function waitFinal(page) {
  for (let i = 0; i < 220; i++) {
    const done = await page.evaluate(`(() => { const f = document.querySelector('figure.viz'); return f && f.dataset.animationPhase === f.dataset.animationFinalPhase; })()`);
    if (done) return;
    await sleep(60);
  }
  throw new Error('final phase did not arrive');
}
async function openStep(page, step, lang, viaPrevious) {
  const go = async (n) => {
    const url = `${slug}?step=${n}`;
    await page.goto(url);
    await page.evaluate(`localStorage.setItem('lang', '${lang}'); localStorage.setItem('deep', '0')`);
    await page.goto(url);
  };
  if (viaPrevious) {
    await go(step);
    await waitStep(page, step - 1);
    await waitFinal(page);
    await page.press('ArrowRight');
  } else {
    await go(step + 1);
  }
  await waitStep(page, step);
}
async function readStage(page) {
  return page.evaluate(`(() => {
    const figure = document.querySelector('figure.viz');
    const svg = figure.querySelector('svg');
    const vb = svg.viewBox.baseVal;
    const ctm = svg.getScreenCTM();
    const scale = Math.min(Math.abs(ctm.a), Math.abs(ctm.d));
    const left = ctm.e + vb.x * ctm.a, right = ctm.e + (vb.x + vb.width) * ctm.a;
    const norm = (s) => s.replace(/\\s+/g, ' ').trim();
    const shown = (el) => {
      for (let e = el, o = 1; e && e !== svg; e = e.parentElement) {
        const cs = getComputedStyle(e);
        if (cs.display === 'none' || cs.visibility === 'hidden') return false;
        o *= Number(cs.opacity); if (o < 0.05) return false;
      }
      return true;
    };
    const texts = [...svg.querySelectorAll('text')].filter((el) => norm(el.textContent) && shown(el));
    const clipped = [], overlaps = [];
    for (const el of texts) {
      const r = el.getBoundingClientRect();
      if (r.width && (r.right > right + 0.5 || r.left < left - 0.5)) clipped.push(norm(el.textContent));
    }
    for (let i = 0; i < texts.length; i++) for (let j = i + 1; j < texts.length; j++) {
      const a = texts[i].getBoundingClientRect(), b = texts[j].getBoundingClientRect();
      const w = Math.min(a.right, b.right) - Math.max(a.left, b.left);
      const h = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
      if (w > 1 && h > 1) overlaps.push([norm(texts[i].textContent), norm(texts[j].textContent)]);
    }
    const cap = document.querySelector('.caption');
    const capSpan = cap?.querySelector('span');
    const lineHeight = cap ? parseFloat(getComputedStyle(cap).lineHeight) : 0;
    const controls = document.querySelector('.controls')?.getBoundingClientRect();
    const retire = Object.fromEntries([...figure.querySelectorAll('[data-retire-item]')].map((el) => [el.dataset.retireItem, el.dataset.retireState]));
    const retireFills = Object.fromEntries([...figure.querySelectorAll('[data-retire-item]')].map((el) => [el.dataset.retireItem, el.querySelector('rect')?.getAttribute('fill')]));
    return {
      step: Number(figure.dataset.animationStep), phase: Number(figure.dataset.animationPhase),
      counter: norm(document.querySelector('.counter')?.textContent || ''),
      text: norm(texts.map((el) => el.textContent).join(' ')), retire, retireFills,
      aria: svg.getAttribute('aria-label'), caption: norm(cap?.textContent || ''),
      capLines: capSpan && lineHeight ? Math.round(capSpan.getBoundingClientRect().height / lineHeight) : 0,
      clipped, overlaps,
      minFont: Math.min(...texts.map((el) => parseFloat(getComputedStyle(el).fontSize) * scale)),
      svgHeight: svg.getBoundingClientRect().height,
      captionY: cap?.getBoundingClientRect().y ?? null,
      controlsBottom: controls?.bottom ?? null,
      documentHeight: document.documentElement.scrollHeight,
    };
  })()`);
}
function stageChecks(entry, state) {
  const { step, phase, config } = entry;
  const tag = `${entry.tag} p${phase}`;
  check(`${tag} step`, state.step, step);
  check(`${tag} phase`, state.phase, phase);
  check(`${tag} counter`, state.counter, `0${step + 1} / 09`);
  const expectedCaption = step === 2
    ? (config.lang === 'zh' ? 'codec-state slot 保存解码工作。后续窗口只读 10 帧新内容，不再读 35 帧。' : 'A codec-state slot saves decoder work. Later windows read 10 new frames instead of 35.')
    : (config.lang === 'zh' ? '中止后，codec slot 先归还。chunks 等 GPU 读完，复制缓冲等复制完。' : 'After abort, the codec slot returns first. Chunks await GPU reads; the copy buffer awaits its copy.');
  check(`${tag} aria`, state.aria, expectedCaption);
  check(`${tag} clipped`, state.clipped, []);
  check(`${tag} overlaps`, state.overlaps, []);
  check(`${tag} caption lines`, state.capLines <= 3 || config.width < 600, true);
  check(`${tag} min font`, state.minFont >= 10, true);
  if (config.width < 600 && phase === (step === 2 ? 6 : 7)) {
    check(`${tag} controls in first viewport`, state.controlsBottom <= 844, true);
  }
  if (step === 2) {
    check(`${tag} no abort cards`, Object.keys(state.retire), []);
    check(`${tag} no abort text`, /ABORT|pinned_retired|D2H copy/.test(state.text), false);
    if (phase === 0) check(`${tag} empty slot`, /empty slot|空 slot/.test(state.text), true);
    if (phase === 1) check(`${tag} first write`, /first window writes|首窗口写入/.test(state.text), true);
    if (phase === 2) check(`${tag} saved`, /saved in the slot|已存入 slot/.test(state.text), true);
    if (phase === 3) check(`${tag} later reads`, /later window reads|后续窗口读取/.test(state.text), true);
    if (phase === 4) check(`${tag} ten out`, /10 out|10 帧出/.test(state.text), true);
    if (phase === 5) check(`${tag} stateless baseline`, /35|WITHOUT A SLOT|不用 SLOT/.test(state.text), true);
    if (phase === 6) {
      check(`${tag} final 35`, /35/.test(state.text), true);
      check(`${tag} final 10`, /10/.test(state.text), true);
      check(`${tag} both emit`, /10 emitted in both|两种都输出 10|Both emit 10/.test(state.text), true);
    }
  } else {
    const expected = [
      { slots: 'active', codec: 'held', event: 'not-recorded', chunks: 'not-retired' },
      { slots: 'retired', codec: 'held', event: 'not-recorded', chunks: 'not-retired' },
      { slots: 'retired', codec: 'released', event: 'not-recorded', chunks: 'not-retired' },
      { slots: 'retired', codec: 'released', event: 'waiting', chunks: 'not-retired' },
      { slots: 'retired', codec: 'released', event: 'waiting', chunks: 'held' },
      { slots: 'retired', codec: 'released', event: 'done', chunks: 'held' },
      { slots: 'retired', codec: 'released', event: 'done', chunks: 'released' },
      { slots: 'free', codec: 'released', event: 'done', chunks: 'released' },
    ][phase];
    check(`${tag} retirement`, state.retire, expected);
    check(`${tag} red counterexample`, /immediate reuse|立即复用/.test(state.text), true);
    if (phase === 0) {
      check(`${tag} active D2H is orange`, state.retireFills.slots, 'var(--gen-soft)');
      check(`${tag} owned chunks are orange`, state.retireFills.chunks, 'var(--gen-soft)');
    }
    if (phase === 7) {
      check(`${tag} independent events`, /independent|各自独立|独立完成/.test(state.text), true);
      check(`${tag} D2H query completion`, /query = true/.test(state.text), true);
      check(`${tag} pinned free`, /pinned_free/.test(state.text), true);
      check(`${tag} all four legend`, /all four cards finished|四张卡都完成/.test(state.text), true);
      check(`${tag} no frame comparison`, /35 input frames|35 帧输入/.test(state.text), false);
    }
  }
}

const configs = [
  { name: 'en-desktop', width: 1440, height: 900, lang: 'en' },
  { name: 'zh-desktop', width: 1440, height: 900, lang: 'zh' },
  { name: 'zh-390', width: 390, height: 844, lang: 'zh' },
];
try {
  for (const step of [2, 3]) {
    for (const config of configs) {
      const page = await browser.tab({ width: config.width, height: config.height, mobile: config.width < 600 });
      for (const viaPrevious of [false, true]) {
        const entry = { step, config, tag: `${config.name}-${viaPrevious ? 'previous' : 'direct'}-s${step + 1}` };
        await openStep(page, step, config.lang, viaPrevious);
        for (let phase = 0; phase < (step === 2 ? 7 : 8); phase++) {
          await waitPhase(page, phase);
          await sleep(320);
          const state = await readStage(page);
          stageChecks({ ...entry, phase }, state);
          stageEntries.push({ ...entry, state });
        }
        if (step === 3 && config.name === 'en-desktop' && !viaPrevious) {
          const before = failures.length;
          await page.evaluate(`document.querySelector('[data-retire-item="chunks"]').dataset.retireState = 'held'`);
          const mutated = await readStage(page);
          stageChecks({ ...entry, phase: 7 }, mutated);
          if (failures.length > before) negativeControlDetected = true;
          failures.splice(before);
        }
      }
      await page.close();
    }
    for (const config of configs) {
      const page = await browser.tab({ width: config.width, height: config.height, mobile: config.width < 600, reducedMotion: true });
      const entry = { step, config, tag: `${config.name}-reduced-s${step + 1}` };
      await openStep(page, step, config.lang, false);
      await waitFinal(page);
      await sleep(320);
      const phase = step === 2 ? 6 : 7;
      const state = await readStage(page);
      stageChecks({ ...entry, phase }, state);
      stageEntries.push({ ...entry, state });
      await page.close();
    }
  }

  for (const step of [2, 3]) for (const lang of ['en', 'zh']) for (const width of [1440, 360, 390, 430]) {
    const page = await browser.tab({ width, height: width === 1440 ? 900 : 844, mobile: width < 600, reducedMotion: true });
    await openStep(page, step, lang, false);
    await waitFinal(page);
    await page.evaluate(`document.querySelector('button.deep').click()`);
    await sleep(150);
    const got = await page.evaluate(`(() => {
      const panel = document.querySelector('#deep-panel'), body = document.querySelector('.deep-body');
      const br = body.getBoundingClientRect();
      const overflows = [...body.querySelectorAll('.katex-display, table, pre')].filter((el) => {
        const r = el.getBoundingClientRect(); return r.left < br.left - 1 || r.right > br.right + 1;
      }).map((el) => el.tagName);
      const svg = document.querySelector('figure.viz svg');
      const ctm = svg.getScreenCTM(); const scale = Math.min(Math.abs(ctm.a), Math.abs(ctm.d));
      const minFont = Math.min(...[...svg.querySelectorAll('text')].filter((el) => {
        for (let e = el, o = 1; e && e !== svg; e = e.parentElement) { const cs = getComputedStyle(e); if (cs.display === 'none' || cs.visibility === 'hidden') return false; o *= Number(cs.opacity); if (o < 0.05) return false; } return true;
      }).map((el) => parseFloat(getComputedStyle(el).fontSize) * scale));
      return {
        open: panel.open, expanded: document.querySelector('button.deep').getAttribute('aria-expanded'),
        focusInside: panel.contains(document.activeElement), bodyOverflow: body.scrollWidth - body.clientWidth,
        documentOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        overflows, minFont,
        text: body.textContent.replace(/\\s+/g, ' ').trim(),
      };
    })()`);
    const tag = `${lang}-${width}-s${step + 1}`;
    check(`${tag} drawer open`, got.open, true);
    check(`${tag} aria expanded`, got.expanded, 'true');
    check(`${tag} focus enters`, got.focusInside, true);
    check(`${tag} body overflow`, got.bodyOverflow <= 1, true);
    check(`${tag} document overflow`, got.documentOverflow <= 1, true);
    check(`${tag} formula and table overflow`, got.overflows, []);
    check(`${tag} stage font with drawer`, got.minFont >= 10, true);
    check(`${tag} correct section`, step === 2 ? /Keep decoder work|保留解码工作/.test(got.text) : /Abort returns each resource|中止后，每种资源/.test(got.text), true);
    await page.press('Escape');
    let focusReturned = false;
    for (let i = 0; i < 20 && !focusReturned; i++) {
      await sleep(50);
      focusReturned = await page.evaluate(`document.activeElement === document.querySelector('button.deep')`);
    }
    check(`${tag} focus returns`, focusReturned, true);
    deepEntries.push({ tag, ...got });
    await page.close();
  }
} finally {
  await browser.close();
}
const report = { stageEntries, deepEntries, negativeControlDetected, failures };
writeFileSync('.bot/out/omni86-split-audit.json', JSON.stringify(report, null, 2));
if (failures.length || !negativeControlDetected) {
  console.error(`FAIL ${failures.length} · negativeControlDetected=${negativeControlDetected}\n${failures.slice(0, 40).join('\n')}`);
  process.exit(1);
}
console.log(JSON.stringify({ stageEntries: stageEntries.length, stageStates: stageEntries.length, deepEntries: deepEntries.length, negativeControlDetected, failures: 0 }));
