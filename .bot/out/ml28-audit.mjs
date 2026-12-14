import { mkdirSync, writeFileSync } from 'node:fs';
import { launch, sleep } from '../../scripts/lib/browser.mjs';

const base = process.env.BASE || 'http://localhost:4736/learning-sglang';
const chapter = `${base}/ml-sys/ch/28-dp-attention-load-balancing/`;
const out = process.env.OUT || '.bot/out/ml28-audit';
const finalPhases = [9, 5, 3, 3, 6, 3];
const onlySteps = new Set((process.env.STEPS ?? '1,2,3,4,5,6').split(',').map(Number));
const negative = process.env.NEGATIVE === '1';
const mechanismSteps = new Set([2, 4, 5]);
const loopSteps = new Set([1, 2, 4, 5]);
const heldRevealSteps = new Set([1, 3, 6]);
const PHASE_MS = 1100, REST_MS = 2800;
mkdirSync(out, { recursive: true });
const browser = await launch({ port: 0 });
const failures = [];
const states = [];
const stageEntries = new Set();
let mechanismTransitions = 0, mechanismChecks = 0, heldRevealTransitions = 0, heldRevealChecks = 0;
const check = (condition, message) => { if (!condition) failures.push(message); };

const probe = `(() => {
  const fig = document.querySelector('figure.viz');
  const svg = fig.querySelector('svg');
  const visible = (el) => {
    if (!el || !el.getBoundingClientRect().width) return false;
    let opacity = 1;
    for (let node = el; node && node !== svg; node = node.parentElement) {
      const style = getComputedStyle(node);
      if (style.display === 'none' || style.visibility === 'hidden') return false;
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
  const footnoteShapeOverlap = texts.filter((el) => el.classList.contains('footnote')).reduce((count, el) => {
    const a = el.getBoundingClientRect();
    return count + [...svg.querySelectorAll('rect')].filter(visible).filter((shape) => {
      const b = shape.getBoundingClientRect();
      return a.left < b.right - 1 && a.right > b.left + 1 && a.top < b.bottom - 1 && a.bottom > b.top + 1;
    }).length;
  }, 0);
  const width = (selector) => Number(document.querySelector(selector)?.getAttribute('width'));
  const caption = document.querySelector('.caption');
  return {
    step: Number(fig.dataset.animationStep) + 1,
    phase: Number(fig.dataset.animationPhase),
    finalPhase: Number(fig.dataset.animationFinalPhase),
    counter: document.querySelector('.counter')?.textContent?.replaceAll(' ', ''),
    aria: svg.getAttribute('aria-label'),
    caption: caption?.textContent?.trim().split(String.fromCharCode(10)).map((line) => line.trim()).filter(Boolean).join(' '),
    captionClipped: caption ? caption.scrollHeight > caption.clientHeight + 1 : true,
    captionTop: caption?.getBoundingClientRect().top ?? -1,
    controlsBottom: document.querySelector('.controls')?.getBoundingClientRect().bottom ?? -1,
    documentHeight: document.documentElement.scrollHeight,
    svgHeight: svgRect.height,
    language: document.documentElement.dataset.lang,
    loops: Boolean(svg.querySelector('text.loops')),
    rrCounter: document.querySelector('[data-rr-counter]')?.textContent,
    messageCounter: document.querySelector('[data-message-counter]')?.textContent,
    failureStatus: document.querySelector('[data-failure-status]')?.textContent,
    controllerCatch: document.querySelector('[data-controller-catch]')?.textContent,
    controllerKill: document.querySelector('[data-controller-kill]')?.textContent,
    unevenTrack: width('[data-compare-track="uneven"]'),
    evenTrack: width('[data-compare-track="even"]'),
    evenValid: width('[data-compare-valid="even"]'),
    closeEvenTrack: width('[data-close-even-track]'),
    closeEvenValid: width('[data-close-even-valid]'),
    minFont, overlap, outside, footnoteShapeOverlap,
    pageOverflow: document.documentElement.scrollWidth - innerWidth,
    texts: texts.map((el) => el.textContent).join('|'),
  };
})()`;

async function waitFor(page, expression, timeout = 18000) {
  const start = Date.now();
  while (Date.now() - start < timeout) {
    if (await page.evaluate(expression)) return;
    await sleep(80);
  }
  throw new Error(`Timed out: ${expression}`);
}

function checkStage(state, step, wanted, combo, name) {
  check(state.step === step && state.counter === `${String(step).padStart(2, '0')}/06`, `${name} p${wanted}: wrong identity ${state.step} ${state.counter}`);
  check(state.phase === wanted && state.finalPhase === finalPhases[step - 1], `${name}: wrong phase ${state.phase}/${state.finalPhase}`);
  check(state.language === combo.lang && state.aria === state.caption, `${name} p${wanted}: language or ARIA mismatch`);
  check(!state.captionClipped && state.pageOverflow <= 1, `${name} p${wanted}: caption or page overflow`);
  check(state.minFont >= 10, `${name} p${wanted}: font ${state.minFont}`);
  check(state.overlap === 0 && state.outside === 0, `${name} p${wanted}: overlap=${state.overlap} outside=${state.outside}`);
  check(state.loops === (loopSteps.has(step) && !name.includes('reduced')), `${name} p${wanted}: incorrect loops badge`);
  if (combo.tab.mobile) check(state.controlsBottom > 0 && state.controlsBottom <= 844, `${name} p${wanted}: controls bottom ${state.controlsBottom}`);
  if (step === 2) check(state.rrCounter === `c = ${wanted >= 5 ? 0 : Math.min(wanted, 3)}`, `${name} p${wanted}: counter ${state.rrCounter}`);
  if (step === 4) {
    check(state.messageCounter === `counter = ${wanted >= 1 ? 0 : 3}`, `${name} p${wanted}: counter ${state.messageCounter}`);
    if (wanted === 3 && negative) check(state.texts.includes('NOT_A_BRANCH'), `${name}: negative control did not fire`);
    if (wanted === 3 && !negative) {
      check(state.texts.includes('TokenizedGenerateReqInput') && state.texts.includes('TokenizedEmbeddingReqInput'), `${name}: missing tokenized classes`);
      check(state.texts.includes(combo.tab.mobile ? 'TokenizedGenerateReqInput = D' : 'D · TokenizedGenerateReqInput'), `${name}: missing D's generate-class identity`);
      check(state.texts.includes('dispatching'), `${name}: missing dispatching branch`);
      check(state.texts.includes(combo.lang === 'zh' ? '遍历 worker' : 'for each worker'), `${name}: missing worker loop`);
      check(state.texts.includes('no round_robin_scheduler'), `${name}: missing counter cause`);
      check(/CTRL(?::|：)\s*(?:counter stays 0|c=0|counter 保持 0)/.test(state.texts), `${name}: missing CTRL-scoped counter result`);
    }
  }
  if (step === 5) {
    check(state.footnoteShapeOverlap === 0, `${name} p${wanted}: footnote crosses ${state.footnoteShapeOverlap} cards`);
    check(state.texts.includes('SHORTEST_QUEUE') && state.texts.includes('shortest_queue_scheduler'), `${name} p${wanted}: missing selected failure function`);
    if (wanted >= 1) check(state.texts.includes('TokenizedGenerateReqInput'), `${name} p${wanted}: missing first tokenized request`);
    if (wanted >= 2) {
      check(state.texts.includes('raise NotImplementedError()') || state.texts.includes('NotImplementedError ·'), `${name} p${wanted}: missing pinned raise`);
      check(state.failureStatus?.includes('raise NotImplementedError()') || state.failureStatus?.includes('NotImplementedError ·'), `${name} p${wanted}: request card must keep the pinned raise`);
      check(!state.failureStatus?.includes('kill_parent_process'), `${name} p${wanted}: request card must not own cleanup`);
    }
    if (wanted >= 3) {
      check(state.texts.includes('r0=0') && state.texts.includes('r1=0') && state.texts.includes('r2=0') && state.texts.includes('r3=0'), `${name} p${wanted}: missing zero deliveries`);
      check(combo.lang === 'zh' ? (state.texts.includes('没有队长选择') || state.texts.includes('没有队长比较')) : state.texts.includes('no queue'), `${name} p${wanted}: missing no-queue-choice result`);
    }
    if (wanted < 4) {
      check(!state.texts.includes('run_data_parallel_controller_process') && !state.texts.includes('kill_parent_process'), `${name} p${wanted}: outer runner appeared before zero deliveries`);
    } else {
      check(state.texts.includes('run_data_parallel_controller_process'), `${name} p${wanted}: missing outer runner identity`);
      check(state.texts.includes('launch_engine') && state.texts.includes('DP controller'), `${name} p${wanted}: missing launcher/controller identities`);
      check(state.texts.includes(combo.lang === 'zh' ? '实际 parent' : 'actual parent'), `${name} p${wanted}: missing actual controller parent`);
      check(state.texts.includes(combo.lang === 'zh' ? 'worker 的 parent' : "workers' parent"), `${name} p${wanted}: missing worker parent relation`);
      check(state.texts.includes('except Exception'), `${name} p${wanted}: missing outer catch`);
      check(state.texts.includes('run_scheduler_process'), `${name} p${wanted}: missing scheduler worker identity`);
    }
    if (wanted === 5) check(state.texts.includes('logger.error(msg)') && !state.texts.includes('kill_parent_process'), `${name}: logger call missing or kill arrived early`);
    if (wanted === 6) {
      check(state.controllerCatch?.includes('except Exception') && state.texts.includes('logger.error(msg)') && state.controllerKill === 'kill_parent_process()', `${name}: outer runner must own catch → log → kill`);
      if (negative) check(state.texts.includes('NOT_A_PARENT'), `${name}: negative control did not fire`);
    }
  }
  if (step === 3) {
    check(Math.abs(state.evenTrack - state.evenValid) < 0.01, `${name} p${wanted}: even track ${state.evenTrack}, valid ${state.evenValid}`);
    check(Math.abs(state.evenTrack - state.unevenTrack / (negative ? 1 : 3)) < 0.01, `${name} p${wanted}: scale ${state.evenTrack}/${state.unevenTrack}`);
    if (wanted === 3) {
      check(state.texts.includes('NOT A REBALANCING OF A/B/C') || state.texts.includes('不是把 A/B/C 重新均衡'), `${name}: missing non-rebalancing label`);
      check(state.texts.includes('[6,1,1,0]') && state.texts.includes('[2,2,2,2]'), `${name}: missing direct row-count comparison`);
      check(state.texts.includes('E→0') && state.texts.includes('F→1') && state.texts.includes('G→2') && state.texts.includes('H→3'), `${name}: missing E/F/G/H assignments`);
      const scopeText = combo.tab.mobile
        ? (combo.lang === 'zh' ? '不迁移，不断言速度' : 'no migration or speed claim')
        : (combo.lang === 'zh' ? '不迁移请求，也不测吞吐' : 'no request migration or throughput measurement');
      check(state.texts.includes(scopeText), `${name}: missing scope footnote`);
    }
  }
  if (step === 6) {
    check(Math.abs(state.closeEvenTrack - state.closeEvenValid) < 0.01, `${name} p${wanted}: close track ${state.closeEvenTrack}, valid ${state.closeEvenValid}`);
    check(state.texts.includes('buffer rows/GPU = 4×max(local rows)'), `${name} p${wanted}: missing buffer-row rule`);
    if (wanted >= 1) {
      check(state.texts.includes('E/F/G/H') && state.texts.includes('4×6=24') && state.texts.includes('4×2=8'), `${name} p${wanted}: missing input-shape substitutions`);
      check(state.texts.includes(combo.lang === 'zh' ? '独立输入形状对照' : 'independent input shape'), `${name} p${wanted}: missing independent-input label`);
      check(state.texts.includes(combo.lang === 'zh' ? '不是调度结果' : 'not a scheduler result'), `${name} p${wanted}: missing scheduler-result boundary`);
      check((state.texts.includes('raw') || state.texts.includes('原始')) && state.texts.includes('MLP') && state.texts.includes('local slice'), `${name} p${wanted}: missing consumer chain`);
    }
    if (wanted >= 2) {
      check(state.texts.includes('ROUND_ROBIN') && state.texts.includes(combo.lang === 'zh' ? (combo.tab.mobile ? '只有 ROUND_ROBIN 能送达' : '唯一能送达的选项') : combo.tab.mobile ? 'Only ROUND_ROBIN delivers' : 'only option that delivers'), `${name} p${wanted}: missing sole-delivery conclusion`);
      check(state.texts.includes('A → rank 0') && state.texts.includes(combo.lang === 'zh' ? '不检查负载' : 'no load inspection'), `${name} p${wanted}: missing delivery or no-load rule`);
    }
    if (wanted === 3) {
      check(state.texts.includes('SHORTEST_QUEUE') && state.texts.includes('NotImplementedError'), `${name}: missing pinned raise`);
      check(state.texts.includes(combo.lang === 'zh' ? '0 次送达' : '0 delivered'), `${name}: missing zero-delivery result`);
      if (combo.lang === 'en') check(state.caption.includes('Only ROUND_ROBIN delivers, ignoring load') && state.caption.includes('compares shapes, not scheduling'), `${name}: wrong closing caption`);
      if (negative) check(state.texts.includes('NOT_A_CLOSURE'), `${name}: negative control did not fire`);
    }
  }
}

try {
  for (let step = 1; step <= 6; step++) {
    if (!onlySteps.has(step)) continue;
    for (const combo of [
      { name: 'en-desktop', lang: 'en', tab: {} },
      { name: 'zh-desktop', lang: 'zh', tab: {} },
      { name: 'en-390', lang: 'en', tab: { width: 390, height: 844, mobile: true } },
      { name: 'zh-360', lang: 'zh', tab: { width: 360, height: 844, mobile: true } },
      { name: 'zh-390', lang: 'zh', tab: { width: 390, height: 844, mobile: true } },
      { name: 'zh-430', lang: 'zh', tab: { width: 430, height: 844, mobile: true } },
    ]) {
      for (const entry of ['direct', 'previous']) {
        const page = await browser.tab(combo.tab);
        const name = `s${step}-${combo.name}-${entry}`;
        stageEntries.add(name);
        await page.goto(base);
        await page.evaluate(`localStorage.setItem('lang', '${combo.lang}'); localStorage.setItem('deep', '0')`);
        const fromPreviousChapter = step === 1 && entry === 'previous';
        await page.goto(fromPreviousChapter ? `${base}/ml-sys/ch/27-dp-attention/?step=7` : `${chapter}?step=${entry === 'direct' ? step : step - 1}`);
        await waitFor(page, `document.querySelector('figure.viz')?.dataset.animationStep === '${fromPreviousChapter ? 6 : entry === 'direct' ? step - 1 : step - 2}' && document.querySelector('.counter')`);
        await sleep(150);
        if (fromPreviousChapter) await page.evaluate(`document.querySelector('a.chapter.next').click()`);
        else if (entry === 'previous') await page.press('ArrowRight');
        await waitFor(page, `document.querySelector('figure.viz')?.dataset.animationStep === '${step - 1}'`);
        const wantedPhases = entry === 'direct' ? Array.from({ length: finalPhases[step - 1] + 1 }, (_, i) => i) : [0, finalPhases[step - 1]];
        const signatures = [];
        for (const wanted of wantedPhases) {
          await waitFor(page, `document.querySelector('figure.viz')?.dataset.animationPhase === '${wanted}'`);
          const state = await page.evaluate(probe);
          states.push({ name, entry, ...state });
          checkStage(state, step, wanted, combo, name);
          signatures.push(process.env.STATIC_MECHANISM === '1' && mechanismSteps.has(step) ? 'static' : [state.texts, state.rrCounter, state.messageCounter].join('|'));
          if (wanted === finalPhases[step - 1] || ([3, 4, 5, 6].includes(step) && entry === 'direct')) writeFileSync(`${out}/${name}-p${wanted}.png`, await page.screenshot());
        }
        for (let i = 1; i < signatures.length; i++) {
          const mechanism = mechanismSteps.has(step);
          if (mechanism) mechanismChecks++;
          else heldRevealChecks++;
          const changed = signatures[i] !== signatures[i - 1];
          if (mechanism) check(changed, `${name}: mechanism transition ${i} did not advance`);
          if (changed && mechanism) mechanismTransitions++;
          if (changed && !mechanism) heldRevealTransitions++;
        }
        check(signatures.slice(1).some((signature, i) => signature !== signatures[i]), `${name}: no mechanism-state change`);
        if (entry === 'direct' && combo.name === 'en-desktop' && heldRevealSteps.has(step)) {
          await sleep(PHASE_MS + REST_MS + 500);
          const state = await page.evaluate(probe);
          const holdName = `hold-s${step}-en-desktop`;
          states.push({ name: holdName, entry: 'hold', ...state });
          checkStage(state, step, finalPhases[step - 1], combo, holdName);
          const signature = [state.texts, state.rrCounter, state.messageCounter].join('|');
          check(signature === signatures.at(-1), `${holdName}: held reveal restarted`);
        }
        await page.close();
      }
    }
  }

  for (const step of [3, 4, 5, 6].filter((candidate) => onlySteps.has(candidate))) {
    for (const combo of [
      { name: 'en-desktop', lang: 'en', tab: {} },
      { name: 'zh-390', lang: 'zh', tab: { width: 390, height: 844, mobile: true } },
    ]) {
      const page = await browser.tab({ ...combo.tab, reducedMotion: true });
      const name = `s${step}-${combo.name}-reduced`;
      stageEntries.add(name);
      await page.goto(base);
      await page.evaluate(`localStorage.setItem('lang', '${combo.lang}'); localStorage.setItem('deep', '0')`);
      await page.goto(`${chapter}?step=${step}`);
      await waitFor(page, `document.querySelector('figure.viz')?.dataset.animationPhase === '${finalPhases[step - 1]}'`);
      const state = await page.evaluate(probe);
      states.push({ name, entry: 'reduced', ...state });
      checkStage(state, step, finalPhases[step - 1], combo, name);
      const ordinary = states.find((candidate) => candidate.name === `s${step}-${combo.name}-direct` && candidate.phase === finalPhases[step - 1]);
      check(ordinary?.texts.replace(/^(loops|循环)\|/, '') === state.texts.replace(/^(loops|循环)\|/, ''), `${name}: reduced-motion final mechanism differs`);
      writeFileSync(`${out}/${name}-p${finalPhases[step - 1]}.png`, await page.screenshot());
      await page.close();
    }
  }

  for (const lang of ['en', 'zh']) {
    for (const width of [1440, 360, 390, 430]) {
      const page = await browser.tab({ width, height: width === 1440 ? 900 : 844, mobile: width < 600 });
      for (let step = 1; step <= 6; step++) {
        if (!onlySteps.has(step)) continue;
        const name = `deep-s${step}-${lang}-${width}`;
        await page.goto(base);
        await page.evaluate(`localStorage.setItem('lang', '${lang}'); localStorage.setItem('deep', '0')`);
        await page.goto(`${chapter}?step=${step}`);
        await waitFor(page, `document.querySelector('figure.viz')?.dataset.animationPhase === '${finalPhases[step - 1]}'`);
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
        check(state.text.includes(lang === 'zh' ? `第 ${step} 步` : `Step ${step}`), `${name}: wrong deep section`);
        if (step === 3) check(state.text.includes('E/F/G/H') && state.text.includes(lang === 'zh' ? '另起的构造对照' : 'separate constructed comparison'), `${name}: missing separate-batch explanation`);
        if (step === 4) check(state.text.includes('TokenizedEmbeddingReqInput') && state.text.includes('round_robin_scheduler') && state.text.includes(lang === 'zh' ? '不调用' : 'calls neither'), `${name}: missing message-class counter cause`);
        if (step === 5) {
          check(state.text.includes('run_data_parallel_controller_process') && state.text.includes('launch_engine'), `${name}: missing controller runner and launcher`);
          check(state.text.includes('current_process.parent()') && state.text.includes('kill_parent_process()'), `${name}: missing actual-parent evidence`);
          check(state.text.includes(lang === 'zh' ? '请求卡不含清理调用' : 'request card contains no cleanup call'), `${name}: missing request-card cleanup boundary`);
          check(state.text.includes(lang === 'zh' ? '只有外层 runner 展示 catch → log → kill' : 'Only the outer runner shows the catch → log → kill sequence'), `${name}: missing outer-runner actor boundary`);
          check(state.text.includes(lang === 'zh' ? '进程终态' : 'final state'), `${name}: missing process-state scope`);
        }
        if (step === 6) {
          check(state.text.includes(lang === 'zh' ? '只有 ROUND_ROBIN 能送达' : 'only ROUND_ROBIN delivers'), `${name}: missing sole-delivery conclusion`);
          check(state.text.includes(lang === 'zh' ? '不检查负载' : 'does not inspect load'), `${name}: missing no-load rule`);
          check(state.text.includes(lang === 'zh' ? '每卡 buffer 行数 = 4×max(本地行数)' : 'buffer rows/GPU = 4×max(local rows)') && state.text.includes('4×6=24') && state.text.includes('4×2=8'), `${name}: missing buffer-row arithmetic`);
          check(state.text.includes(lang === 'zh' ? '不是调度结果' : 'not a scheduler result'), `${name}: missing independent-input boundary`);
          check(!state.text.includes('CTRL') && !state.text.includes('Choose'), `${name}: duplicate recap remains`);
        }
        for (let i = 0; i < 6; i++) {
          await page.press('Tab');
          check(await page.evaluate(`document.querySelector('#deep-panel').contains(document.activeElement)`), `${name}: Tab escaped`);
        }
        if ((lang === 'en' && width === 1440) || (lang === 'zh' && width === 360)) writeFileSync(`${out}/${name}.png`, await page.screenshot());
        await page.press('Escape');
        await waitFor(page, `document.querySelector('#deep-panel')?.open === false`);
        await waitFor(page, `document.activeElement === document.querySelector('button.deep')`, 2500);
        check(await page.evaluate(`document.activeElement === document.querySelector('button.deep')`), `${name}: focus did not return`);
      }
      await page.close();
    }
  }

  const audit = await browser.tab();
  await audit.goto(`${chapter}?step=3`);
  await waitFor(audit, `document.querySelector('figure.viz')?.dataset.animationPhase === '3'`);
  const negativeControlDetected = await audit.evaluate(`(() => {
    const even = document.querySelector('[data-compare-track="even"]');
    const uneven = document.querySelector('[data-compare-track="uneven"]');
    const original = even.getAttribute('width');
    even.setAttribute('width', uneven.getAttribute('width'));
    const valid = Number(document.querySelector('[data-compare-valid="even"]').getAttribute('width'));
    const detected = !(Math.abs(Number(even.getAttribute('width')) - valid) < 0.01 && Math.abs(Number(even.getAttribute('width')) - Number(uneven.getAttribute('width')) / 3) < 0.01);
    even.setAttribute('width', original);
    return detected;
  })()`);
  check(negativeControlDetected, 'negative control did not break even-track geometry');
  await audit.close();
  states.push({ name: 'negative-control', negativeControlDetected });
  if (onlySteps.has(5)) {
    const phoneAudit = await browser.tab({ width: 390, height: 844, mobile: true });
    await phoneAudit.goto(`${chapter}?step=5`);
    await waitFor(phoneAudit, `document.querySelector('figure.viz')?.dataset.animationPhase === '6'`);
    await phoneAudit.evaluate(`document.querySelector('figure.viz svg rect[y="42"]').setAttribute('height', '250')`);
    const negativeState = await phoneAudit.evaluate(probe);
    const footnoteNegativeDetected = negativeState.footnoteShapeOverlap > 0;
    check(footnoteNegativeDetected, 'negative control did not make the probe detect a card over the footnote');
    states.push({ name: 's5-footnote-negative-control', footnoteNegativeDetected });
    await phoneAudit.close();
  }
} finally {
  await browser.close();
}

const entries = stageEntries.size;
const stageStates = states.filter((state) => state.step).length;
const deepStates = states.filter((state) => state.name?.startsWith('deep-')).length;
const holdStates = states.filter((state) => state.entry === 'hold').length;
const reducedStates = states.filter((state) => state.entry === 'reduced').length;
const minFont = Math.min(...states.filter((state) => state.step).map((state) => state.minFont));
const maxControlsBottom = Math.max(...states.filter((state) => state.step).map((state) => state.controlsBottom));
const summary = { failures, entries, stageStates, deepStates, holdStates, reducedStates, minFont, maxControlsBottom, mechanismTransitions, mechanismChecks, heldRevealTransitions, heldRevealChecks };
writeFileSync(`${out}/report.json`, JSON.stringify({ ...summary, states }, null, 2));
console.log(JSON.stringify(summary, null, 2));
process.exit(failures.length ? 1 : 0);
