// Voxt Ch.34 microphone-inputs audit (Voxt-223):
// Step 1 order/fallback and first-audio timing, Step 2 recording vs after-stop input state,
// Step 3 Bluetooth hold before/after, and Step 4 Run A silentEngines 0->1->2->3 plus
// Run B USB->next->default->deviceLost across phases, languages, desktop and phone widths,
// direct and previous entries, and reduced motion.
// usage: node .bot/out/microphone-inputs-audit.mjs [baseUrl]
import { mkdirSync, writeFileSync } from 'node:fs';
import { launch, sleep } from '../../scripts/lib/browser.mjs';

const base = (process.argv[2] ?? 'http://127.0.0.1:4377/learning-sglang').replace(/\/$/, '');
const url = (step) => `${base}/voxt/ch/microphone-inputs/?step=${step}`;
const OUT = new URL('./microphone-inputs-audit/', import.meta.url);
mkdirSync(OUT, { recursive: true });
const PHASES = { 1: 3, 2: 4, 3: 4, 4: 8 };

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
  for (const a of ['data-chosen', 'data-first-audio', 'data-engine', 'data-mic-light', 'data-hold', 'data-claim', 'data-silent', 'data-lost', 'data-lost-stage']) attrs[a] = svg.getAttribute(a) ?? '';
  const marks = {
    chosenCard: !!svg.querySelector('[data-chosen-card]'),
    chosenMark: !!svg.querySelector('[data-chosen-mark]'),
    firstAudioDot: !!svg.querySelector('[data-first-audio-dot]'),
    withoutVoice: !!svg.querySelector('[data-without-voice]'),
    withoutSpeech: !!svg.querySelector('[data-without-speech]'),
    zeros: svg.querySelector('[data-zeros]')?.getAttribute('data-zeros') ?? null,
    holdBar: svg.querySelector('[data-hold-bar]')?.getAttribute('data-hold-bar') ?? null,
    nextRec: svg.querySelector('[data-next-rec]') ? 'yes' : null,
  };
  const fields = {};
  for (const key of ['data-a-silent', 'data-a-input', 'data-a-outcome', 'data-b-device', 'data-b-try', 'data-b-result']) {
    const el = svg.querySelector('[' + key + ']');
    fields[key] = el && shown(el) ? { key: el.getAttribute(key), text: el.textContent.trim().replace(/\\s+/g, ' ') } : null;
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
    attrs, fields, marks, texts, rects,
    svg: r(svg),
    caption: cap ? r(cap) : null,
    captionText: cap ? cap.textContent.replace(/\\s+/g, ' ').trim() : '',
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
const snapshots = {};

const A_INPUT = ['usb', 'usb', 'default', 'end'];
const A_OUTCOME = ['recording', 'rebuild1', 'rebuild2', 'end'];
const B_DEVICE = ['usb-gone', 'next', 'default', 'end'];
const B_TRY = ['next', 'next', 'default', 'none'];
const B_RESULT = ['restart', 'no-start', 'no-start', 'deviceLost'];
const CAPTIONS = {
  1: {
    en: 'The helper tries your order and stops at the first that starts. If none starts, it tries the default; words wait for the first audio.',
    zh: 'helper 按你排的顺序试麦克风，第一个起得来的就停下。都起不来才试默认；第一段声音到达前，你说的话不会被听见。',
  },
  2: {
    en: 'While recording, the input is open and the microphone light is on. A stop closes the input but keeps its engine ready; the next recording reuses it.',
    zh: '录音时输入开着，麦克风灯亮着。停下只关输入，引擎留着准备，下次录音直接复用它。',
  },
  3: {
    en: 'A stop can hold a Bluetooth input at 44.1 kHz or more. A recording within that hold avoids about 500 ms of zeros.',
    zh: '停下以后，44.1 kHz 以上的蓝牙输入可以开着，但关掉声音。保持期内的下一次录音，开头不会有约 500 毫秒的零。',
  },
  4: {
    en: 'If input goes silent, a watchdog rebuilds it; the third silence ends the recording. A lost device tries the next input, then the default, else ends.',
    zh: '输入没声音时看门狗重建；第三次没声音就结束录音。设备消失就试下一个输入，再试默认，都不行就结束。',
  },
};
const FIELD_TEXT = {
  en: {
    aSilent: ['0', '1', '2', '3'],
    aInput: { usb: 'USB', default: 'default', end: '—' },
    aOutcome: { recording: 'recording', rebuild1: 'rebuild #1', rebuild2: 'rebuild #2', end: 'end' },
    bDevice: { 'usb-gone': 'USB gone', next: 'AirPods', default: 'default', end: '—' },
    bTry: { next: 'next in list', default: 'default input', none: 'none left' },
    bResult: { restart: 'restart', 'no-start': 'did not start', deviceLost: 'end: deviceLost' },
  },
  zh: {
    aSilent: ['0', '1', '2', '3'],
    aInput: { usb: 'USB', default: '默认', end: '—' },
    aOutcome: { recording: '录音', rebuild1: '重建 1', rebuild2: '重建 2', end: '结束' },
    bDevice: { 'usb-gone': 'USB 没了', next: 'AirPods', default: '默认', end: '—' },
    bTry: { next: '列表里下一个', default: '默认输入', none: '没有输入了' },
    bResult: { restart: '重新开始', 'no-start': '没起来', deviceLost: '结束：deviceLost' },
  },
};
const BOX_LABELS = {
  en: {
    'a-0': ['0 · USB', 'recording'],
    'a-1': ['1 · USB', 'rebuild #1'],
    'a-2': ['2 · default', 'rebuild #2'],
    'a-3': ['3 · —', 'end'],
    'b-0': ['USB', 'went away'],
    'b-1': ['next', 'AirPods ✗'],
    'b-2': ['default', '✗ no start'],
    'b-3': ['deviceLost', 'end'],
  },
  zh: {
    'a-0': ['0 · USB', '录音'],
    'a-1': ['1 · USB', '重建 1'],
    'a-2': ['2 · 默认', '重建 2'],
    'a-3': ['3 · —', '结束'],
    'b-0': ['USB', '被拔掉'],
    'b-1': ['下一个', 'AirPods 失败'],
    'b-2': ['默认', '没起来'],
    'b-3': ['deviceLost', '结束'],
  },
};

const expectedState = (step, phase) => {
  if (step === 1) {
    return { chosen: phase >= 1 ? 'usb' : '', firstAudio: phase >= 2 ? 'in' : 'wait' };
  }
  if (step === 2) {
    return { engine: phase === 0 ? 'new' : 'ready', micLight: phase === 0 ? 'on' : 'off' };
  }
  if (step === 3) {
    return { hold: phase >= 2 ? 'on' : 'off', claim: phase >= 3 ? 'yes' : 'no' };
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
  const ok = (cond, msg) => { report.checks++; if (!cond) issues.push(msg); };
  const step = rec.step;
  const phase = data.phase;
  const lang = rec.lang;
  const W = data.vb.w, H = data.vb.h;
  const allText = data.texts.map((x) => x.t).join('\n');
  const has = (s) => allText.includes(s);
  const hasLine = (s) => data.texts.some((x) => x.t === s);
  const tol = 1.2;

  ok(data.step === step - 1, `wrong animation step ${data.step}, wanted ${step - 1}`);
  ok(data.phase === phase, `phase changed during read: ${data.phase} vs ${phase}`);
  ok(data.finalPhase === PHASES[step] - 1, `final phase ${data.finalPhase}, want ${PHASES[step] - 1}`);
  ok(!data.counter || data.counter.startsWith(String(step).padStart(2, '0')), `counter ${data.counter}`);
  ok(data.captionText === CAPTIONS[step][lang], `caption text ${JSON.stringify(data.captionText)} != ${JSON.stringify(CAPTIONS[step][lang])}`);

  for (const t of data.texts) {
    ok(!(t.x < -tol || t.y < -tol || t.x + t.w > W + tol || t.y + t.h > H + tol),
      `svg text out of viewBox: ${JSON.stringify({ t: t.t.slice(0, 70), box: [t.x, t.y, t.w, t.h], vb: [W, H] })}`);
    if (!report.minFont || t.size < report.minFont.size) report.minFont = { size: t.size, text: t.t.slice(0, 50), step, lang, view: rec.view, width: rec.width, phase };
    ok(t.size + 0.05 >= 10, `svg font below 10 CSS px: ${JSON.stringify({ size: t.size, t: t.t.slice(0, 50) })}`);
  }
  const overlaps = [];
  for (let i = 0; i < data.texts.length; i++) {
    for (let j = i + 1; j < data.texts.length; j++) {
      const a = data.texts[i], b = data.texts[j];
      const ox = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
      const oy = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
      if (ox > 1 && oy > 1) overlaps.push(JSON.stringify([a.t.slice(0, 40), b.t.slice(0, 40), +ox.toFixed(1), +oy.toFixed(1)]));
    }
  }
  ok(overlaps.length === 0, `text overlap: ${overlaps.join(' | ')}`);
  // own-container containment for cards and trail boxes
  for (const rect of data.rects) {
    if (!rect.card && !rect.box) continue;
    for (const t of data.texts) {
      const cx = t.x + t.w / 2, cy = t.y + t.h / 2;
      if (cx > rect.x && cx < rect.x + rect.w && cy > rect.y && cy < rect.y + rect.h) {
        ok(!(t.x < rect.x - tol || t.x + t.w > rect.x + rect.w + tol || t.y < rect.y - tol || t.y + t.h > rect.y + rect.h + tol),
          `${rect.box ? 'box' : 'card'} text overflow: ${JSON.stringify({ rect: rect.box || rect.card, t: t.t.slice(0, 60), textBox: [t.x, t.y, t.w, t.h], rectBox: [rect.x, rect.y, rect.w, rect.h] })}`);
      }
    }
  }
  ok(!data.captionClipped, 'caption clipped');
  ok(data.pageOverflow <= 1, `page overflows sideways by ${data.pageOverflow}`);
  if (rec.view !== 'desktop') {
    if (data.controls) {
      report.maxPhoneControlsBottom = Math.max(report.maxPhoneControlsBottom, data.controls.bottom);
      ok(data.controls.bottom <= 844, `phone controls bottom ${data.controls.bottom} > 844`);
    }
    if (data.caption) ok(data.caption.top >= data.svg.bottom - 2, `caption top ${data.caption.top} above svg bottom ${data.svg.bottom}`);
  }

  const want = expectedState(step, phase);
  if (step === 1) {
    ok(data.attrs['data-chosen'] === want.chosen, `data-chosen ${data.attrs['data-chosen']} != ${JSON.stringify(want.chosen)}`);
    ok(data.attrs['data-first-audio'] === want.firstAudio, `data-first-audio ${data.attrs['data-first-audio']} != ${want.firstAudio}`);
    ok(data.marks.chosenCard === (phase >= 1), `chosen card at phase ${phase}: ${data.marks.chosenCard}`);
    ok(data.marks.chosenMark === (phase >= 1), `chosen mark at phase ${phase}: ${data.marks.chosenMark}`);
    ok(data.marks.firstAudioDot === (phase >= 2), `first-audio dot at phase ${phase}: ${data.marks.firstAudioDot}`);
    const L1 = lang === 'zh'
      ? { title: '用哪个麦克风？', sub: '第一个起得来的就是选中的 · 按顺序试，默认最后', tryLabel: '按这个顺序试', last: '3 默认输入（最后）', chosen: '选中的输入', fallback: '回退：没有 · 你排的第一个', starting: '正在启动…', started: '开始：第一段声音', timeline: '请求 → 第一段声音', tag: '第一段声音' }
      : { title: 'WHICH MICROPHONE?', sub: 'first input that starts = chosen · order, default last', tryLabel: 'TRY IN THIS ORDER', last: '3 default input (last)', chosen: 'CHOSEN INPUT', fallback: 'fellBack: no · your first choice', starting: 'starting…', started: 'started: first audio', timeline: 'REQUEST → FIRST AUDIO', tag: 'first audio' };
    ok(hasLine(L1.title), `step1 missing title ${L1.title}`);
    ok(hasLine(L1.sub), `step1 missing subtitle ${L1.sub}`);
    ok(hasLine(L1.tryLabel), `step1 missing order label ${L1.tryLabel}`);
    ok(hasLine('1 USB microphone'), 'step1 missing 1 USB microphone');
    ok(hasLine('2 AirPods'), 'step1 missing 2 AirPods');
    ok(hasLine(L1.last), `step1 missing ${L1.last}`);
    ok(hasLine(L1.chosen) === (phase >= 1), `step1 chosen label at phase ${phase}`);
    ok(hasLine(L1.fallback) === (phase >= 1), `step1 fallback line at phase ${phase}`);
    ok(hasLine(L1.starting) === (phase === 1), `step1 starting line at phase ${phase}`);
    ok(hasLine(L1.started) === (phase >= 2), `step1 started line at phase ${phase}`);
    ok(hasLine(L1.timeline), `step1 missing timeline label ${L1.timeline}`);
    ok(hasLine('t = 0'), 'step1 missing t = 0');
    ok(hasLine(L1.tag) === (phase >= 2), `step1 first-audio tag at phase ${phase}`);
    ok(data.texts.some((x) => x.t.includes('200–400 ms')) === (phase >= 2), `step1 200-400 ms line at phase ${phase}`);
    ok(data.texts.some((x) => x.t.includes(lang === 'zh' ? '听见说话' : 'words heard')) === (phase >= 2), `step1 words-heard line at phase ${phase}`);
    ok(has('slow start past 400 ms') || has('超过 400 毫秒'), 'step1 slow-start footnote missing');
    ok(has('Starting the microphone…') || has('正在启动麦克风…'), 'step1 slow-start overlay text missing');
    ok(has('5900 ms') || has('5900 毫秒'), 'step1 worst-start footnote missing');
    ok(/tries the microphones|按你排的顺序试麦克风/.test(data.aria), 'step1 aria missing try order');
    ok(/system default|系统默认/.test(data.aria), 'step1 aria missing default input');
    ok(!/IOProc|fast Bluetooth|快的蓝牙/.test(allText), 'step1 has unexplained jargon');
  } else if (step === 2) {
    ok(data.attrs['data-engine'] === want.engine, `engine ${data.attrs['data-engine']} != ${want.engine}`);
    ok(data.attrs['data-mic-light'] === want.micLight, `mic light ${data.attrs['data-mic-light']} != ${want.micLight}`);
    if (phase === 0) {
      const on = lang === 'zh'
        ? ['录音中', '引擎在录音', '输入开着 · 麦克风灯亮']
        : ['RECORDING', 'engine is recording', 'input open · mic light on'];
      const off = lang === 'zh'
        ? ['停下以后', '引擎停住并保持准备', '输入关闭 · 麦克风灯灭']
        : ['AFTER A STOP', 'engine stopped and prepared', 'input closed · mic light off'];
      for (const s of on) ok(hasLine(s), `phase 0 missing recording text: ${s}`);
      for (const s of off) ok(!hasLine(s), `phase 0 still shows stopped text: ${s}`);
    } else {
      const off = lang === 'zh'
        ? ['停下以后', '引擎停住并保持准备', '输入关闭 · 麦克风灯灭']
        : ['AFTER A STOP', 'engine stopped and prepared', 'input closed · mic light off'];
      const on = lang === 'zh'
        ? ['录音中', '引擎在录音', '输入开着 · 麦克风灯亮']
        : ['RECORDING', 'engine is recording', 'input open · mic light on'];
      for (const s of off) ok(hasLine(s), `phase ${phase} missing stopped text: ${s}`);
      for (const s of on) ok(!hasLine(s), `phase ${phase} still shows recording text: ${s}`);
    }
    if (phase >= 1) ok(has('280 ms'), `phase ${phase} missing 280 ms`);
    if (phase >= 3) ok(has('370–450 ms'), `phase ${phase} missing 370–450 ms`);
    ok(has('configuration change') || has('config change') || has('配置一变就丢掉'), 'missing configuration change note');
    if (lang === 'zh') {
      ok(/录音/.test(data.aria), 'step 2 aria missing recording state');
      ok(/输入开着/.test(data.aria), 'step 2 aria missing input open');
      ok(/输入关闭/.test(data.aria), 'step 2 aria missing input closed');
    } else {
      ok(/input is open/.test(data.aria), 'step 2 aria missing input open');
      ok(/input is closed/.test(data.aria), 'step 2 aria missing input closed');
      ok(/while a recording runs/i.test(data.aria), 'step 2 aria missing recording state');
    }
  } else if (step === 3) {
    ok(data.attrs['data-hold'] === want.hold, `data-hold ${data.attrs['data-hold']} != ${want.hold}`);
    ok(data.attrs['data-claim'] === want.claim, `data-claim ${data.attrs['data-claim']} != ${want.claim}`);
    const holdBarWant = phase >= 3 ? 'claimed' : phase >= 2 ? 'on' : 'off';
    ok(data.marks.holdBar === holdBarWant, `hold bar at phase ${phase}: ${data.marks.holdBar} != ${holdBarWant}`);
    ok(data.marks.zeros === (phase >= 1 ? 'yes' : 'no'), `zeros mark at phase ${phase}: ${data.marks.zeros}`);
    ok(data.marks.withoutVoice === (phase >= 1), `without-hold voice bar at phase ${phase}`);
    ok(data.marks.withoutSpeech === (phase >= 1), `without-hold speech bar at phase ${phase}`);
    ok(data.marks.nextRec === (phase >= 3 ? 'yes' : null), `with-hold next recording bar at phase ${phase}: ${data.marks.nextRec}`);
    const titleOk = lang === 'zh'
      ? (hasLine('让 AIRPODS 保持醒着') || hasLine('让蓝牙输入保持醒着'))
      : (hasLine('KEEP AIRPODS AWAKE') || hasLine('KEEP THE BLUETOOTH INPUT AWAKE'));
    ok(titleOk, 'step3 missing title');
    const subWant = phase >= 3
      ? (lang === 'zh' ? '录音开始了 · 直接读输入' : 'recording started · reads input directly')
      : (lang === 'zh' ? '听写保持 20 秒 · 声音关掉' : 'hold 20 s for a dictation · sound off');
    ok(hasLine(subWant), `step3 subtitle at phase ${phase}: want ${subWant}`);
    ok(hasLine(lang === 'zh' ? '没有保持 · AIRPODS PRO' : 'WITHOUT HOLD · AIRPODS PRO'), 'step3 missing without-hold label');
    ok(data.texts.some((x) => x.t.includes(lang === 'zh' ? '隔 5 或 15 秒再录' : 'next recording 5 or 15 s later')), 'step3 missing without-hold timing');
    ok(data.texts.some((x) => x.t.includes(lang === 'zh' ? '零 = 没有声音（零样本）' : 'zeros = silence (zero samples)')), 'step3 missing visible zeros gloss at phase ' + phase);
    ok(data.texts.some((x) => x.t.includes(lang === 'zh' ? '约 500 毫秒零' : 'about 500 ms')) === (phase >= 1), `step3 without-hold annotation at phase ${phase}`);
    ok(data.texts.some((x) => x.t.includes(lang === 'zh' ? '100 毫秒说话' : '100 ms voice')) === (phase >= 1), `step3 without-hold voice label at phase ${phase}`);
    ok(!data.texts.some((x) => x.t.includes('500 ms zeros') && !x.t.includes('about 500 ms')), `step3 exact 500 ms wording at phase ${phase}`);
    ok(!data.texts.some((x) => (x.t.includes('500 毫秒的零') && !x.t.includes('约 500 毫秒的零')) || (x.t.includes('500 毫秒零') && !x.t.includes('约 500 毫秒零'))), `step3 exact 500 ms wording at phase ${phase}`);
    ok(hasLine(lang === 'zh' ? '有保持 · 蓝牙 ≥ 44.1 kHz' : 'WITH HOLD · BLUETOOTH ≥ 44.1 kHz'), 'step3 missing with-hold label');
    const holdDef = lang === 'zh' ? '保持 = 输入开着，声音关掉' : 'hold = input stays on, sound off';
    const claimDef = lang === 'zh' ? '录音接过保持 → 声音打开，麦克风在用' : 'recording claims hold → sound on, mic in use';
    ok(hasLine(holdDef) === (phase < 3), `step3 hold definition at phase ${phase}`);
    ok(hasLine(claimDef) === (phase === 3), `step3 claim definition at phase ${phase}`);
    ok(data.texts.some((x) => x.t.includes(lang === 'zh' ? '听写要 20 秒' : 'dictation asks 20 s')) === (phase >= 2), `step3 hold duration line at phase ${phase}`);
    const holdStatus = lang === 'zh' ? '设备继续跑 · 不读声音 · 麦克风没在用' : 'device running · no audio read · mic not in use';
    const recStatus = lang === 'zh' ? '直接读输入 · 不用起引擎' : 'reads input directly · no engine starts';
    ok(hasLine(holdStatus) === (phase === 2), `step3 hold-only status at phase ${phase}`);
    ok(hasLine(recStatus) === (phase === 3), `step3 recording status at phase ${phase}`);
    ok(data.texts.some((x) => x.t.includes(lang === 'zh' ? '声音关掉' : 'sound off')) === (phase < 3), `step3 sound-off wording at phase ${phase}`);
    const hasNoRead = data.texts.some((x) => x.t.includes(lang === 'zh' ? '不读声音' : 'no audio read'));
    const hasRecVoice = data.texts.some((x) => x.t.includes(lang === 'zh' ? '开头就是说话' : 'voice from start'));
    ok(!(hasNoRead && hasRecVoice), `step3 contradiction: recording voice plus no audio read at phase ${phase}`);
    ok(!hasLine(lang === 'zh' ? '保持结束' : 'hold ended'), `step3 claims hold ended while recording at phase ${phase}`);
    ok(data.texts.some((x) => x.t.includes(lang === 'zh' ? '开头就是说话' : 'voice from start')) === (phase >= 3), `step3 with-hold annotation at phase ${phase}`);
    ok(data.texts.some((x) => x.t.includes(lang === 'zh' ? '没有零' : 'no zeros')) === (phase >= 3), `step3 no-zeros annotation at phase ${phase}`);
    ok(has('44.1 kHz') && has('44,100'), 'step3 missing 44.1 kHz or 44,100 sample-rate gloss');
    ok(data.texts.some((x) => x.t.includes(lang === 'zh' ? '时间到' : 'time runs out')), 'step3 missing hold-ends rule');
    ok(/44\.1 kHz/.test(data.aria), 'step3 aria missing 44.1 kHz');
    ok(/20 second|20 秒/.test(data.aria) && /15 second|15 秒/.test(data.aria), 'step3 aria missing 20 s / 15 s');
    ok(/about 500 milliseconds|约 500 毫秒/.test(data.aria), 'step3 aria missing about 500 ms');
    ok(/silence, zero samples|没有声音，零样本/.test(data.aria), 'step3 aria missing zero-samples gloss');
    ok(/claims the hold|接过保持/.test(data.aria) && /microphone in use|麦克风在用/.test(data.aria), 'step3 aria missing claim/mic-in-use');
    ok(/no engine|不用起引擎/.test(data.aria), 'step3 aria missing no-engine');
    ok(!/IOProc|fast Bluetooth|快的蓝牙|streams off/i.test(allText), 'step3 has unexplained jargon on stage');
    ok(!/IOProc/.test(data.aria), 'step3 aria has IOProc');
  } else {
    const ft = FIELD_TEXT[lang];
    ok(data.attrs['data-silent'] === want.silent, `data-silent ${data.attrs['data-silent']} != ${want.silent}`);
    ok(data.attrs['data-lost-stage'] === want.lostStage, `data-lost-stage ${data.attrs['data-lost-stage']} != ${want.lostStage}`);
    ok(data.attrs['data-lost'] === want.lost, `data-lost ${data.attrs['data-lost']} != ${want.lost}`);
    ok(data.fields['data-a-silent'] && data.fields['data-a-silent'].key === want.silent, `a-silent field key ${JSON.stringify(data.fields['data-a-silent'])} != ${want.silent}`);
    ok(data.fields['data-a-silent'] && data.fields['data-a-silent'].text === ft.aSilent[Number(want.silent)], `a-silent visible text ${JSON.stringify(data.fields['data-a-silent']?.text)} != ${ft.aSilent[Number(want.silent)]}`);
    ok(data.fields['data-a-input'] && data.fields['data-a-input'].key === want.aInput, `a-input field key ${JSON.stringify(data.fields['data-a-input'])} != ${want.aInput}`);
    ok(data.fields['data-a-input'] && data.fields['data-a-input'].text === ft.aInput[want.aInput], `a-input visible text ${JSON.stringify(data.fields['data-a-input']?.text)} != ${ft.aInput[want.aInput]}`);
    ok(data.fields['data-a-outcome'] && data.fields['data-a-outcome'].key === want.aOutcome, `a-outcome field key ${JSON.stringify(data.fields['data-a-outcome'])} != ${want.aOutcome}`);
    ok(data.fields['data-a-outcome'] && data.fields['data-a-outcome'].text === ft.aOutcome[want.aOutcome], `a-outcome visible text ${JSON.stringify(data.fields['data-a-outcome']?.text)} != ${ft.aOutcome[want.aOutcome]}`);

    const boxes = data.rects.filter((r) => r.box);
    const boxTexts = (box) => data.texts
      .filter((t) => { const cx = t.x + t.w / 2, cy = t.y + t.h / 2; return cx > box.x && cx < box.x + box.w && cy > box.y && cy < box.y + box.h; })
      .sort((a, b) => a.y - b.y || a.x - b.x)
      .map((t) => t.t);
    const checkBox = (id) => {
      const rect = boxes.find((r) => r.box === id);
      ok(!!rect, `missing box ${id}`);
      if (!rect) return;
      const labels = boxTexts(rect);
      const exp = BOX_LABELS[lang][id];
      ok(labels.length === 2 && labels[0] === exp[0] && labels[1] === exp[1], `box ${id} labels ${JSON.stringify(labels)} != ${JSON.stringify(exp)}`);
    };

    const aBoxes = boxes.filter((r) => r.box.startsWith('a-'));
    const aWant = Math.min(phase, 3) + 1;
    ok(aBoxes.length === aWant, `A boxes ${aBoxes.length} != ${aWant}`);
    for (let i = 0; i < aWant; i++) checkBox(`a-${i}`);
    const aActiveWant = phase <= 3 ? `a-${phase}` : null;
    if (aActiveWant) {
      const active = aBoxes.filter((r) => r.active === 'yes');
      ok(active.length === 1 && active[0].box === aActiveWant, `A active ${JSON.stringify(active.map((r) => r.box))} != ${aActiveWant}`);
    } else {
      ok(!aBoxes.some((r) => r.active === 'yes'), 'A still highlights a box during Run B');
    }
    if (phase <= 3) {
      ok(!(data.fields['data-b-device'] || data.fields['data-b-try'] || data.fields['data-b-result']), 'Run B fields visible before Run B starts');
      ok(!boxes.some((r) => r.box.startsWith('b-')), 'Run B box visible before Run B starts');
      ok(has('a separate recording starts next') || has('下一场演另一段录音'), 'Run B placeholder missing');
    } else {
      const bIndex = want.bIndex;
      ok(data.fields['data-b-device'] && data.fields['data-b-device'].key === B_DEVICE[bIndex], `b-device field key ${JSON.stringify(data.fields['data-b-device'])} != ${B_DEVICE[bIndex]}`);
      ok(data.fields['data-b-device'] && data.fields['data-b-device'].text === ft.bDevice[B_DEVICE[bIndex]], `b-device visible text ${JSON.stringify(data.fields['data-b-device']?.text)} != ${ft.bDevice[B_DEVICE[bIndex]]}`);
      ok(data.fields['data-b-try'] && data.fields['data-b-try'].key === B_TRY[bIndex], `b-try field key ${JSON.stringify(data.fields['data-b-try'])} != ${B_TRY[bIndex]}`);
      ok(data.fields['data-b-try'] && data.fields['data-b-try'].text === ft.bTry[B_TRY[bIndex]], `b-try visible text ${JSON.stringify(data.fields['data-b-try']?.text)} != ${ft.bTry[B_TRY[bIndex]]}`);
      ok(data.fields['data-b-result'] && data.fields['data-b-result'].key === B_RESULT[bIndex], `b-result field key ${JSON.stringify(data.fields['data-b-result'])} != ${B_RESULT[bIndex]}`);
      ok(data.fields['data-b-result'] && data.fields['data-b-result'].text === ft.bResult[B_RESULT[bIndex]], `b-result visible text ${JSON.stringify(data.fields['data-b-result']?.text)} != ${ft.bResult[B_RESULT[bIndex]]}`);
      const bBoxes = boxes.filter((r) => r.box.startsWith('b-'));
      ok(bBoxes.length === bIndex + 1, `B boxes ${bBoxes.length} != ${bIndex + 1}`);
      for (let i = 0; i <= bIndex; i++) checkBox(`b-${i}`);
      const bActive = bBoxes.filter((r) => r.active === 'yes');
      ok(bActive.length === 1 && bActive[0].box === `b-${bIndex}`, `B active ${JSON.stringify(bActive.map((r) => r.box))} != b-${bIndex}`);
    }
    if (phase >= 3) {
      const reason = rec.view === 'desktop'
        ? (lang === 'zh' ? '结束：始终没声音是 device_unavailable，否则 noCallback' : 'end: device_unavailable if no audio ever came, else noCallback')
        : (lang === 'zh' ? '始终没声音：device_unavailable · 否则：noCallback' : 'no audio ever: device_unavailable · else: noCallback');
      ok(hasLine(reason), `missing exact end reason line: ${reason}`);
    } else {
      ok(hasLine(lang === 'zh' ? '收到声音 → silentEngines = 0' : 'audio arrives → silentEngines = 0'), 'missing exact reset rule line');
    }
    ok(/silentEngines/.test(data.aria), 'step 4 aria missing silentEngines');
    ok(/deviceLost/.test(data.aria), 'step 4 aria missing deviceLost');
    ok(/Run A|A 段/.test(data.aria), 'step 4 aria missing Run A');
    ok(/Run B|B 段/.test(data.aria), 'step 4 aria missing Run B');
  }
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
        if (rec.view === 'desktop' && rec.lang === 'en' && rec.entry === 'direct' && ((n === 2 && data.phase === 0) || (n === 4 && data.phase === 7) || (n === 1 && (data.phase === 1 || data.phase === 2)) || (n === 3 && (data.phase === 2 || data.phase === 3)))) {
          snapshots[`s${n}p${data.phase}`] = JSON.parse(JSON.stringify(d2));
        }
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
        chosen: v.state.attrs['data-chosen'], firstAudio: v.state.attrs['data-first-audio'],
        engine: v.state.attrs['data-engine'], micLight: v.state.attrs['data-mic-light'],
        hold: v.state.attrs['data-hold'], claim: v.state.attrs['data-claim'],
        zeros: v.state.marks.zeros, holdBar: v.state.marks.holdBar, nextRec: v.state.marks.nextRec,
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
    for (const step of [1, 2, 3, 4]) {
      const rec = { view: cfg.view, lang: cfg.lang, width: cfg.width, height: cfg.height, mobile: cfg.mobile, step, entry: 'direct' };
      const shots = cfg.shot ? (step === 1 ? [1, 2] : step === 2 ? [0, 3] : step === 3 ? [1, 2, 3, 4] : [0, 3, 4, 7]) : [];
      await capturePhases(page, rec, shots);
    }
    await page.close();
  }
  // previous entry full phase traces for desktop en/zh and zh phone390
  for (const cfg of configs.filter((c) => c.shot)) {
    const page = await browser.tab({ width: cfg.width, height: cfg.height, mobile: cfg.mobile });
    for (const step of [2, 3, 4]) {
      const rec = { view: cfg.view, lang: cfg.lang, width: cfg.width, height: cfg.height, mobile: cfg.mobile, step, entry: 'previous' };
      await capturePhases(page, rec, []);
    }
    await page.close();
  }
  // reduced motion direct final+phase0 for en desktop and zh phone390
  for (const cfg of configs.filter((c) => c.shot).slice(0, 3)) {
    const page = await browser.tab({ width: cfg.width, height: cfg.height, mobile: cfg.mobile, reducedMotion: true });
    for (const step of [1, 2, 3, 4]) {
      const rec = { view: cfg.view, lang: cfg.lang, width: cfg.width, height: cfg.height, mobile: cfg.mobile, step, entry: 'reduced' };
      await capturePhases(page, rec, []);
    }
    await page.close();
  }
  // DOM-driven visible-text and hidden-field negative controls (run through real DOM and EXTRACT).
  const prepareFrozenPage = async ({ step, lang, width, height, mobile, targetPhase }) => {
    const page = await browser.tab({ width, height, mobile });
    await page.preload(`(() => { const orig = window.setTimeout; window.setTimeout = function(fn, ms, ...args) { return orig.call(window, () => { if (window.__freezeTimers) return; fn(...args); }, ms); }; })();`);
    const u = `${base}/voxt/ch/microphone-inputs/?step=${step}`;
    await page.goto(u);
    await page.evaluate(`localStorage.setItem('lang','${lang}')`);
    await page.goto(u);
    const stepIndex = step - 1;
    const start = Date.now();
    let meta = null;
    while (Date.now() - start < 25000) {
      meta = await page.evaluate(`(() => { const f = document.querySelector('figure.viz'); return f ? { step: +f.dataset.animationStep, phase: +f.dataset.animationPhase } : null; })()`);
      if (meta && meta.step === stepIndex && meta.phase === targetPhase) break;
      await sleep(30);
    }
    if (!meta || meta.step !== stepIndex || meta.phase !== targetPhase) throw new Error(`control page did not reach step ${step} phase ${targetPhase}: ${JSON.stringify(meta)}`);
    await page.evaluate(`window.__freezeTimers = true`);
    return page;
  };
  const runDomControl = async (page, rec, label, mutate, undo, opts = {}) => {
    await page.evaluate(mutate);
    const data = await page.evaluate(EXTRACT);
    const issues = verify(rec, data);
    await page.evaluate(undo);
    const caught = issues.length > 0 && (!opts.require || opts.require(data));
    report.negativeControls.push({ label, caught, issues: issues.slice(0, 3), ...(opts.note ? { note: opts.note } : {}) });
    if (!caught) report.failures.push({ ...rec, phase: data.phase, issue: `negative control not caught: ${label}` });
    return { data, issues };
  };

  const ctrlDesktop = await prepareFrozenPage({ step: 4, lang: 'en', width: 1440, height: 900, mobile: false, targetPhase: 7 });
  const rec4en = { step: 4, lang: 'en', view: 'desktop', width: 1440 };
  const baseIssues = verify(rec4en, await ctrlDesktop.evaluate(EXTRACT));
  if (baseIssues.length) report.failures.push({ ...rec4en, phase: 7, issue: `DOM control baseline invalid: ${baseIssues[0]}` });

  await runDomControl(ctrlDesktop, rec4en,
    'DOM visible Run A count text changed to 2 while data-a-silent stays 3',
    `(() => { const el = document.querySelector('[data-a-silent]'); window.__negOld = el.textContent; el.textContent = '2'; })()`,
    `(() => { const el = document.querySelector('[data-a-silent]'); if (el.getAttribute('data-a-silent') !== '3') throw new Error('metadata changed'); el.textContent = window.__negOld; })()`);
  await runDomControl(ctrlDesktop, rec4en,
    'DOM visible Run A input text changed to USB while data-a-input stays end',
    `(() => { const el = document.querySelector('[data-a-input]'); window.__negOld = el.textContent; el.textContent = 'USB'; })()`,
    `(() => { const el = document.querySelector('[data-a-input]'); if (el.getAttribute('data-a-input') !== 'end') throw new Error('metadata changed'); el.textContent = window.__negOld; })()`);
  await runDomControl(ctrlDesktop, rec4en,
    'DOM visible Run B default box top changed to WRONG',
    `(() => { const svg = document.querySelector('.viz svg'); const box = svg.querySelector('[data-box="b-2"]').getBBox(); const el = [...svg.querySelectorAll('text')].find((t) => { const b = t.getBBox(); const cx = b.x + b.width / 2, cy = b.y + b.height / 2; return t.textContent.trim() === 'default' && cx > box.x && cx < box.x + box.width && cy > box.y && cy < box.y + box.height; }); if (!el) throw new Error('default box text not found'); window.__negOld = el.textContent; el.textContent = 'WRONG'; })()`,
    `(() => { const svg = document.querySelector('.viz svg'); const box = svg.querySelector('[data-box="b-2"]').getBBox(); const el = [...svg.querySelectorAll('text')].find((t) => { const b = t.getBBox(); const cx = b.x + b.width / 2, cy = b.y + b.height / 2; return t.textContent.trim() === 'WRONG' && cx > box.x && cx < box.x + box.width && cy > box.y && cy < box.y + box.height; }); if (!el) throw new Error('WRONG box text not found for undo'); el.textContent = window.__negOld; })()`);
  await runDomControl(ctrlDesktop, rec4en,
    'DOM hidden field [data-a-silent] display:none is omitted by EXTRACT',
    `(() => { const el = document.querySelector('[data-a-silent]'); window.__negOldDisplay = el.style.display; el.style.display = 'none'; })()`,
    `(() => { const el = document.querySelector('[data-a-silent]'); el.style.display = window.__negOldDisplay; })()`,
    { require: (d) => d.fields['data-a-silent'] === null, note: 'requires EXTRACT to return fields[data-a-silent] === null for the hidden node' });
  await ctrlDesktop.close();

  const ctrlPhone = await prepareFrozenPage({ step: 4, lang: 'zh', width: 390, height: 844, mobile: true, targetPhase: 7 });
  const rec4zhPhone = { step: 4, lang: 'zh', view: 'phone', width: 390 };
  const phoneBaseIssues = verify(rec4zhPhone, await ctrlPhone.evaluate(EXTRACT));
  if (phoneBaseIssues.length) report.failures.push({ ...rec4zhPhone, phase: 7, issue: `DOM phone control baseline invalid: ${phoneBaseIssues[0]}` });
  await runDomControl(ctrlPhone, rec4zhPhone,
    'DOM hidden phone tspan field [data-a-silent] display:none is omitted by EXTRACT',
    `(() => { const el = document.querySelector('[data-a-silent]'); window.__negOldDisplay = el.style.display; el.style.display = 'none'; })()`,
    `(() => { const el = document.querySelector('[data-a-silent]'); el.style.display = window.__negOldDisplay; })()`,
    { require: (d) => d.fields['data-a-silent'] === null, note: 'phone field is a <tspan>; requires EXTRACT to return null' });
  await ctrlPhone.close();

} finally {
  await browser.close();
}

// Negative controls built from real captured en-desktop snapshots; visible-only mutations do not touch metadata.
if (!snapshots.s2p0 || !snapshots.s4p7 || !snapshots.s1p1 || !snapshots.s1p2 || !snapshots.s3p2 || !snapshots.s3p3) {
  report.failures.push({ step: null, phase: null, issue: 'missing real snapshots for negative controls' });
} else {
  const rec2 = { step: 2, lang: 'en', view: 'desktop', width: 1440 };
  const rec4 = { step: 4, lang: 'en', view: 'desktop', width: 1440 };
  const negatives = [
    {
      label: 'step2 phase0 visible contradiction: adds input closed · mic light off',
      rec: rec2, base: snapshots.s2p0,
      patch: (d) => { d.texts.push({ t: 'input closed · mic light off', x: 48, y: 170, w: 130, h: 12, size: 11 }); },
    },
    {
      label: 'step2 phase0 mic light attr off',
      rec: rec2, base: snapshots.s2p0,
      patch: (d) => { d.attrs['data-mic-light'] = 'off'; },
    },
    {
      label: 'step4 phase7 metadata Run A count key changed to 2',
      rec: rec4, base: snapshots.s4p7,
      patch: (d) => { d.fields['data-a-silent'].key = '2'; },
    },
    {
      label: 'step4 phase7 metadata Run B device key changed to default',
      rec: rec4, base: snapshots.s4p7,
      patch: (d) => { d.fields['data-b-device'].key = 'default'; },
    },
    {
      label: 'step4 phase7 missing B box b-3',
      rec: rec4, base: snapshots.s4p7,
      patch: (d) => { d.rects = d.rects.filter((r) => r.box !== 'b-3'); },
    },
    {
      label: 'step4 phase7 loses A box label 2 · default',
      rec: rec4, base: snapshots.s4p7,
      patch: (d) => { d.texts = d.texts.filter((t) => t.t !== '2 · default'); },
    },
    {
      label: 'step4 phase7 text overflows box a-0',
      rec: rec4, base: snapshots.s4p7,
      patch: (d) => { d.texts.push({ t: 'overflowing label', x: 50, y: 170, w: 200, h: 12, size: 11 }); },
    },
    {
      label: 'step1 phase1 early started text before first audio',
      rec: { step: 1, lang: 'en', view: 'desktop', width: 1440 }, base: snapshots.s1p1,
      patch: (d) => { d.texts.push({ t: 'started: first audio', x: 382, y: 174, w: 100, h: 12, size: 11 }); },
    },
    {
      label: 'step1 phase1 chosen metadata dropped',
      rec: { step: 1, lang: 'en', view: 'desktop', width: 1440 }, base: snapshots.s1p1,
      patch: (d) => { d.attrs['data-chosen'] = ''; },
    },
    {
      label: 'step3 phase2 hold metadata off',
      rec: { step: 3, lang: 'en', view: 'desktop', width: 1440 }, base: snapshots.s3p2,
      patch: (d) => { d.attrs['data-hold'] = 'off'; },
    },
    {
      label: 'step3 phase2 hold status text removed',
      rec: { step: 3, lang: 'en', view: 'desktop', width: 1440 }, base: snapshots.s3p2,
      patch: (d) => { d.texts = d.texts.filter((t) => t.t !== 'device running · no audio read · mic not in use'); },
    },
    {
      label: 'step3 phase2 zeros mark off',
      rec: { step: 3, lang: 'en', view: 'desktop', width: 1440 }, base: snapshots.s3p2,
      patch: (d) => { d.marks.zeros = 'no'; },
    },
    {
      label: 'step3 phase3 recording voice plus no-audio-read status',
      rec: { step: 3, lang: 'en', view: 'desktop', width: 1440 }, base: snapshots.s3p3,
      patch: (d) => {
        d.texts = d.texts.map((t) => t.t === 'reads input directly · no engine starts' ? { ...t, t: 'device running · no audio read · mic not in use' } : t);
      },
    },
  ];
  for (const neg of negatives) {
    const copy = JSON.parse(JSON.stringify(neg.base));
    neg.patch(copy);
    const issues = verify(neg.rec, copy);
    report.negativeControls.push({ label: neg.label, caught: issues.length > 0, issues: issues.slice(0, 3) });
    if (!issues.length) report.failures.push({ ...neg.rec, phase: copy.phase, issue: `negative control not caught: ${neg.label}` });
  }
}

// Cross-check phase sequences for the direct runs
for (const e of report.entries.filter((x) => x.entry === 'direct')) {
  if (e.step === 1) {
    const wantChosen = ['', 'usb', 'usb'];
    const wantFirst = ['wait', 'wait', 'in'];
    for (let p = 0; p < 3; p++) {
      const v = e.phases.find((x) => x.phase === p)?.values;
      if (!v || v.chosen !== wantChosen[p] || v.firstAudio !== wantFirst[p]) report.failures.push({ ...e, phase: p, issue: `sequence step1 ${JSON.stringify(v)}` });
    }
  } else if (e.step === 2) {
    const want = [['new', 'on'], ['ready', 'off'], ['ready', 'off'], ['ready', 'off']];
    for (let p = 0; p < 4; p++) {
      const v = e.phases.find((x) => x.phase === p)?.values;
      if (!v || v.engine !== want[p][0] || v.micLight !== want[p][1]) report.failures.push({ ...e, phase: p, issue: `sequence step2 ${JSON.stringify(v)}` });
    }
  } else if (e.step === 3) {
    const wantHold = ['off', 'off', 'on', 'on'];
    const wantClaim = ['no', 'no', 'no', 'yes'];
    const wantZeros = ['no', 'yes', 'yes', 'yes'];
    const wantNext = [null, null, null, 'yes'];
    for (let p = 0; p < 4; p++) {
      const v = e.phases.find((x) => x.phase === p)?.values;
      if (!v || v.hold !== wantHold[p] || v.claim !== wantClaim[p] || v.zeros !== wantZeros[p] || v.nextRec !== wantNext[p]) {
        report.failures.push({ ...e, phase: p, issue: `sequence step3 ${JSON.stringify(v)}` });
      }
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
