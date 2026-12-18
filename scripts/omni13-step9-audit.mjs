import { mkdirSync, writeFileSync } from 'node:fs';
import { launch, sleep } from './lib/browser.mjs';

const BASE = process.env.BASE || 'http://localhost:4321/learning-sglang/omni/ch/13-qwen3-omni-deployment/';
const STEP = Number(process.env.STEP || 9);
const OUT = process.env.OUT || new URL(STEP === 10 ? (process.env.NEGATIVE === '1' ? '../.bot/out/omni155-step10-negative/' : '../.bot/out/omni155-step10/') : '../.bot/out/omni134-step9/', import.meta.url).pathname;
const FINAL_PHASE = STEP === 10 ? 7 : 7;
mkdirSync(OUT, { recursive: true });
const browser = await launch({ port: 0 });
const failures = [];
const stageEntries = [];
const deepEntries = [];
const finalViews = new Map();
const phaseViews = new Map();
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
    for (let node = el; node && node !== svg; node = node.parentElement) {
      const style = getComputedStyle(node);
      if (style.display === 'none' || style.visibility === 'hidden' || +style.opacity < 0.05) return false;
    }
    return true;
  };
  const sr = svg.getBoundingClientRect();
  const texts = [...svg.querySelectorAll('text')].filter((el) => shown(el) && !el.classList.contains('loops')).map((el) => {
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
  const controls = document.querySelector('.controls')?.getBoundingClientRect();
  const counter = document.querySelector('.counter')?.getBoundingClientRect();
  const captionEl = document.querySelector('.caption');
  const captionRect = captionEl?.getBoundingClientRect();
  const blueLegendVisible = texts.some((r) => r.text === 'blue outline = record changing now' || r.text === '蓝框 = 现在正在变化的记录');
  const accentRecordCount = [...svg.querySelectorAll('[data-fit-check], [data-readiness-check], [data-run-record]')].filter(shown)
    .flatMap((group) => [...group.querySelectorAll('rect')].filter((rect) => shown(rect) && rect.getAttribute('stroke') === 'var(--accent)')).length;
  const legendChecks = [{ legend: 'blue outline = record changing now', visible: blueLegendVisible, accentRecordCount }];
  return {
    phase: +fig.dataset.animationPhase,
    finalPhase: +fig.dataset.animationFinalPhase,
    counter: document.querySelector('.counter')?.textContent.replace(/\\s+/g, ' ').trim(),
    aria: svg.getAttribute('aria-label'),
    captionText: captionEl?.textContent.replace(/\\s+/g, ' ').trim(),
    captionTop: captionRect?.top,
    captionBottom: captionRect?.bottom,
    captionOverflow: captionEl ? captionEl.scrollHeight - captionEl.clientHeight : null,
    visibleText: texts.map((r) => r.text).join(' | '),
    mechanism: [...svg.querySelectorAll('[data-fit-check], [data-readiness-check], [data-run-record], [data-practice-gate], [data-phone-practice-card]')].map((el) => (el.getAttribute('data-fit-check') || el.getAttribute('data-readiness-check') || el.getAttribute('data-run-record') || el.getAttribute('data-practice-gate') || el.getAttribute('data-phone-practice-card') || 'state') + ':' + (el.getAttribute('data-state') || '') + ':' + el.textContent.trim()).join('|') + '|final=' + !!svg.querySelector('[data-phone-final-map]'),
    minFont: texts.length ? Math.min(...texts.map((r) => r.size)) : null,
    legendChecks,
    overflow, overlaps, footnoteCollisions,
    documentOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    controlsBottom: controls?.bottom,
    counterBottom: counter?.bottom,
    svgHeight: sr.height,
    svgBottom: sr.bottom,
    documentHeight: document.documentElement.scrollHeight,
    viewportHeight: innerHeight,
  };
})()`;
new Function(stateExpression);

function requiredFinal(lang, width) {
  const phone = width < 600;
  if (STEP === 10) {
    if (lang === 'zh') return [
      '记录模板', '实际运行 = 0', 'R0…R7',
      phone ? '默认语音 · GPU 0 thinker TP1 · GPU 1 talker' : 'GPU 0 thinker TP1 = 一个进程 · GPU 1 talker',
      phone ? 'A BF16 · 纸面 77.745728 · 显存 NOT RUN' : 'A · BF16',
      phone ? 'B native FP8 · 总账 UNKNOWN · 显存 NOT RUN' : 'B · native FP8',
      phone ? 'A/B readiness：NOT RUN · HTTP 结果：—' : '实际显存检查：NOT RUN',
      phone ? 'A：5 份模板 · NOT RUN' : 'readiness：NOT RUN · HTTP 响应：—',
      phone ? 'B：5 份模板 · 32−8=24 · NOT RUN' : '第 1/5 次 · 第 9 步重复数 · NOT RUN',
      'not_exercised', '成功数/总数',
      phone ? '有效样本=0 · 失败=∞ · p90=EMPTY' : '样本=0',
      phone ? '没有真实记录 → 没有实测赢家' : '真实记录为空 → 没有实测赢家',
      phone ? 'client ← queued audio · 客户端读得太慢会怎样？' : 'client ← queued audio (API process) · 客户端读得太慢会怎样？',
    ];
    return [
      'RECORD TEMPLATES', 'real runs = 0', 'R0…R7',
      phone ? 'default speech · GPU 0 thinker TP1 · GPU 1 talker' : 'GPU 0 thinker TP1 = one process · GPU 1 talker',
      phone ? 'A BF16 · paper 77.745728 · fit NOT RUN' : 'A · BF16',
      phone ? 'B native FP8 · total UNKNOWN · fit NOT RUN' : 'B · native FP8',
      phone ? 'A/B readiness: NOT RUN · HTTP result: —' : 'runtime fit: NOT RUN',
      phone ? 'A: 5 templates · NOT RUN' : 'readiness: NOT RUN · HTTP response: —',
      phone ? 'B: 5 templates · 32−8=24 · NOT RUN' : 'run 1/5 · Step 9 repeats · NOT RUN',
      'not_exercised', 'successful/total',
      phone ? 'valid samples=0 · failed=∞ · p90=EMPTY' : 'samples=0',
      phone ? 'no real records → no measured winner' : 'empty real records → no measured winner',
      phone ? 'client ← queued audio · reader too slow?' : 'client ← queued audio (API process) · What happens when the client reads too slowly?',
    ];
  }
  if (lang === 'zh') return [
    phone ? 'sgl-omni serve · replica2.yaml · 端口 8091' : '启动 · sgl-omni serve --config examples/configs/qwen3_omni_speech_replica2.yaml --port 8091',
    phone ? 'POST /v1/chat/completions×2→HTTP 200×2→UP→A/B' : 'POST /v1/chat/completions ×2 → HTTP 200 ×2 → UP → A/B',
    phone ? '就绪 2/2 → A/B 只改一项' : '就绪 · 2 / 2 个 HTTP 200',
    phone ? '客户端：首音＋总耗时 · 听者：卡顿' : '首音 · 整个请求的耗时',
  ];
  return [
    phone ? 'sgl-omni serve · replica2.yaml · port 8091' : 'LAUNCH · sgl-omni serve --config examples/configs/qwen3_omni_speech_replica2.yaml --port 8091',
    phone ? 'POST /v1/chat/completions×2→HTTP 200×2→UP→A/B' : 'POST /v1/chat/completions ×2 → HTTP 200 ×2 → UP → A/B',
    phone ? 'readiness UP 2/2 → A/B one choice' : 'UP · 2 / 2 HTTP 200',
    'first audio', phone ? 'listener: stalls' : 'playback stalls',
  ];
}

function requiredPracticePhase(lang, phase) {
  const zh = lang === 'zh';
  const fitNotRun = zh ? '实际显存检查：NOT RUN' : 'runtime fit: NOT RUN';
  const readyNotRun = zh ? 'readiness：NOT RUN' : 'readiness: NOT RUN';
  return [
    [zh ? '新算例' : 'NEW EXAMPLE', 'R0…R7', 'BF16', 'native FP8', 'TP1', zh ? 'GPU 0 thinker TP1 = 一个进程' : 'GPU 0 thinker TP1 = one process', 'GPU 1 talker'],
    ['BF16', '80.891456 − 3.145728', '77.745728', fitNotRun],
    ['native FP8', zh ? '总账：UNKNOWN' : 'total: UNKNOWN', fitNotRun],
    ['BF16', readyNotRun, zh ? 'HTTP 响应：—' : 'HTTP response: —'],
    ['native FP8', readyNotRun, zh ? 'HTTP 响应：—' : 'HTTP response: —'],
    ['BF16', 'NOT RUN', 'audio_ttfp_s=[]', zh ? '成功数/总数=—' : 'successful/total=—', 'R0…R7'],
    ['native FP8', 'NOT RUN', 'audio_ttfp_s=[]', zh ? '成功数/总数=—' : 'successful/total=—', 'R0…R7'],
    ['R0…R7', 'not_exercised', zh ? '成功数/总数' : 'successful/total'],
  ][phase];
}

async function stageEntry({ lang, width, height, entry, reduced = false }) {
  const scope = `${lang}-${width}-${entry}${reduced ? '-reduced' : ''}`;
  const page = await browser.tab({ width, height, mobile: width < 600, reducedMotion: reduced });
  const states = [];
  const signatures = new Set();
  try {
    const url = `${BASE}?step=${entry === 'previous' ? STEP - 1 : STEP}`;
    await page.goto(url);
    await page.evaluate(`localStorage.setItem('lang','${lang}'); localStorage.setItem('deep','0')`);
    await page.goto(url);
    if (entry === 'previous') {
      await waitFor(page, `document.querySelector('.counter')?.textContent.includes('${String(STEP - 1).padStart(2, '0')} / 10')`);
      await sleep(300);
      await page.press('ArrowRight');
    }
    await waitFor(page, `document.querySelector('figure.viz')?.dataset.animationStep === '${STEP - 1}'`);
    const seen = new Set();
    const started = Date.now();
    while (Date.now() - started < 14000) {
      let state = await page.evaluate(stateExpression);
      if (!state) throw new Error('missing figure');
      if (!seen.has(state.phase)) {
        await sleep(500);
        state = await page.evaluate(stateExpression);
        seen.add(state.phase);
        states.push(state);
        signatures.add(STEP === 10 ? state.mechanism : state.visibleText);
        phaseViews.set(`${scope}-p${state.phase}`, state.visibleText);
        if (state.counter !== `${String(STEP).padStart(2, '0')} / 10`) fail(scope, `counter ${state.counter}`);
        if (state.aria !== state.captionText) fail(scope, `ARIA/caption mismatch phase ${state.phase}`);
        for (const item of state.overflow) fail(scope, `phase ${state.phase} overflow ${JSON.stringify(item)}`);
        for (const item of state.overlaps) fail(scope, `phase ${state.phase} overlap ${JSON.stringify(item)}`);
        for (const item of state.footnoteCollisions) fail(scope, `phase ${state.phase} footnote collision ${JSON.stringify(item)}`);
        if (state.documentOverflow > 1 || state.captionOverflow > 1) fail(scope, `page=${state.documentOverflow} caption=${state.captionOverflow}`);
        if (state.minFont < 10) fail(scope, `phase ${state.phase} font ${state.minFont}`);
        if (STEP === 10) for (const check of state.legendChecks) {
          const shouldBeVisible = state.phase >= 1 && state.phase <= 6;
          if (shouldBeVisible && (!check.visible || check.accentRecordCount === 0)) {
            fail(scope, `phase ${state.phase} blue legend/object mismatch visible=${check.visible} objects=${check.accentRecordCount}`);
          }
          if (!shouldBeVisible && check.visible) fail(scope, `phase ${state.phase} blue legend visible without a changing record`);
          if (check.visible && check.accentRecordCount === 0) fail(scope, `phase ${state.phase} blue legend has no visible accent record`);
          if (process.env.NEGATIVE === '1' && state.phase === 0 && !check.visible) {
            fail(scope, 'negative control: phase 0 blue legend is absent');
          }
        }
        if (width < 600 && (state.controlsBottom > height + 1 || state.counterBottom > height + 1 || state.captionBottom > height + 1)) {
          fail(scope, `vertical budget controls=${state.controlsBottom} counter=${state.counterBottom} caption=${state.captionBottom} height=${height}`);
        }
        if (width < 600 && state.svgBottom > state.captionTop + 1) fail(scope, 'figure overlaps caption');
        if (STEP === 9 && state.phase === 0) {
          for (const required of ['POST /v1/chat/completions', '"text","audio"', 'max(process.num_replicas) = 2']) {
            if (!state.visibleText.includes(required)) fail(scope, `launch phase missing ${required}`);
          }
        }
        if (STEP === 10 && state.phase < FINAL_PHASE) {
          for (const required of requiredPracticePhase(lang, state.phase)) {
            if (!state.visibleText.includes(required)) fail(scope, `phase ${state.phase} missing ${required}`);
          }
        }
        if (state.phase === FINAL_PHASE) {
          for (const required of requiredFinal(lang, width)) {
            if (!state.visibleText.includes(required)) fail(scope, `final missing ${required}`);
          }
          if (STEP === 10 && process.env.NEGATIVE === '1' && !state.visibleText.includes('MEASURED WINNER CONFIRMED')) {
            fail(scope, 'negative control: fabricated measured winner is absent');
          }
          finalViews.set(scope, state.visibleText);
        }
        if ((lang === 'en' && width === 1440 && entry === 'direct') || (lang === 'zh' && width === 390 && entry === 'direct')) {
          writeFileSync(`${OUT}${scope}-p${state.phase}.png`, await page.screenshot());
        }
      }
      if (seen.has(FINAL_PHASE) || reduced) break;
      await sleep(70);
    }
    if (!reduced && seen.size !== FINAL_PHASE + 1) fail(scope, `expected ${FINAL_PHASE + 1} phases, got ${[...seen]}`);
    if (reduced && (!seen.has(FINAL_PHASE) || states.length !== 1)) fail(scope, 'reduced motion did not land directly on final phase');
    if (signatures.size < (reduced ? 1 : FINAL_PHASE + 1)) fail(scope, `mechanism evidence changed ${signatures.size} times`);
    stageEntries.push({ scope, lang, width, height, entry, reduced, mechanismChanges: signatures.size, states });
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
      const figures = [...document.querySelectorAll('figure.viz svg text')].filter((el) => !el.classList.contains('loops') && getComputedStyle(el).display !== 'none').map((el) => {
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
        expanded: document.querySelector('button.deep')?.getAttribute('aria-expanded'),
        open: panel.open,
        focusInside: panel.contains(document.activeElement),
        bodyOverflow: body.scrollWidth - body.clientWidth,
        documentOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        formulaOverflow, mathOverflow, mathCount: mathNodes.length, tableOverflow,
        rawMath: visibleBody.textContent.includes('$$'),
        katexErrors: body.querySelectorAll('.katex-error').length,
        minStageFont: Math.min(...figures),
        captionOverflow: caption.scrollHeight - caption.clientHeight,
        heading: body.querySelector('h2')?.textContent,
        text: visibleBody.textContent.replace(/\\s+/g, ' '),
        counter: document.querySelector('.counter')?.textContent.replace(/\\s+/g, ' ').trim(),
      };
    })()`);
    if (record.expanded !== 'true' || !record.open || !record.focusInside) fail(scope, 'drawer identity or focus failed');
    if (record.counter !== `${String(STEP).padStart(2, '0')} / 10` || !record.heading?.includes(lang === 'zh' ? `第 ${STEP} 步` : `Step ${STEP}`)) fail(scope, `wrong drawer step: ${record.counter} ${record.heading}`);
    if (record.bodyOverflow > 1 || record.documentOverflow > 1 || record.captionOverflow > 1) fail(scope, `drawer overflow body=${record.bodyOverflow} page=${record.documentOverflow} caption=${record.captionOverflow}`);
    if ((record.mathCount && (record.formulaOverflow.some((n) => n > 1) || record.mathOverflow.some((n) => n > 1))) || record.tableOverflow.some((n) => n > 1)) fail(scope, 'formula or table overflow');
    if (record.rawMath || record.katexErrors) fail(scope, 'raw math or KaTeX error');
    if (record.minStageFont < 10) fail(scope, `drawer-open stage font ${record.minStageFont}`);
    const deepRequired = STEP === 10
      ? (lang === 'zh' ? ['GPU 0 上的一个 TP1 进程', 'GPU 1 上的 talker', '80.891456 − 3.145728 = 77.745728', '所有显存、readiness 和运行模板状态都是 NOT RUN', 'not_exercised', '集合为空时报告 EMPTY'] : ['one TP1 process on GPU 0', 'the talker runs on GPU 1', '80.891456 − 3.145728 = 77.745728', 'Every fit, readiness and run-template state is NOT RUN', 'not_exercised', 'report EMPTY when that set is empty'])
      : (lang === 'zh' ? ['sgl-omni serve --config examples/configs/qwen3_omni_speech_replica2.yaml --port 8091', 'launcher 为每个预热请求设置 modalities=["text","audio"]', '本章没有启动本地服务器'] : ['sgl-omni serve --config examples/configs/qwen3_omni_speech_replica2.yaml --port 8091', 'The launcher sends each warmup with modalities=["text","audio"]', 'this chapter did not launch a local server']);
    for (const required of deepRequired) {
      if (!record.text.includes(required)) fail(scope, `deep missing ${required}`);
    }
    await page.press('Tab');
    const tabInside = await page.evaluate(`document.querySelector('#deep-panel').contains(document.activeElement)`);
    if (!tabInside) fail(scope, 'Tab escaped drawer');
    if ((lang === 'en' && width === 1440) || (lang === 'zh' && width === 390)) writeFileSync(`${OUT}${scope}.png`, await page.screenshot());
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
  if (process.env.NEGATIVE === '1') {
    await stageEntry({ lang: 'en', width: 1440, height: 900, entry: 'direct' });
  } else {
    for (const lang of ['en', 'zh']) {
      for (const entry of ['direct', 'previous']) {
        for (const [width, height] of [[1440, 900], [360, 844], [390, 844], [430, 844]]) {
          await stageEntry({ lang, width, height, entry });
        }
      }
    }
    await stageEntry({ lang: 'en', width: 1440, height: 900, entry: 'direct', reduced: true });
    await stageEntry({ lang: 'zh', width: 390, height: 844, entry: 'direct', reduced: true });
    for (const lang of ['en', 'zh']) for (const width of [1440, 360, 390, 430]) await deepEntry(lang, width, width === 1440 ? 900 : 844);
  }
} finally {
  await browser.close();
}

if (process.env.NEGATIVE !== '1') for (const lang of ['en', 'zh']) for (const width of [1440, 360, 390, 430]) {
  const direct = finalViews.get(`${lang}-${width}-direct`);
  const previous = finalViews.get(`${lang}-${width}-previous`);
  if (direct && previous && direct !== previous) fail(`${lang}-${width}-seam`, 'direct and previous final states differ');
  for (let phase = 0; phase <= FINAL_PHASE; phase++) {
    const a = phaseViews.get(`${lang}-${width}-direct-p${phase}`);
    const b = phaseViews.get(`${lang}-${width}-previous-p${phase}`);
    if (!a || !b) fail(`${lang}-${width}-seam`, `missing phase ${phase} comparison`);
    else if (a !== b) fail(`${lang}-${width}-seam`, `direct and previous phase ${phase} states differ`);
  }
}

const stageStateCount = stageEntries.reduce((sum, entry) => sum + entry.states.length, 0);
const report = {
  finding: process.env.FINDING || (STEP === 10 ? 'Omni-155' : 'Omni-134'), step: STEP,
  loopBadgeNote: 'Shared loops badge is excluded from scoped geometry and font checks; Omni-149 remains a separate open P2.',
  stageEntryCount: stageEntries.length,
  stageStateCount,
  reducedStates: stageEntries.filter((entry) => entry.reduced).reduce((sum, entry) => sum + entry.states.length, 0),
  deepEntryCount: deepEntries.length,
  census: { M: stageEntries.every((entry) => entry.reduced || entry.mechanismChanges === FINAL_PHASE + 1) ? 1 : 0, S: 0, F: 0, X: stageEntries.some((entry) => !entry.reduced && entry.mechanismChanges !== FINAL_PHASE + 1) ? 1 : 0 },
  minDesktopFont: Math.min(...stageEntries.filter((entry) => entry.width === 1440).flatMap((entry) => entry.states.map((state) => state.minFont))),
  minPhoneFont: Math.min(...stageEntries.filter((entry) => entry.width < 600).flatMap((entry) => entry.states.map((state) => state.minFont))),
  maxPhoneControlsBottom: Math.max(...stageEntries.filter((entry) => entry.width < 600).flatMap((entry) => entry.states.map((state) => state.controlsBottom))),
  stageEntries, deepEntries, failures,
};
writeFileSync(`${OUT}report.json`, JSON.stringify(report, null, 2));
console.log(JSON.stringify({ stageEntries: stageEntries.length, stageStateCount, reducedStates: report.reducedStates, deepEntries: deepEntries.length, census: report.census, minDesktopFont: report.minDesktopFont, minPhoneFont: report.minPhoneFont, maxPhoneControlsBottom: report.maxPhoneControlsBottom, failures }, null, 2));
if (failures.length) process.exitCode = 1;
