import { mkdirSync, writeFileSync } from 'node:fs';
import { launch, sleep } from './lib/browser.mjs';

const BASE = process.env.BASE || 'http://localhost:4995/learning-sglang/ml-sys/ch/48-blackwell-tcgen05-mma/';
const OUT = process.env.OUT || new URL('../.bot/out/ml48-audit/', import.meta.url).pathname;
const STEP = Number(process.env.STEP || 1);
const TOTAL = Number(process.env.TOTAL || 2);
const SKIP_DEEP = process.env.SKIP_DEEP === '1';
const NEGATIVE = process.env.NEGATIVE === '1';
const FINAL_PHASE = [4, 5, 4, 5][STEP - 1];
mkdirSync(OUT, { recursive: true });
const browser = await launch({ port: 0 });
const failures = [];
const stageEntries = [];
const deepEntries = [];
const fail = (scope, message) => failures.push(`${scope}: ${message}`);

async function waitFor(page, expression, timeout = 15000) {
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
    .map((r) => ({ text: r.text, left: r.left - sr.left, right: r.right - sr.right, top: r.top - sr.top, bottom: r.bottom - sr.bottom }));
  const overlaps = [];
  for (let i = 0; i < texts.length; i++) for (let j = i + 1; j < texts.length; j++) {
    const a = texts[i], b = texts[j];
    const x = Math.min(a.right, b.right) - Math.max(a.left, b.left);
    const y = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
    if (x > 1 && y > 1) overlaps.push([a.text, b.text, x, y]);
  }
  const footnoteCollisions = [];
  const shapes = [...svg.querySelectorAll('rect, path, line, circle, polygon, polyline, ellipse')].filter(shown).map((el) => el.getBoundingClientRect());
  for (const el of [...svg.querySelectorAll('text.footnote')].filter(shown)) {
    const a = el.getBoundingClientRect();
    for (const b of shapes) {
      const x = Math.min(a.right, b.right) - Math.max(a.left, b.left);
      const y = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
      if (x > 1 && y > 1) footnoteCollisions.push({ text: el.textContent.trim(), x, y });
    }
  }
  const mechanism = [...fig.querySelectorAll('[data-mech]')].map((el) => ({
    kind: el.getAttribute('data-mech'), id: el.getAttribute('data-id') || el.getAttribute('data-mech'),
    state: el.getAttribute('data-state'), value: el.getAttribute('data-values'),
    highlighted: el.classList.contains('current-field'),
    accent: el.querySelector('rect')?.getAttribute('stroke') || el.querySelector('text')?.getAttribute('fill') || '',
    markerX: el.querySelector('[data-marker]')?.getAttribute('cx') || null,
    markerLane: el.querySelector('[data-marker]')?.getAttribute('data-lane') || null,
    text: el.textContent.replace(/\\s+/g, ' ').trim(),
    x: el.getBoundingClientRect().x, y: el.getBoundingClientRect().y,
  }));
  const records = [...fig.querySelectorAll('[data-record]')].filter(shown).map((el) => ({
    id: el.getAttribute('data-record'), text: el.textContent.replace(/\\s+/g, ' ').trim(),
  }));
  const vars = new Set();
  for (const el of svg.querySelectorAll('*')) for (const name of ['fill', 'stroke']) {
    const match = (el.getAttribute(name) || '').match(/var\((--[^,)]+)\)/);
    if (match) vars.add(match[1]);
  }
  const undefinedVars = [...vars].filter((name) => !getComputedStyle(svg).getPropertyValue(name).trim());
  const firstRect = fig.querySelector('rect');
  const firstFill = firstRect ? getComputedStyle(firstRect).fill : null;
  const controls = document.querySelector('.controls')?.getBoundingClientRect();
  const counter = document.querySelector('.counter')?.getBoundingClientRect();
  const captionEl = document.querySelector('.caption');
  return {
    phase: +fig.dataset.animationPhase, finalPhase: +fig.dataset.animationFinalPhase,
    counter: document.querySelector('.counter')?.textContent.replace(/\\s+/g, ' ').trim(),
    aria: svg.getAttribute('aria-label'), captionText: captionEl?.textContent.replace(/\\s+/g, ' ').trim(),
    captionOverflow: captionEl ? captionEl.scrollHeight - captionEl.clientHeight : null,
    visibleText: texts.map((r) => r.text).join(' | '),
    minFont: texts.length ? Math.min(...texts.map((r) => r.size)) : null,
    overflow, overlaps, footnoteCollisions, undefinedVars, firstFill, mechanism, records,
    documentOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    controlsBottom: controls?.bottom, counterBottom: counter?.bottom,
    svgHeight: sr.height, documentHeight: document.documentElement.scrollHeight, viewportHeight: innerHeight,
  };
})()`;
new Function(stateExpression);

async function stageEntry(lang, width, height, reduced = false, entry = 'direct') {
  const scope = `${lang}-${width}-${entry}${reduced ? '-reduced' : ''}`;
  const page = await browser.tab({ width, height, mobile: width < 600, reducedMotion: reduced });
  const states = [];
  const signatures = new Set();
  try {
    const startStep = entry === 'previous' ? STEP - 1 : STEP;
    await page.goto(`${BASE}?step=${startStep}`);
    await page.evaluate(`localStorage.setItem('lang','${lang}'); localStorage.setItem('deep','0')`);
    await page.goto(`${BASE}?step=${startStep}`);
    await waitFor(page, `document.querySelector('figure.viz')?.dataset.animationStep === '${startStep - 1}'`);
    if (entry === 'previous') {
      await sleep(500);
      await page.press('ArrowRight');
      await waitFor(page, `document.querySelector('figure.viz')?.dataset.animationStep === '${STEP - 1}'`);
    }
    const seen = new Set();
    const started = Date.now();
    while (Date.now() - started < 20000) {
      let state = await page.evaluate(stateExpression);
      if (!state) throw new Error('missing figure');
      if (!seen.has(state.phase)) {
        await sleep(400);
        state = await page.evaluate(stateExpression);
        seen.add(state.phase);
        states.push(state);
        signatures.add(state.mechanism.map((m) => `${m.kind}:${m.id}:${m.state}:${m.value}:${m.highlighted}:${m.markerX}:${m.markerLane}:${m.text}:${m.x}:${m.y}`).join('|'));
        const expectedCounter = `${String(STEP).padStart(2, '0')} / ${String(TOTAL).padStart(2, '0')}`;
        if (state.counter !== expectedCounter) fail(scope, `counter ${state.counter}, expected ${expectedCounter}`);
        if (state.aria !== state.captionText) fail(scope, `ARIA/caption mismatch phase ${state.phase}`);
        for (const item of state.overflow) fail(scope, `phase ${state.phase} overflow ${JSON.stringify(item)}`);
        for (const item of state.overlaps) fail(scope, `phase ${state.phase} overlap ${JSON.stringify(item)}`);
        for (const item of state.footnoteCollisions) fail(scope, `phase ${state.phase} footnote collision ${JSON.stringify(item)}`);
        for (const name of state.undefinedVars) fail(scope, `undefined colour ${name}`);
        if (state.firstFill === 'rgb(0, 0, 0)') fail(scope, 'shape fell back to black');
        if (state.documentOverflow > 1 || state.captionOverflow > 1) fail(scope, `page=${state.documentOverflow} caption=${state.captionOverflow}`);
        if (state.minFont < 10) fail(scope, `phase ${state.phase} font ${state.minFont}`);
        if (width < 600 && (state.controlsBottom > height + 1 || state.counterBottom > height + 1)) {
          fail(scope, `controls below viewport controls=${state.controlsBottom} counter=${state.counterBottom} height=${height}`);
        }
        const mech = (kind) => state.mechanism.find((m) => m.kind === kind);
        if (STEP === 1) {
          const expectedCurrent = ['slice-1', 'accumulator', 'slice-2', 'accumulator', 'closing'][state.phase];
          const current = state.mechanism.filter((m) => m.highlighted).map((m) => m.id);
          if (current.length !== 1 || current[0] !== expectedCurrent) fail(scope, `phase ${state.phase} current=${current}, expected ${expectedCurrent}`);
          if (mech('slice-1')?.state !== (state.phase === 0 ? 'current' : 'complete')) fail(scope, `phase ${state.phase} slice-1 state`);
          const slice2 = state.phase < 2 ? 'waiting' : state.phase === 2 ? 'current' : 'complete';
          if (mech('slice-2')?.state !== slice2) fail(scope, `phase ${state.phase} slice-2 state=${mech('slice-2')?.state}`);
          const expectedD = [999, 32, 32, 224, 224][state.phase];
          if (mech('accumulator')?.value !== `D=${expectedD};TMEM;same-cell`) fail(scope, `phase ${state.phase} accumulator=${mech('accumulator')?.value}`);
          const expectedAccState = state.phase === 1 || state.phase === 3 ? 'current' : state.phase === 0 ? 'old' : 'held';
          if (mech('accumulator')?.state !== expectedAccState) fail(scope, `phase ${state.phase} accumulator state=${mech('accumulator')?.state}`);
          if (mech('closing')?.state !== (state.phase === FINAL_PHASE ? 'current' : 'waiting')) fail(scope, `phase ${state.phase} closing state`);
          const accountText = mech('account')?.text || '';
          if (state.phase === 0 && /P₁|P₂|accum=0|accum=1/.test(accountText)) fail(scope, 'phase 0 account reveals later records');
          if (state.phase === 1 && /P₂|accum=1/.test(accountText)) fail(scope, 'phase 1 account reveals slice 2 records');
          if (state.phase === 2 && /accum=1/.test(accountText)) fail(scope, 'phase 2 account reveals accumulation early');
          if (state.phase < FINAL_PHASE && state.visibleText.includes('Arithmetic after slice 1: 32')) fail(scope, `phase ${state.phase} closing revealed early`);
          if (state.phase === FINAL_PHASE) {
            for (const required of ['32', '192', '224', '999', 'accum=0', 'accum=1', '16', 'TMEM', 'k=0…15', 'k=16…31']) {
              if (!state.visibleText.includes(required)) fail(scope, `final missing ${required}`);
            }
            if (!mech('blue-key')) fail(scope, 'current-update swatch missing');
            if (lang === 'en' && !state.visibleText.includes(width === 1440 ? 'Arithmetic after slice 1: 32' : 'After slice 1: 32')) fail(scope, 'English arithmetic account missing');
            if (lang === 'zh' && !state.visibleText.includes('第 1 段后')) fail(scope, 'Chinese arithmetic account missing');
          }
        } else if (STEP === 2) {
          const kinds = ['issue', 'commit', 'mma-complete', 'consumer-gate', 'register-load', 'output'];
          const expectedCurrent = kinds[state.phase];
          const current = state.mechanism.filter((m) => m.highlighted).map((m) => m.id);
          if (current.length !== 1 || current[0] !== expectedCurrent) fail(scope, `phase ${state.phase} current=${current}, expected ${expectedCurrent}`);
          const expectedStates = Object.fromEntries(kinds.map((kind, index) => [kind, state.phase < index ? 'waiting' : state.phase === index ? 'current' : 'complete']));
          for (const [kind, expected] of Object.entries(expectedStates)) {
            if (mech(kind)?.state !== expected) fail(scope, `phase ${state.phase} ${kind}=${mech(kind)?.state}, expected ${expected}`);
          }
          const expectedValues = {
            issue: `wgmmaWarps=4;wgmmaThreadsPerWarp=32;wgmmaThreads=128;wgmmaScope=warpgroup;threads=${NEGATIVE ? 2 : 1};issue=single-thread;execution=hardware-full-tile;tile=whole;async=start now,finish later`,
            commit: 'sameThread=true;mbarrier=1;tracks=async MMA;complete=false',
            'mma-complete': 'D=224;at=TMEM;signal=mbarrier',
            'consumer-gate': 'wait=done;fence=after_thread_sync;next=tcgen05.ld',
            'register-load': 'D=224;from=TMEM;to=registers;wait=tcgen05.wait::ld',
            output: 'D=224;at=registers;consumer=output',
          };
          for (const [kind, value] of Object.entries(expectedValues)) {
            if (mech(kind)?.value !== value) fail(scope, `${kind} values=${mech(kind)?.value}, expected ${value}`);
          }
          if (!state.captionText.includes('WGMMA') || !state.captionText.includes('warpgroup') || !state.captionText.includes('128')) {
            fail(scope, `phase ${state.phase} caption lost the Ch. 47 WGMMA scope`);
          }
          const scopeText = width === 1440 ? 'WGMMA · 4×32=128' : 'WGMMA 4×32=128 → 1';
          const hardwareText = lang === 'zh' ? '硬件计算整个 tile' : width === 1440 ? 'hardware runs the whole tile' : 'hardware: whole tile';
          if (!state.visibleText.includes(scopeText) || !state.visibleText.includes(hardwareText) || !state.visibleText.includes('tcgen05.mma')) {
            fail(scope, `phase ${state.phase} WGMMA-to-tcgen05 issue contrast missing: ${scopeText} / ${hardwareText} / tcgen05.mma`);
          }
          const issueText = mech('issue')?.text || '';
          if (!issueText.includes(lang === 'zh' ? '当选线程' : 'elected')) fail(scope, `phase ${state.phase} ISSUE card lost the elected issuer`);
          if (state.phase < 2 && state.visibleText.includes('D=224')) fail(scope, `phase ${state.phase} result revealed early`);
          if (state.phase < 3 && state.visibleText.includes('after_thread_sync')) fail(scope, `phase ${state.phase} fence revealed early`);
          if (state.phase < 4 && state.visibleText.includes(lang === 'zh' ? '装入中' : 'load running')) fail(scope, `phase ${state.phase} load revealed early`);
          if (state.phase < 5 && state.visibleText.includes(lang === 'zh' ? '输出可以读取' : 'output may read')) fail(scope, `phase ${state.phase} output read revealed early`);
          if (state.phase === FINAL_PHASE) {
            const outputRead = lang === 'zh' ? '输出可以读取' : 'output may read';
            for (const required of ['tcgen05.commit', 'mbarrier', 'D=224', 'after_thread_sync', 'tcgen05.ld', 'tcgen05.wait::ld', 'registers', outputRead]) {
              if (!state.visibleText.includes(required)) fail(scope, `final missing ${required}`);
            }
            if (!`${state.visibleText} ${state.captionText}`.includes(lang === 'zh' ? '个当选线程' : 'elected thread')) fail(scope, 'single issuer missing');
            if (width < 600) {
              const electedGloss = lang === 'zh' ? '当选 = 选出的计算单元' : 'elected = chosen worker';
              const barrierGloss = lang === 'zh' ? 'mbarrier 跟踪 MMA' : 'mbarrier tracks MMA';
              if (!state.visibleText.includes(electedGloss)) fail(scope, `phone elected-thread gloss missing: ${electedGloss}`);
              if (!state.visibleText.includes(barrierGloss)) fail(scope, `phone mbarrier role missing: ${barrierGloss}`);
            }
            if (!mech('blue-key')) fail(scope, 'current-update swatch missing');
          }
        } else if (STEP === 3) {
          const kinds = ['cg1-m128', 'cg1-m64', 'cg2-m256', 'cg2-m128'];
          const expectedCurrent = [...kinds, 'closing'][state.phase];
          const current = state.mechanism.filter((m) => m.highlighted).map((m) => m.id);
          if (current.length !== 1 || current[0] !== expectedCurrent) fail(scope, `phase ${state.phase} current=${current}, expected ${expectedCurrent}`);
          const expectedValues = {
            'cg1-m128': 'group=1;M=128;CTA=current;input=50,11;TLane=50;TCol=11',
            'cg1-m64': `group=1;M=64;CTA=current;input=50,11;TLane=${NEGATIVE ? 99 : 98};TCol=11`,
            'cg2-m256': 'group=2;M=256;CTA=even+odd;input=50,11;TLane=50;TCol=11;oddInput=130,11;oddTLane=2;oddTCol=11',
            'cg2-m128': 'group=2;M=128;CTA=even;input=50,11;TLane=114;TCol=3',
          };
          const expectedLanes = { 'cg1-m128': 50, 'cg1-m64': 98, 'cg2-m256': 50, 'cg2-m128': 114 };
          for (const [index, kind] of kinds.entries()) {
            const expectedState = state.phase < index ? 'waiting' : state.phase === index ? 'current' : 'complete';
            if (mech(kind)?.state !== expectedState) fail(scope, `phase ${state.phase} ${kind}=${mech(kind)?.state}, expected ${expectedState}`);
            if (mech(kind)?.value !== expectedValues[kind]) fail(scope, `${kind} values=${mech(kind)?.value}, expected ${expectedValues[kind]}`);
            if (state.phase < index && mech(kind)?.markerLane) fail(scope, `phase ${state.phase} ${kind} marker revealed early`);
            if (state.phase >= index) {
              const lane = expectedLanes[kind];
              const expectedX = (width === 1440 ? 510 : 210) + (lane / 127) * (width === 1440 ? 150 : 72);
              if (mech(kind)?.markerLane !== String(lane) || Math.abs(Number(mech(kind)?.markerX) - expectedX) > 0.001) {
                fail(scope, `${kind} marker lane=${mech(kind)?.markerLane} x=${mech(kind)?.markerX}, expected ${lane} at ${expectedX}`);
              }
            }
          }
          if (mech('closing')?.state !== (state.phase === FINAL_PHASE ? 'current' : 'waiting')) fail(scope, `phase ${state.phase} closing state`);
          if (state.phase < FINAL_PHASE && state.visibleText.includes('block-scaled')) fail(scope, `phase ${state.phase} next question revealed early`);
          if (state.phase === FINAL_PHASE) {
            for (const required of ['C/D', 'cta_group::1', 'cta_group::2', 'M=128', 'M=64', 'M=256', 'C[50,11]', 'C[130,11]', 'TLane', 'TCol', '98', '114', 'dense A', 'block-scaled']) {
              if (!state.visibleText.includes(required)) fail(scope, `final missing ${required}`);
            }
            if (!state.visibleText.includes(lang === 'zh' ? '偶数' : 'even') || !state.visibleText.includes(lang === 'zh' ? '奇数' : 'odd')) fail(scope, 'pair owners missing');
            if (!state.visibleText.includes(lang === 'zh' ? '当前 CTA' : 'current CTA')) fail(scope, 'current CTA missing');
            if (!state.visibleText.includes(lang === 'zh' ? '余' : 'remainder')) fail(scope, 'plain division remainder missing');
            if (!state.visibleText.includes(width < 600 ? 'col=11−8=3' : '11 − 8 = 3')) fail(scope, 'plain TCol subtraction missing');
            if (/\/\/|m_local|%/.test(state.visibleText)) fail(scope, 'unexplained arithmetic or local notation remains');
            const owner = lang === 'zh' ? '当前 CTA' : 'current CTA';
            if (!mech('cg1-m64')?.text.includes(owner)) fail(scope, 'M=64 owner missing from its card');
            if (width < 600 && !mech('cg2-m256')?.text.includes(lang === 'zh' ? '在 128 分组' : 'split at 128')) fail(scope, 'phone M=256 split rule missing');
            if (!mech('cg2-m128')?.text.includes(width < 600 ? 'row 50' : lang === 'zh' ? 'CTA 内行号 = 50' : 'row in CTA = 50')) fail(scope, 'local-row gloss missing');
            if (!state.visibleText.includes('TLane=row · TCol=column') && width < 600) fail(scope, 'phone TMEM axis gloss missing');
            if (!mech('blue-key')) fail(scope, 'current-update swatch missing');
          }
        } else {
          const kinds = ['scale-need', 'scale-inputs', 'sfa-placement', 'sfb-placement', 'scale-mma', 'scale-closing'];
          const expectedCurrent = kinds[state.phase];
          const current = state.mechanism.filter((m) => m.highlighted).map((m) => m.id);
          if (current.length !== 1 || current[0] !== expectedCurrent) fail(scope, `phase ${state.phase} current=${current}, expected ${expectedCurrent}`);
          for (const [index, kind] of kinds.slice(0, 5).entries()) {
            const expectedState = state.phase < index ? 'waiting' : state.phase === index ? 'current' : 'complete';
            if (mech(kind)?.state !== expectedState) fail(scope, `phase ${state.phase} ${kind}=${mech(kind)?.state}, expected ${expectedState}`);
          }
          if (mech('scale-closing')?.state !== (state.phase === FINAL_PHASE ? 'current' : 'waiting')) fail(scope, `phase ${state.phase} closing state`);
          const expectedValues = {
            'scale-need': 'even:C=50,11;SFA=50,sfk;SFB=11,sfk|odd:C=130,11;SFA=130,sfk;SFB=11,sfk',
            'scale-inputs': 'even:A=0–127;B=local 8 of 16;SFA=0–127,sfk;SFB=0–15,sfk;at=SMEM|odd:A=128–255;B=local 8 of 16;SFA=128–255,sfk;SFB=0–15,sfk;at=SMEM',
            'sfa-placement': 'even:SFA=0–127,sfk;from=SMEM;to=TMEM;partitions=0-31|32-63|64-95|96-127;copies=4|odd:SFA=128–255,sfk;from=SMEM;to=TMEM;partitions=0-31|32-63|64-95|96-127;copies=4',
            'sfb-placement': 'even:SFB=0–15,sfk;from=SMEM;to=TMEM;partitions=0-31|32-63|64-95|96-127;copies=4|odd:SFB=0–15,sfk;from=SMEM;to=TMEM;partitions=0-31|32-63|64-95|96-127;copies=4',
            'scale-mma': `scope=cta_group::2;A,B=SMEM;B=complete 16;SFA,SFB=TMEM;copyComplete=${state.phase >= 4};ordered=${state.phase >= 4};C=50,11|130,11`,
            'scale-closing': 'SFA=split M;SFB=full N both;warpx4=4;A,B=GMEM>TMA>SMEM>MMA;scales=GMEM>TMA>SMEM>tcgen05.cp>TMEM>MMA',
          };
          for (const [kind, value] of Object.entries(expectedValues)) {
            if (mech(kind)?.value !== value) fail(scope, `${kind} values=${mech(kind)?.value}, expected ${value}`);
          }
          const record = (id) => state.records.find((item) => item.id === id)?.text;
          for (const cta of [
            { id: 'even', rows: '0–127', sfaRows: '0–127' },
            { id: 'odd', rows: '128–255', sfaRows: NEGATIVE ? '0–127' : '128–255' },
          ]) {
            if (state.phase >= 1) {
              const expectedAb = width === 1440
                ? `A ${cta.rows} · B: 8 ${lang === 'zh' ? '列，共 16 列' : 'of 16 columns'}`
                : `A${cta.rows}·B8/16`;
              const expectedSfa = width === 1440
                ? `SFA ${cta.sfaRows} · SFB 0–15${state.phase >= 3 ? ' · multicast' : ''}`
                : `SFA${cta.sfaRows}`;
              if (record(`${cta.id}-ab`) !== expectedAb) fail(scope, `visible ${cta.id} A/B=${record(`${cta.id}-ab`)}, expected ${expectedAb}`);
              if (record(`${cta.id}-sfa-input`) !== expectedSfa) fail(scope, `visible ${cta.id} SFA input=${record(`${cta.id}-sfa-input`)}, expected ${expectedSfa}`);
              if (width < 600) {
                const expectedSfbInput = `SFB0–15${state.phase >= 3 ? '·multicast' : ''}`;
                if (record(`${cta.id}-sfb-input`) !== expectedSfbInput) fail(scope, `visible ${cta.id} SFB input=${record(`${cta.id}-sfb-input`)}, expected ${expectedSfbInput}`);
              }
            }
            if (state.phase >= 2) {
              const expectedSfa = width === 1440 ? `SFA ${cta.sfaRows} ×4` : `SFA${cta.sfaRows} ×4`;
              if (record(`${cta.id}-sfa-tmem`) !== expectedSfa) fail(scope, `visible ${cta.id} SFA TMEM=${record(`${cta.id}-sfa-tmem`)}, expected ${expectedSfa}`);
            }
            if (state.phase >= 3) {
              const expectedSfb = width === 1440 ? 'SFB 0–15 ×4' : 'SFB0–15 ×4';
              if (record(`${cta.id}-sfb-tmem`) !== expectedSfb) fail(scope, `visible ${cta.id} SFB TMEM=${record(`${cta.id}-sfb-tmem`)}, expected ${expectedSfb}`);
            }
          }
          if (state.phase < 1 && /B8\/16|B: 8/.test(state.visibleText)) fail(scope, `phase ${state.phase} SMEM inputs revealed early`);
          if (state.phase < 2 && /0–31|64–95/.test(state.visibleText)) fail(scope, `phase ${state.phase} TMEM partitions revealed early`);
          if (state.phase < 3 && /SFB ?0–15 ×4/.test(state.visibleText)) fail(scope, `phase ${state.phase} SFB copies revealed early`);
          if (state.phase < 3 && state.visibleText.includes('multicast')) fail(scope, `phase ${state.phase} multicast revealed early`);
          if (state.phase < 4 && /copy complete|copy done/.test(state.visibleText)) fail(scope, `phase ${state.phase} copy completion revealed early`);
          if (state.phase < FINAL_PHASE && /SFB full ×2|A,B: GMEM → TMA → SMEM → MMA/.test(state.visibleText)) fail(scope, `phase ${state.phase} closing revealed early`);
          if (state.phase === FINAL_PHASE) {
            for (const required of ['SFA', 'SFB', 'sfk', '0–127', '128–255', '0–15', 'tcgen05.cp.32x128b.warpx4', '0–31', '32–63', '64–95', '96–127', 'GMEM', 'TMA', 'SMEM', 'TMEM', 'MMA', 'multicast']) {
              if (!state.visibleText.includes(required)) fail(scope, `final missing ${required}`);
            }
            if (width === 1440) {
              for (const required of ['copy complete + ordered', 'complete B=16', 'SFA split by M', 'SFB full N in both', 'A,B: GMEM → TMA → SMEM → MMA', 'SFA,SFB: GMEM → TMA → SMEM → tcgen05.cp → TMEM → MMA']) {
                if (!state.visibleText.includes(required)) fail(scope, `desktop final missing ${required}`);
              }
            } else {
              const phoneRequired = lang === 'zh'
                ? ['copy done + ordered', 'full B=16', 'SFA 分开', 'SFB 完整 ×2', '两者 ×4']
                : ['copy done + ordered', 'full B=16', 'SFA split', 'SFB full ×2', 'both ×4'];
              for (const required of phoneRequired) {
                if (!state.visibleText.includes(required)) fail(scope, `phone final missing ${required}`);
              }
            }
            if (!state.visibleText.includes(lang === 'zh' ? '第 2 步' : 'Step 2')) fail(scope, 'output wait hand-off missing');
            if (!mech('blue-key')) fail(scope, 'current-update swatch missing');
          }
        }
        if ((width === 1440) || (lang === 'zh' && width === 390)) {
          const label = state.phase === FINAL_PHASE ? 'final' : `p${state.phase}`;
          writeFileSync(`${OUT}s${STEP}-${lang}-${width}-${entry}-${label}.png`, await page.screenshot());
        }
      }
      if (seen.has(FINAL_PHASE)) break;
      await sleep(100);
    }
    if (!seen.has(FINAL_PHASE)) fail(scope, `saw phases ${[...seen]}, missing ${FINAL_PHASE}`);
    if (reduced && states.length !== 1) fail(scope, `reduced motion states=${states.length}`);
    stageEntries.push({ scope, lang, width, height, reduced, entry, states, mechanismChanges: signatures.size });
  } catch (error) {
    fail(scope, error.stack || error.message);
  } finally {
    await page.close();
  }
}

async function deepEntry(lang, width, height) {
  const scope = `deep-${lang}-${width}`;
  const page = await browser.tab({ width, height, mobile: width < 600 });
  try {
    await page.goto(`${BASE}?step=${STEP}`);
    await page.evaluate(`localStorage.setItem('lang','${lang}'); localStorage.setItem('deep','0')`);
    await page.goto(`${BASE}?step=${STEP}`);
    await waitFor(page, `(() => { const f = document.querySelector('figure.viz'); return f && f.dataset.animationPhase === f.dataset.animationFinalPhase; })()`);
    await page.press('D');
    await waitFor(page, `document.querySelector('#deep-panel')?.open === true`);
    const record = await page.evaluate(`(() => {
      const panel = document.querySelector('#deep-panel');
      const body = document.querySelector('.deep-body');
      const br = body.getBoundingClientRect();
      const figures = [...document.querySelectorAll('figure.viz svg text')].filter((el) => getComputedStyle(el).display !== 'none').map((el) => {
        const ctm = el.getScreenCTM();
        return parseFloat(getComputedStyle(el).fontSize) * (ctm ? Math.hypot(ctm.b, ctm.d) : 1);
      });
      const formulaOverflow = [...body.querySelectorAll('.katex-display')].map((el) => el.scrollWidth - el.clientWidth);
      const mathNodes = [...body.querySelectorAll('.katex')];
      const mathOverflow = mathNodes.map((el) => {
        const r = el.getBoundingClientRect();
        return Math.max(br.left - r.left, r.right - br.right, 0);
      });
      const tableOverflow = [...body.querySelectorAll('table')].map((el) => {
        const r = el.getBoundingClientRect();
        return Math.max(br.left - r.left, r.right - br.right, 0);
      });
      const caption = document.querySelector('.caption');
      const visibleBody = body.cloneNode(true);
      visibleBody.querySelectorAll('.katex-mathml').forEach((el) => el.remove());
      return {
        expanded: document.querySelector('button.deep')?.getAttribute('aria-expanded'), open: panel.open,
        focusInside: panel.contains(document.activeElement), bodyOverflow: body.scrollWidth - body.clientWidth,
        documentOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        formulaOverflow, mathOverflow, mathCount: mathNodes.length, tableOverflow,
        rawMath: visibleBody.textContent.includes('$$'), katexErrors: body.querySelectorAll('.katex-error').length,
        minStageFont: Math.min(...figures), captionOverflow: caption.scrollHeight - caption.clientHeight,
        heading: body.querySelector('h2')?.textContent, counter: document.querySelector('.counter')?.textContent.replace(/\\s+/g, ' ').trim(),
        text: visibleBody.textContent.replace(/\\s+/g, ' ').trim(),
      };
    })()`);
    if (record.expanded !== 'true' || !record.open || !record.focusInside) fail(scope, 'drawer identity or focus failed');
    const expectedHeading = lang === 'zh' ? `第 ${STEP} 步` : `Step ${STEP}`;
    const expectedCounter = `${String(STEP).padStart(2, '0')} / ${String(TOTAL).padStart(2, '0')}`;
    if (record.counter !== expectedCounter || !record.heading?.includes(expectedHeading)) fail(scope, `wrong drawer step: ${record.counter} ${record.heading}`);
    if (record.bodyOverflow > 1 || record.documentOverflow > 1 || record.captionOverflow > 1) fail(scope, `drawer overflow body=${record.bodyOverflow} page=${record.documentOverflow} caption=${record.captionOverflow}`);
    if (!record.mathCount || record.formulaOverflow.some((n) => n > 1) || record.mathOverflow.some((n) => n > 1) || record.tableOverflow.some((n) => n > 1)) fail(scope, 'formula or table overflow');
    if (record.rawMath || record.katexErrors) fail(scope, 'raw math or KaTeX error');
    if (record.minStageFont < 10) fail(scope, `drawer-open stage font ${record.minStageFont}`);
    const requiredDeep = STEP === 1
      ? ['32', '192', '224', '999', 'enable-input-d', '3a24144defa6da03d4ab8a1dfcf513b18007d15f']
      : STEP === 2
        ? ['tcgen05.commit', 'mbarrier', 'after_thread_sync', 'tcgen05.wait::ld', 'cta_group', 'WGMMA', 'warpgroup', '128', 'issue', '3a24144defa6da03d4ab8a1dfcf513b18007d15f']
        : STEP === 3
          ? ['cta_group', 'TLane', 'TCol', 'Layout B', '50', '98', '114', '130', '3a24144defa6da03d4ab8a1dfcf513b18007d15f']
          : ['SFA', 'SFB', 'warpx4', lang === 'zh' ? '组播' : 'multicast', '0–31', '96–127', 'SFK', '3a24144defa6da03d4ab8a1dfcf513b18007d15f'];
    for (const required of requiredDeep) {
      if (!record.text.includes(required)) fail(scope, `deep missing ${required}`);
    }
    if (!record.text.includes(lang === 'zh' ? '不在本步深入展开' : 'Not expanded in this deep dive')) fail(scope, 'deep scope boundary missing');
    await page.press('Tab');
    const tabInside = await page.evaluate(`document.querySelector('#deep-panel').contains(document.activeElement)`);
    if (!tabInside) fail(scope, 'Tab escaped drawer');
    if ((lang === 'en' && width === 1440) || (lang === 'zh' && width === 390)) writeFileSync(`${OUT}s${STEP}-${scope}.png`, await page.screenshot());
    await page.press('Escape');
    await waitFor(page, `!document.querySelector('#deep-panel')?.open && document.activeElement?.classList.contains('deep')`);
    const closed = await page.evaluate(`(() => ({ open: document.querySelector('#deep-panel')?.open, focusReturned: document.activeElement?.classList.contains('deep') }))()`);
    if (closed.open || !closed.focusReturned) fail(scope, 'Escape or focus return failed');
    deepEntries.push({ scope, lang, width, height, ...record, tabInside, closed });
  } catch (error) {
    fail(scope, error.stack || error.message);
  } finally {
    await page.close();
  }
}

try {
  const configs = [
    { lang: 'en', width: 1440, height: 900 }, { lang: 'zh', width: 1440, height: 900 },
    { lang: 'zh', width: 360, height: 844 }, { lang: 'zh', width: 390, height: 844 }, { lang: 'zh', width: 430, height: 844 },
    { lang: 'en', width: 360, height: 844 }, { lang: 'en', width: 390, height: 844 }, { lang: 'en', width: 430, height: 844 },
    { lang: 'en', width: 1440, height: 900, reduced: true }, { lang: 'zh', width: 390, height: 844, reduced: true },
    ...(STEP >= 2 ? [
      { lang: 'en', width: 1440, height: 900, entry: 'previous' },
      { lang: 'zh', width: 1440, height: 900, entry: 'previous' },
      { lang: 'zh', width: 390, height: 844, entry: 'previous' },
    ] : []),
  ];
  for (const config of configs) await stageEntry(config.lang, config.width, config.height, !!config.reduced, config.entry || 'direct');
  if (!SKIP_DEEP) for (const lang of ['en', 'zh']) for (const width of [1440, 360, 390, 430]) await deepEntry(lang, width, width === 1440 ? 900 : 844);
} finally {
  await browser.close();
}

const stageStateCount = stageEntries.reduce((sum, entry) => sum + entry.states.length, 0);
const report = {
  step: STEP, totalSteps: TOTAL,
  stageEntryCount: stageEntries.length, stageStateCount,
  reducedStates: stageEntries.filter((entry) => entry.reduced).reduce((sum, entry) => sum + entry.states.length, 0),
  deepEntryCount: deepEntries.length,
  census: { M: stageEntries.every((entry) => entry.reduced || entry.mechanismChanges === FINAL_PHASE + 1) ? 1 : 0, S: 0, F: 0, X: stageEntries.some((entry) => !entry.reduced && entry.mechanismChanges !== FINAL_PHASE + 1) ? 1 : 0 },
  minDesktopFont: Math.min(...stageEntries.filter((entry) => entry.width === 1440).flatMap((entry) => entry.states.map((state) => state.minFont))),
  minPhoneFont: Math.min(...stageEntries.filter((entry) => entry.width < 600).flatMap((entry) => entry.states.map((state) => state.minFont))),
  maxPhoneControlsBottom: Math.max(...stageEntries.filter((entry) => entry.width < 600).flatMap((entry) => entry.states.map((state) => state.controlsBottom))),
  stageEntries, deepEntries, failures,
};
writeFileSync(`${OUT}report-s${STEP}.json`, JSON.stringify(report, null, 2));
console.log(JSON.stringify({ stageEntries: stageEntries.length, stageStateCount, reducedStates: report.reducedStates, deepEntries: deepEntries.length, census: report.census, minDesktopFont: report.minDesktopFont, minPhoneFont: report.minPhoneFont, maxPhoneControlsBottom: report.maxPhoneControlsBottom, failures }, null, 2));
if (failures.length) process.exitCode = 1;
