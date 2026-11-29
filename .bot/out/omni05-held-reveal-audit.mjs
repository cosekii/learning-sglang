// Lane k1: Omni-05 mechanism matrix for Omni 01 Steps 1-5.
import { writeFileSync, mkdirSync } from 'node:fs';
import { launch, sleep } from '/Users/shuohuang/code/hmz-work/ls-k1-1129-135117/scripts/lib/browser.mjs';

const base = process.env.BASE || 'http://localhost:4322/learning-sglang/omni/ch/01-config-to-runtime/';
const outDir = process.env.OUT || '/Users/shuohuang/code/hmz-work/ls-k1-1129-135117/.bot/out/omni05-held-reveal-audit';
const FINALS = { 1: 6, 2: 7, 3: 7, 4: 9, 5: 4 };
const EXPECTED = {
  1: { key: 'budgetAssigned', values: [0, 2, 4, 82, 92, 94, 94] },
  2: { key: 'processCards', values: [0, 1, 2, 3, 4, 5, 6, 6] },
  3: { key: 'deviceProcesses', values: [0, 1, 2, 3, 4, 5, 6, 6] },
  4: { key: 'requestEdges', values: [0, 1, 2, 3, 4, 5, 6, 7, 8, 8] },
};
mkdirSync(outDir, { recursive: true });

const STATE = `(() => {
  const root = document.querySelector('[data-animation-step]');
  const svg = document.querySelector('.canvas svg');
  const srect = svg.getBoundingClientRect();
  const texts = [...svg.querySelectorAll('text')].filter((t) => t.textContent.trim());
  const visible = texts.filter((t) => {
    const r = t.getBoundingClientRect();
    const cs = getComputedStyle(t);
    let node = t;
    while (node && node !== svg) {
      if (Number(getComputedStyle(node).opacity) <= 0.05) return false;
      node = node.parentElement;
    }
    return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && Number(cs.opacity) > 0.05;
  });
  let minFont = Infinity;
  const boxes = [];
  for (const t of visible) {
    const r = t.getBoundingClientRect();
    const px = parseFloat(getComputedStyle(t).fontSize) * (srect.width / svg.viewBox.baseVal.width);
    if (px < minFont) minFont = px;
    boxes.push({ x0: r.x, y0: r.y, x1: r.x + r.width, y1: r.y + r.height, text: t.textContent.slice(0, 32) });
  }
  const out = boxes.filter((b) => b.x0 < srect.x - 1 || b.x1 > srect.x + srect.width + 1);
  const overlaps = [];
  for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) {
    const a = boxes[i], b = boxes[j];
    const ix = Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0);
    const iy = Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0);
    if (ix > 2 && iy > 2) overlaps.push(a.text + ' <> ' + b.text);
  }
  const gateValue = svg.querySelector('[data-gate-value]');
  return {
    step: root.getAttribute('data-animation-step'),
    phase: root.getAttribute('data-animation-phase'),
    final: root.getAttribute('data-animation-final-phase'),
    counter: document.querySelector('.counter')?.textContent.replace(/\s+/g, ' ').trim(),
    visibleTexts: visible.length,
    stageText: visible.map((t) => t.textContent).join('|'),
    minFont: Math.round(minFont * 1000) / 1000,
    outOfSvg: out, overlaps,
    pageOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    budgetAssigned: svg.querySelectorAll('[data-budget-cell][data-assigned="true"]').length,
    processCards: svg.querySelectorAll('[data-process-card]').length,
    sharedMembers: svg.querySelectorAll('[data-process-member]').length,
    deviceProcesses: svg.querySelectorAll('[data-device-process]').length,
    requestEdges: svg.querySelectorAll('[data-request-edge]').length,
    wrongStrikes: svg.querySelectorAll('[data-wrong-strike]').length,
    gate: gateValue?.getAttribute('data-gate') || null,
    factoryValues: svg.querySelectorAll('[data-factory-value]').length,
  };
})()`;

const waitPhase = async (page, step, target, timeout = 26000) => {
  const start = Date.now();
  while (Date.now() - start < timeout) {
    const identity = await page.evaluate(`(() => { const root = document.querySelector('[data-animation-step]'); return [root?.getAttribute('data-animation-step'), root?.getAttribute('data-animation-phase')]; })()`);
    if (identity[0] === String(step - 1) && identity[1] === String(target)) return true;
    await sleep(60);
  }
  return false;
};
const setLang = (page, lang) =>
  page.evaluate(`document.documentElement.dataset.lang = '${lang}'; window.dispatchEvent(new CustomEvent('langchange', { detail: '${lang}' }))`);

const onlyStep = Number(process.env.STEP || 0);
const directOnly = process.env.DIRECT_ONLY === '1';
console.log('launch audit browser');
const browser = await launch({ port: 9473 });
console.log('browser ready');
const results = [];
try {
  for (let step = 1; step <= 5; step++) {
    if (onlyStep && step !== onlyStep) continue;
    const finalPhase = FINALS[step];
    for (const combo of [
      { name: 'en-desktop', lang: 'en', vp: {} },
      { name: 'zh-desktop', lang: 'zh', vp: {} },
      { name: 'zh-390', lang: 'zh', vp: { width: 390, height: 844, mobile: true } },
    ]) {
      for (const entry of step === 1 || directOnly ? ['direct'] : ['direct', 'previous']) {
        console.log(`RUN s${step} ${combo.name} ${entry}`);
        const page = await browser.tab(combo.vp);
        const url = entry === 'direct' ? `${base}?step=${step}` : `${base}?step=${step - 1}`;
        await Promise.race([page.goto(url), sleep(15000)]);
        await setLang(page, combo.lang);
        if (entry === 'previous') { await sleep(600); await page.press('ArrowRight'); }
        const phases = [];
        for (let target = 0; target <= finalPhase; target++) {
          const ok = await waitPhase(page, step, target);
          if (target === finalPhase) await sleep(550);
          const state = await page.evaluate(STATE);
          phases.push({ target, ok, ...state });
          if (target === 0 || target === finalPhase) {
            writeFileSync(`${outDir}/s${step}-${combo.name}-${entry}-p${target}.png`, await page.screenshot());
          }
        }
        results.push({ step, combo: combo.name, entry, phases });
        await page.close();
        console.log(`DONE s${step} ${combo.name} ${entry}`);
      }
    }
  }
} finally {
  await browser.close();
}
writeFileSync(`${outDir}/report.json`, JSON.stringify(results, null, 2));

let fail = 0;
let stateCount = 0;
for (const r of results) {
  const early = r.phases[0];
  const final = r.phases[r.phases.length - 1];
  const expected = EXPECTED[r.step];
  let mechanism = true;
  for (const state of r.phases) {
    stateCount++;
    if (!state.ok || state.phase !== String(state.target)) mechanism = false;
    if (expected && state[expected.key] !== expected.values[state.target]) mechanism = false;
    if (r.step === 2 && state.sharedMembers !== [0, 0, 0, 0, 0, 0, 1, 2][state.target]) mechanism = false;
    if (r.step === 5) {
      const gate = [null, null, '1', '2', '3'][state.target];
      if (state.gate !== gate || state.wrongStrikes !== (state.target >= 1 ? 1 : 0) || state.factoryValues !== (state.target === 4 ? 1 : 0)) mechanism = false;
    }
  }
  const counter = `0${r.step} / 05`;
  const pass = final.counter === counter && final.step === String(r.step - 1) && final.final === String(FINALS[r.step])
    && early.step === String(r.step - 1) && early.phase === '0' && final.phase === String(FINALS[r.step])
    && final.visibleTexts > early.visibleTexts && mechanism
    && final.outOfSvg.length === 0 && final.overlaps.length === 0 && final.pageOverflow === 0 && final.minFont >= 10;
  if (!pass) fail++;
  console.log(`${pass ? 'PASS' : 'FAIL'} s${r.step} ${r.combo} ${r.entry} · ${r.phases.length} phases · texts ${early.visibleTexts}->${final.visibleTexts} mechanism=${mechanism} minFont=${final.minFont} out=${final.outOfSvg.length} ovl=${final.overlaps.length} pg=${final.pageOverflow}`);
  if (!pass) console.log('   ', JSON.stringify({ early, final, phases: r.phases.map((p) => ({ target: p.target, ok: p.ok, budget: p.budgetAssigned, cards: p.processCards, members: p.sharedMembers, devices: p.deviceProcesses, edges: p.requestEdges, gate: p.gate, strike: p.wrongStrikes, factory: p.factoryValues })) }));
}
console.log(`${stateCount} phase states · ${results.length} entries · ${fail} failures`);
process.exit(fail ? 1 : 0);
