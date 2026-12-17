// Voxt Ch.34 microphone-inputs audit (Voxt-223):
// Step 2 recording vs after-stop input state, and Step 4 Run A silentEngines
// 0->1->2->3 plus Run B USB->next->default->deviceLost across phases, languages,
// desktop and phone widths, direct and previous entries, and reduced motion.
// usage: node .bot/out/microphone-inputs-audit.mjs [baseUrl]
import { mkdirSync, writeFileSync } from 'node:fs';
import { launch, sleep } from '../../scripts/lib/browser.mjs';

const base = (process.argv[2] ?? 'http://127.0.0.1:4377/learning-sglang').replace(/\/$/, '');
const url = (step) => `${base}/voxt/ch/microphone-inputs/?step=${step}`;
const OUT = new URL('./microphone-inputs-audit/', import.meta.url);
mkdirSync(OUT, { recursive: true });
const PHASES = { 2: 4, 4: 8 };

const EXTRACT = `(() => {
  const fig = document.querySelector('figure.viz');
  const svg = fig?.querySelector('svg');
  if (!fig || !svg) return null;
  const vb = svg.viewBox.baseVal;
  const shown = (el) => {
    for (let node = el; node instanceof SVGElement; node = node.parentElement) {
      const s = getComputedStyle(node);
      if (s.display === 'none' || s.visibility === 'hidden' || Number(s.opacity) === 0) return false;
    }
    return true;
  };
  const texts = [];
  for (const el of svg.querySelectorAll('text')) {
    const t = el.textContent.trim().replace(/\\s+/g, ' ');
    if (!t || !shown(el)) continue;
    const b = el.getBBox();
    const ctm = el.getScreenCTM();
    const scale = ctm ? Math.hypot(ctm.b, ctm.d) : 1;
    const size = parseFloat(getComputedStyle(el).fontSize) * scale;
    texts.push({ t, x: +b.x.toFixed(2), y: +b.y.toFixed(2), w: +b.width.toFixed(2), h: +b.height.toFixed(2), size: +size.toFixed(3), cls: el.getAttribute('class') ?? '' });
  }
  const rects = [];
  for (const el of svg.querySelectorAll('rect')) {
    if (!shown(el)) continue;
    const b = el.getBBox();
    rects.push({ card: el.getAttribute('data-card'), box: el.getAttribute('data-box'), active: el.getAttribute('data-active'), x: +b.x.toFixed(2), y: +b.y.toFixed(2), w: +b.width.toFixed(2), h: +b.height.toFixed(2) });
  }
  const attrs = {};
  for (const a of ['data-chosen', 'data-first-audio', 'data-engine', 'data-mic-light', 'data-hold', 'data-silent', 'data-lost', 'data-lost-stage']) attrs[a] = svg.getAttribute(a) ?? '';
  const fields = {};
  for (const key of ['data-a-silent', 'data-a-input', 'data-a-outcome', 'data-b-device', 'data-b-try', 'data-b-result']) {
    const el = svg.querySelector('[' + key + ']');
    fields[key] = el ? { key: el.getAttribute(key), text: el.textContent.trim().replace(/\\s+/g, ' ') } : null;
  }
  const r = (el) => { const b = el.getBoundingClientRect(); return { top: +b.top.toFixed(2), bottom: +b.bottom.toFixed(2), left: +b.left.toFixed(2), right: +b.right.toFixed(2), width: +b.width.toFixed(2), height: +b.height.toFixed(2) }; };
  const cap = document.querySelector('.caption');
  const capSpan = cap?.querySelector('span');
  return {
    step: +fig.dataset.animationStep,
    phase: +fig.dataset.animationPhase,
    finalPhase: +fig.dataset.animationFinalPhase,
    counter: document.querySelector('.counter')?.textContent?.trim() ?? '',
    aria: svg.getAttribute('aria-label') ?? '',
    vb: { w: vb.width, h: vb.height },
    attrs, fields, texts, rects,
    svg: r(svg),
    caption: cap ? r(cap) : null,
    captionClipped: !!(cap && capSpan && capSpan.getBoundingClientRect().height > cap.getBoundingClientRect().height + 1),
    controls: document.querySelector('.controls') ? r(document.querySelector('.controls')) : null,
    pageOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    docHeight: document.documentElement.scrollHeight,
    lang: document.documentElement.lang || (document.querySelector('.caption')?.textContent?.match(/[\\u4e00-\\u9fff]/) ? 'zh' : 'en'),
  };
})()`;

const report = {
  base, checks: 0, states: 0, failures: [], minFont: null, maxPhoneControlsBottom: 0,
  phaseObservations: [], entries: [], shots: [], negativeControls: [],
};

const A_INPUT = ['usb', 'usb', 'default', 'end'];
const A_OUTCOME = ['recording', 'rebuild1', 'rebuild2', 'end'];
const B_DEVICE = ['usb-gone', 'next', 'default', 'end'];
const B_TRY = ['next', 'next', 'default', 'none'];
const B_RESULT = ['restart', 'no-start', 'no-start', 'deviceLost'];

const expectedState = (step, phase) => {
  if (step === 2) {
    return { engine: phase === 0 ? 'new' : 'ready', micLight: phase === 0 ? 'on' : 'off' };
  }
  return {
    silent: String(phase >= 4 ? 3 : phase),
    aInput: A_INPUT[phase >= 4 ? 3 : phase],
    aOutcome: A_OUTCOME[phase >= 4 ? 3 : phase],
    lostStage: phase >= 4 ? String(phase - 4) : '-1',
    lost: phase >= 4 ? 'yes' : 'no',
    bIndex: phase >= 4 ? phase - 4 : -1,
  };
};

const verify = (rec, data) => {
  const issues = [];
  const step = rec.step;
  const phase = data.phase;
  const lang = rec.lang;
  const W = data.vb.w, H = data.vb.h;
  const allText = data.texts.map((x) => x.t).join('\n');
  const has = (s) => allText.includes(s);
  const hasLine = (s) => data.texts.some((x) => x.t === s);
  const tol = 1.2;

  if (data.step !== step - 1) issues.push(`wrong animation step ${data.step}, wanted ${step - 1}`);
  if (data.phase !== phase) issues.push(`phase changed during read: ${data.phase} vs ${phase}`);
  if (data.finalPhase !== PHASES[step] - 1) issues.push(`final phase ${data.finalPhase}, want ${PHASES[step] - 1}`);
  if (data.counter && !data.counter.startsWith(String(step).padStart(2, '0'))) issues.push(`counter ${data.counter}`);

  for (const t of data.texts) {
    if (t.x < -tol || t.y < -tol || t.x + t.w > W + tol || t.y + t.h > H + tol) {
      issues.push(`svg text out of viewBox: ${JSON.stringify({ t: t.t.slice(0, 70), box: [t.x, t.y, t.w, t.h], vb: [W, H] })}`);
    }
    if (!report.minFont || t.size < report.minFont.size) report.minFont = { size: t.size, text: t.t.slice(0, 50), step, lang, view: rec.view, width: rec.width, phase };
    if (t.size + 0.05 < 10) issues.push(`svg font below 10 CSS px: ${JSON.stringify({ size: t.size, t: t.t.slice(0, 50) })}`);
  }
  for (let i = 0; i < data.texts.length; i++) {
    for (let j = i + 1; j < data.texts.length; j++) {
      const a = data.texts[i], b = data.texts[j];
      const ox = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
      const oy = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
      if (ox > 1 && oy > 1) issues.push(`text overlap: ${JSON.stringify([a.t.slice(0, 40), b.t.slice(0, 40), +ox.toFixed(1), +oy.toFixed(1)])}`);
    }
  }
  // own-container containment for cards and trail boxes
  for (const rect of data.rects) {
    if (!rect.card && !rect.box) continue;
    for (const t of data.texts) {
      const cx = t.x + t.w / 2, cy = t.y + t.h / 2;
      if (cx > rect.x && cx < rect.x + rect.w && cy > rect.y && cy < rect.y + rect.h) {
        if (t.x < rect.x - tol || t.x + t.w > rect.x + rect.w + tol || t.y < rect.y - tol || t.y + t.h > rect.y + rect.h + tol) {
          issues.push(`${rect.box ? 'box' : 'card'} text overflow: ${JSON.stringify({ rect: rect.box || rect.card, t: t.t.slice(0, 60), textBox: [t.x, t.y, t.w, t.h], rectBox: [rect.x, rect.y, rect.w, rect.h] })}`);
        }
      }
    }
  }
  if (data.captionClipped) issues.push('caption clipped');
  if (data.pageOverflow > 1) issues.push(`page overflows sideways by ${data.pageOverflow}`);
  if (rec.view !== 'desktop') {
    if (data.controls) {
      report.maxPhoneControlsBottom = Math.max(report.maxPhoneControlsBottom, data.controls.bottom);
      if (data.controls.bottom > 844) issues.push(`phone controls bottom ${data.controls.bottom} > 844`);
    }
    if (data.caption && data.caption.top < data.svg.bottom - 2) issues.push(`caption top ${data.caption.top} above svg bottom ${data.svg.bottom}`);
  }

  const want = expectedState(step, phase);
  if (step === 2) {
    if (data.attrs['data-engine'] !== want.engine) issues.push(`engine ${data.attrs['data-engine']} != ${want.engine}`);
    if (data.attrs['data-mic-light'] !== want.micLight) issues.push(`mic light ${data.attrs['data-mic-light']} != ${want.micLight}`);
    if (phase === 0) {
      const on = lang === 'zh'
        ? ['录音中', '引擎在录音', '输入开着 · 麦克风灯亮']
        : ['RECORDING', 'engine is recording', 'input open · mic light on'];
      const off = lang === 'zh'
        ? ['停下以后', '引擎停住并保持准备', '输入关闭 · 麦克风灯灭']
        : ['AFTER A STOP', 'engine stopped and prepared', 'input closed · mic light off'];
      for (const s of on) if (!hasLine(s)) issues.push(`phase 0 missing recording text: ${s}`);
      for (const s of off) if (hasLine(s)) issues.push(`phase 0 still shows stopped text: ${s}`);
    } else {
      const off = lang === 'zh'
        ? ['停下以后', '引擎停住并保持准备', '输入关闭 · 麦克风灯灭']
        : ['AFTER A STOP', 'engine stopped and prepared', 'input closed · mic light off'];
      const on = lang === 'zh'
        ? ['录音中', '引擎在录音', '输入开着 · 麦克风灯亮']
        : ['RECORDING', 'engine is recording', 'input open · mic light on'];
      for (const s of off) if (!hasLine(s)) issues.push(`phase ${phase} missing stopped text: ${s}`);
      for (const s of on) if (hasLine(s)) issues.push(`phase ${phase} still shows recording text: ${s}`);
    }
    if (phase >= 1 && !has('280 ms')) issues.push(`phase ${phase} missing 280 ms`);
    if (phase >= 3 && !has('370–450 ms')) issues.push(`phase ${phase} missing 370–450 ms`);
    if (!(has('configuration change') || has('config change') || has('配置一变就丢掉'))) issues.push('missing configuration change note');
    if (lang === 'zh') {
      if (!/录音/.test(data.aria) || !/输入开着/.test(data.aria) || !/输入关闭/.test(data.aria)) issues.push('step 2 aria missing recording/after-stop states');
    } else if (!/input is open/.test(data.aria) || !/input is closed/.test(data.aria) || (/while a recording runs/i.test(data.aria) === false)) issues.push('step 2 aria missing recording/after-stop states');
  } else {
    if (data.attrs['data-silent'] !== want.silent) issues.push(`data-silent ${data.attrs['data-silent']} != ${want.silent}`);
    if (data.attrs['data-lost-stage'] !== want.lostStage) issues.push(`data-lost-stage ${data.attrs['data-lost-stage']} != ${want.lostStage}`);
    if (data.attrs['data-lost'] !== want.lost) issues.push(`data-lost ${data.attrs['data-lost']} != ${want.lost}`);
    if (!data.fields['data-a-silent'] || data.fields['data-a-silent'].key !== want.silent) issues.push(`a-silent field ${JSON.stringify(data.fields['data-a-silent'])} != ${want.silent}`);
    if (!data.fields['data-a-input'] || data.fields['data-a-input'].key !== want.aInput) issues.push(`a-input field ${JSON.stringify(data.fields['data-a-input'])} != ${want.aInput}`);
    if (!data.fields['data-a-outcome'] || data.fields['data-a-outcome'].key !== want.aOutcome) issues.push(`a-outcome field ${JSON.stringify(data.fields['data-a-outcome'])} != ${want.aOutcome}`);
    const aBoxes = data.rects.filter((r) => r.box && r.box.startsWith('a-'));
    const aWant = Math.min(phase, 3) + 1;
    if (aBoxes.length !== aWant) issues.push(`A boxes ${aBoxes.length} != ${aWant}`);
    const aActiveWant = phase <= 3 ? `a-${phase}` : null;
    if (aActiveWant) {
      const active = aBoxes.filter((r) => r.active === 'yes');
      if (active.length !== 1 || active[0].box !== aActiveWant) issues.push(`A active ${JSON.stringify(active.map((r) => r.box))} != ${aActiveWant}`);
    } else if (aBoxes.some((r) => r.active === 'yes')) issues.push('A still highlights a box during Run B');
    if (phase <= 3) {
      if (data.fields['data-b-device'] || data.fields['data-b-try'] || data.fields['data-b-result']) issues.push('Run B fields visible before Run B starts');
      if (data.rects.some((r) => r.box && r.box.startsWith('b-'))) issues.push('Run B box visible before Run B starts');
      if (!(has('a separate recording starts next') || has('下一场演另一段录音'))) issues.push('Run B placeholder missing');
    } else {
      const bIndex = want.bIndex;
      if (!data.fields['data-b-device'] || data.fields['data-b-device'].key !== B_DEVICE[bIndex]) issues.push(`b-device ${JSON.stringify(data.fields['data-b-device'])} != ${B_DEVICE[bIndex]}`);
      if (!data.fields['data-b-try'] || data.fields['data-b-try'].key !== B_TRY[bIndex]) issues.push(`b-try ${JSON.stringify(data.fields['data-b-try'])} != ${B_TRY[bIndex]}`);
      if (!data.fields['data-b-result'] || data.fields['data-b-result'].key !== B_RESULT[bIndex]) issues.push(`b-result ${JSON.stringify(data.fields['data-b-result'])} != ${B_RESULT[bIndex]}`);
      const bBoxes = data.rects.filter((r) => r.box && r.box.startsWith('b-'));
      if (bBoxes.length !== bIndex + 1) issues.push(`B boxes ${bBoxes.length} != ${bIndex + 1}`);
      const bActive = bBoxes.filter((r) => r.active === 'yes');
      if (bActive.length !== 1 || bActive[0].box !== `b-${bIndex}`) issues.push(`B active ${JSON.stringify(bActive.map((r) => r.box))} != b-${bIndex}`);
    }
    if (phase >= 3 && !(has('device_unavailable') && has('noCallback'))) issues.push('missing ending reasons after silent 3');
    if (phase < 3 && !(has('silentEngines = 0') || has('silentEngines = 0'))) issues.push('missing reset rule before end');
    if (phase === 7) {
      const chainA = ['0 · USB', '1 · USB', '2 · default', '3 · —'];
      const chainB = ['USB', 'went away', 'next', 'AirPods ✗', 'default', '✗ no start', 'deviceLost'];
      const zh = lang === 'zh';
      const aNeed = zh ? ['0 · USB', '1 · USB', '2 · 默认', '3 · —'] : chainA;
      const bNeed = zh ? ['USB', '被拔掉', '下一个', 'AirPods 失败', '默认', '没起来', 'deviceLost'] : chainB;
      for (const s of aNeed) if (!has(s)) issues.push(`final missing A chain text: ${s}`);
      for (const s of bNeed) if (!has(s)) issues.push(`final missing B chain text: ${s}`);
      if (!has('deviceLost')) issues.push('final missing deviceLost');
    }
    if (!/silentEngines/.test(data.aria) || !/deviceLost/.test(data.aria) || !/Run A|A 段/.test(data.aria) || !/Run B|B 段/.test(data.aria)) issues.push('step 4 aria missing Run A/B or chain names');
  }
  report.checks += 20;
  return issues;
};

const shotNames = new Set(['en-desktop', 'zh-desktop', 'zh-phone390']);
const capturePhases = async (page, rec, shots = []) => {
  const n = rec.step;
  const stepIndex = n - 1;
  const isDirect = rec.entry === 'direct' || rec.entry === 'reduced';
  await page.goto(url(isDirect ? n : n - 1));
  await page.evaluate(`localStorage.setItem('lang','${rec.lang}')`);
  await page.goto(url(isDirect ? n : n - 1));
  let ok = false;
  for (let i = 0; i < 150; i++) {
    const s = await page.evaluate(`(() => { const f = document.querySelector('figure.viz'); return f ? [+f.dataset.animationStep, document.querySelector('.counter')?.textContent?.trim() ?? ''] : null; })()`);
    if (s && s[0] === (isDirect ? stepIndex : n - 2) && s[1].startsWith(isDirect ? String(n).padStart(2, '0') : String(n - 1).padStart(2, '0'))) { ok = true; break; }
    await sleep(50);
  }
  if (!ok) { report.failures.push({ ...rec, phase: null, issue: 'hydration/step never settled' }); return; }
  if (rec.entry === 'previous') {
    await sleep(400);
    await page.press('ArrowRight');
    for (let i = 0; i < 150; i++) {
      const s = await page.evaluate(`+document.querySelector('figure.viz')?.dataset.animationStep`);
      if (s === stepIndex) break;
      await sleep(30);
    }
  }
  const seen = new Map();
  const start = Date.now();
  let lastPhase = -1;
  while (Date.now() - start < 25000) {
    const data = await page.evaluate(EXTRACT);
    if (!data || data.step !== stepIndex) { await sleep(30); continue; }
    if (data.phase !== lastPhase) {
      lastPhase = data.phase;
      await sleep(30);
      const d2 = await page.evaluate(EXTRACT);
      if (d2 && d2.step === stepIndex && d2.phase === data.phase) {
        const issues = verify(rec, d2);
        seen.set(data.phase, { state: d2, issues });
        report.states++;
        if (issues.length) for (const issue of issues) report.failures.push({ ...rec, phase: data.phase, issue });
        if (shots.includes(data.phase) && seen.size) {
          const buf = await page.screenshot();
          const after = await page.evaluate(EXTRACT);
          const same = after && after.phase === data.phase && after.step === stepIndex;
          if (same) {
            const name = `${rec.view}-${rec.lang}-${rec.width}-${rec.entry}-s${n}-p${data.phase}.png`;
            writeFileSync(new URL(name, OUT), buf);
            report.shots.push({ name, step: n, phase: data.phase, phaseAfter: after.phase, stepAfter: after.step, bytes: buf.length });
          } else {
            report.failures.push({ ...rec, phase: data.phase, issue: `shot phase changed mid-capture: ${after?.phase}` });
          }
        }
        if (data.phase === PHASES[n] - 1) break;
      }
    }
    await sleep(30);
  }
  for (let p = 0; p < PHASES[n]; p++) if (!seen.has(p)) report.failures.push({ ...rec, phase: p, issue: 'phase not observed' });
  report.entries.push({
    ...rec,
    phases: [...seen.entries()].sort((a, b) => a[0] - b[0]).map(([phase, v]) => ({
      phase,
      values: {
        engine: v.state.attrs['data-engine'], micLight: v.state.attrs['data-mic-light'],
        silent: v.state.attrs['data-silent'], lostStage: v.state.attrs['data-lost-stage'],
        aInput: v.state.fields['data-a-input']?.key ?? null, aOutcome: v.state.fields['data-a-outcome']?.key ?? null,
        bDevice: v.state.fields['data-b-device']?.key ?? null, bTry: v.state.fields['data-b-try']?.key ?? null, bResult: v.state.fields['data-b-result']?.key ?? null,
        boxes: v.state.rects.filter((r) => r.box).map((r) => `${r.box}:${r.active}`),
      },
      issues: v.issues,
    })),
  });
  report.phaseObservations.push({ ...rec, phases: seen.size });
};

// Negative controls: mutate a valid snapshot and require verify() to catch it.
const validStep2p0 = {
  step: 1, phase: 0, finalPhase: 3, counter: '02 / 04', aria: 'While a recording runs, the engine is recording and the input is open with the microphone light on. When it stops, the engine is left stopped and prepared and the input is closed so the microphone light is off.', vb: { w: 720, h: 330 },
  attrs: { 'data-engine': 'new', 'data-mic-light': 'on' }, fields: {}, texts: [
    { t: 'RECORDING', x: 48, y: 92, w: 70, h: 12, size: 12 }, { t: 'engine is recording', x: 48, y: 120, w: 110, h: 12, size: 11 },
    { t: 'input open · mic light on', x: 48, y: 142, w: 140, h: 12, size: 11 }, { t: 'configuration change drops it', x: 382, y: 142, w: 150, h: 12, size: 11 },
  ], rects: [{ card: null, box: null, active: null, x: 34, y: 78, w: 300, h: 82 }, { card: null, box: null, active: null, x: 366, y: 78, w: 320, h: 82 }],
  svg: { top: 0, bottom: 330, left: 0, right: 720 }, caption: { top: 340 }, controls: null, pageOverflow: 0,
};
const validStep4p7 = {
  step: 3, phase: 7, finalPhase: 7, counter: '04 / 04', aria: 'Run A is one recording... silentEngines ... Run B is a separate recording ... deviceLost ...', vb: { w: 720, h: 540 },
  attrs: { 'data-silent': '3', 'data-lost': 'yes', 'data-lost-stage': '3' },
  fields: {
    'data-a-silent': { key: '3', text: '3' }, 'data-a-input': { key: 'end', text: '—' }, 'data-a-outcome': { key: 'end', text: 'end' },
    'data-b-device': { key: 'end', text: '—' }, 'data-b-try': { key: 'none', text: 'none left' }, 'data-b-result': { key: 'deviceLost', text: 'end: deviceLost' },
  },
  texts: [
    { t: 'end: device_unavailable if no audio ever came, else noCallback', x: 50, y: 230, w: 320, h: 11, size: 11 },
    ...['0 · USB', '1 · USB', '2 · default', '3 · —'].map((t, i) => ({ t, x: 50 + i * 60, y: 216, w: 45, h: 11, size: 11 })),
    ...['USB', 'went away', 'next', 'AirPods ✗', 'default', '✗ no start', 'deviceLost', 'end'].map((t, i) => ({ t, x: 50 + i * 30, y: 424, w: 28, h: 8, size: 11 })),
  ],
  rects: [{ card: 'a', box: null, active: null, x: 34, y: 64, w: 652, h: 188 }, { card: 'b', box: null, active: null, x: 34, y: 264, w: 652, h: 168 }, ...Array.from({ length: 4 }, (_, i) => ({ card: null, box: `a-${i}`, active: 'no', x: 50 + i * 158, y: 166, w: 146, h: 42 })), ...Array.from({ length: 4 }, (_, i) => ({ card: null, box: `b-${i}`, active: i === 3 ? 'yes' : 'no', x: 50 + i * 158, y: 368, w: 146, h: 42 }))],
  svg: { top: 0, bottom: 540, left: 0, right: 720 }, caption: null, controls: null, pageOverflow: 0,
};
const negatives = [
  { label: 'step2 phase0 input closed contradiction', rec: { step: 2, lang: 'en', view: 'desktop', width: 1440 }, base: validStep2p0, patch: (d) => { d.texts.push({ t: 'input closed · mic light off', x: 48, y: 160, w: 130, h: 12, size: 11 }); } },
  { label: 'step2 phase0 mic light off attr', rec: { step: 2, lang: 'en', view: 'desktop', width: 1440 }, base: validStep2p0, patch: (d) => { d.attrs['data-mic-light'] = 'off'; } },
  { label: 'step4 phase7 wrong silent count', rec: { step: 4, lang: 'en', view: 'desktop', width: 1440 }, base: validStep4p7, patch: (d) => { d.fields['data-a-silent'] = { key: '2', text: '2' }; } },
  { label: 'step4 phase7 wrong B device', rec: { step: 4, lang: 'en', view: 'desktop', width: 1440 }, base: validStep4p7, patch: (d) => { d.fields['data-b-device'] = { key: 'default', text: 'default' }; } },
  { label: 'step4 phase7 missing B box', rec: { step: 4, lang: 'en', view: 'desktop', width: 1440 }, base: validStep4p7, patch: (d) => { d.rects = d.rects.filter((r) => r.box !== 'b-3'); } },
  { label: 'step4 phase7 loses A chain text', rec: { step: 4, lang: 'en', view: 'desktop', width: 1440 }, base: validStep4p7, patch: (d) => { d.texts = d.texts.filter((t) => t.t !== '2 · default'); } },
  { label: 'step4 phase7 text overflow box', rec: { step: 4, lang: 'en', view: 'desktop', width: 1440 }, base: validStep4p7, patch: (d) => { d.texts.push({ t: 'overflowing label', x: 50, y: 170, w: 200, h: 12, size: 11 }); } },
];
for (const neg of negatives) {
  const rec = { ...neg.rec };
  const copy = JSON.parse(JSON.stringify(neg.base));
  neg.patch(copy);
  const before = report.failures.length;
  const issues = verify(rec, copy);
  report.negativeControls.push({ label: neg.label, caught: issues.length > 0, issues: issues.slice(0, 2) });
  if (!issues.length) report.failures.push({ ...rec, phase: copy.phase, issue: `negative control not caught: ${neg.label}` });
  report.checks++;
}

const browser = await launch({ port: 9344 });
try {
  const configs = [
    { view: 'desktop', lang: 'en', width: 1440, height: 900, mobile: false, shot: true },
    { view: 'desktop', lang: 'zh', width: 1440, height: 900, mobile: false, shot: true },
    { view: 'phone', lang: 'zh', width: 390, height: 844, mobile: true, shot: true },
    { view: 'phone', lang: 'en', width: 360, height: 844, mobile: true, shot: true },
    { view: 'phone', lang: 'en', width: 390, height: 844, mobile: true, shot: false },
    { view: 'phone', lang: 'en', width: 430, height: 844, mobile: true, shot: false },
    { view: 'phone', lang: 'zh', width: 360, height: 844, mobile: true, shot: false },
    { view: 'phone', lang: 'zh', width: 430, height: 844, mobile: true, shot: false },
  ];
  for (const cfg of configs) {
    const page = await browser.tab({ width: cfg.width, height: cfg.height, mobile: cfg.mobile });
    for (const step of [2, 4]) {
      const rec = { view: cfg.view, lang: cfg.lang, width: cfg.width, height: cfg.height, mobile: cfg.mobile, step, entry: 'direct' };
      const shots = cfg.shot ? (step === 2 ? [0, 3] : [0, 3, 4, 7]) : [];
      await capturePhases(page, rec, shots);
    }
    await page.close();
  }
  // previous entry full phase traces for desktop en/zh and zh phone390
  for (const cfg of configs.filter((c) => c.shot)) {
    const page = await browser.tab({ width: cfg.width, height: cfg.height, mobile: cfg.mobile });
    for (const step of [2, 4]) {
      const rec = { view: cfg.view, lang: cfg.lang, width: cfg.width, height: cfg.height, mobile: cfg.mobile, step, entry: 'previous' };
      await capturePhases(page, rec, []);
    }
    await page.close();
  }
  // reduced motion direct final+phase0 for en desktop and zh phone390
  for (const cfg of configs.filter((c) => c.shot).slice(0, 3)) {
    const page = await browser.tab({ width: cfg.width, height: cfg.height, mobile: cfg.mobile, reducedMotion: true });
    for (const step of [2, 4]) {
      const rec = { view: cfg.view, lang: cfg.lang, width: cfg.width, height: cfg.height, mobile: cfg.mobile, step, entry: 'reduced' };
      await capturePhases(page, rec, []);
    }
    await page.close();
  }
} finally {
  await browser.close();
}

// Cross-check phase sequences for the direct runs
for (const e of report.entries.filter((x) => x.entry === 'direct')) {
  if (e.step === 2) {
    const want = [['new', 'on'], ['ready', 'off'], ['ready', 'off'], ['ready', 'off']];
    for (let p = 0; p < 4; p++) {
      const v = e.phases.find((x) => x.phase === p)?.values;
      if (!v || v.engine !== want[p][0] || v.micLight !== want[p][1]) report.failures.push({ ...e, phase: p, issue: `sequence step2 ${JSON.stringify(v)}` });
    }
  } else {
    const wantSil = ['0', '1', '2', '3', '3', '3', '3', '3'];
    const wantAIn = ['usb', 'usb', 'default', 'end', 'end', 'end', 'end', 'end'];
    const wantAOut = ['recording', 'rebuild1', 'rebuild2', 'end', 'end', 'end', 'end', 'end'];
    const wantLost = ['-1', '-1', '-1', '-1', '0', '1', '2', '3'];
    for (let p = 0; p < 8; p++) {
      const v = e.phases.find((x) => x.phase === p)?.values;
      if (!v || v.silent !== wantSil[p] || v.aInput !== wantAIn[p] || v.aOutcome !== wantAOut[p] || v.lostStage !== wantLost[p]) {
        report.failures.push({ ...e, phase: p, issue: `sequence step4 ${JSON.stringify(v)}` });
      }
    }
  }
}

const summary = {
  base, checks: report.checks, states: report.states,
  minFont: report.minFont,
  maxPhoneControlsBottom: report.maxPhoneControlsBottom,
  entryCount: report.entries.length,
  shotCount: report.shots.length,
  negativeAllCaught: report.negativeControls.every((n) => n.caught),
  negativeControls: report.negativeControls,
  failureCount: report.failures.length,
  failures: report.failures.slice(0, 80),
};
writeFileSync(new URL('report.json', OUT), JSON.stringify({ ...summary, ...report, summary, failures: report.failures }, null, 2));
console.log(JSON.stringify(summary, null, 2));
process.exit(report.failures.length || !summary.negativeAllCaught ? 1 : 0);
