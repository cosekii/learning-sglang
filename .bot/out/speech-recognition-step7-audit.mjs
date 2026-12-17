// Voxt Ch.4 speech-recognition-routes Step 7 audit (Voxt-224):
// one prompt pass checks guessed tokens: prompt pass -> ordered target picks ->
// matching prefix committed -> first miss trimmed -> target pick becomes next token.
// usage: node .bot/out/speech-recognition-step7-audit.mjs [baseUrl]
import { mkdirSync, writeFileSync } from 'node:fs';
import { launch, sleep } from '../../scripts/lib/browser.mjs';

const base = (process.argv[2] ?? 'http://127.0.0.1:4377/learning-sglang').replace(/\/$/, '');
const chunkUrl = `${base}/voxt/ch/speech-recognition-routes/`;
const urlFor = (step) => `${chunkUrl}?step=${step}`;
const OUT = new URL('./speech-recognition-step7-audit/', import.meta.url);
mkdirSync(OUT, { recursive: true });
const STEP = 7;
const IDX = 6;
const PHASES = 7;
const FINAL = 6;

const CAPTION = {
  en: 'The model checks all guesses in one pass. It keeps the matching start, drops the first miss, and continues from its own pick.',
  zh: '模型一遍核对所有猜测。留下对上的开头，丢掉第一个错字，从模型自选的字继续。',
};

const PHASE_LABEL = (p, phone, lang) => {
  const G = 3, A = 2, T = 1;
  const en = {
    0: phone ? `START · prompt + ${G} guesses` : `START · prompt + ${G} guesses · one forward pass next`,
    1: phone ? '1 · PROMPT PASS · read all at once' : `1 · PROMPT PASS · reads prompt + all ${G} guesses once`,
    2: phone ? '2 · CHECK 1 · Good = Good ✓ · commit 1' : '2 · CHECK 1 · Good = Good ✓ · commit Good · accepted_count = 1',
    3: phone ? '3 · CHECK 2 · morning = morning ✓ · commit 2' : `3 · CHECK 2 · morning = morning ✓ · commit morning · accepted_count = ${A}`,
    4: phone ? '4 · FIRST MISS · ! ≠ . ✗ · stop' : '4 · FIRST MISMATCH · ! ≠ . ✗ · stop comparing',
    5: phone ? `5 · TRIM ONLY · ${G} − ${A} = ${T} slot` : `5 · TRIM ONLY · drop unmatched suffix · ${G} − ${A} = ${T} slot`,
    6: phone ? `6 · NEXT = ! · without DFlash: plain decode` : `6 · NEXT TOKEN = target pick at accepted_count (${A}) → ! · without DFlash: plain decode continues`,
  };
  const zh = {
    0: phone ? `开始 · prompt + ${G} 个猜测` : `开始 · prompt + ${G} 个猜测 · 接下来一次前向`,
    1: phone ? '1 · PROMPT PASS · 一次读完' : `1 · PROMPT PASS · 一次读完 prompt 和 ${G} 个猜测`,
    2: phone ? '2 · 核对 1 · Good = Good ✓ · 提交 1' : '2 · 核对第 1 个 · Good = Good ✓ · 提交 Good · accepted_count = 1',
    3: phone ? '3 · 核对 2 · morning = morning ✓ · 提交 2' : `3 · 核对第 2 个 · morning = morning ✓ · 提交 morning · accepted_count = ${A}`,
    4: phone ? '4 · 第一个错 · ! ≠ . ✗ · 停' : '4 · 第一个不一样 · ! ≠ . ✗ · 停止比较',
    5: phone ? `5 · 只截尾 · ${G} − ${A} = ${T} 格` : `5 · 只截尾 · 丢掉对不上的后缀 · ${G} − ${A} = ${T} 格`,
    6: phone ? `6 · 下一个 = ! · 不用 DFlash 继续解码` : `6 · 下一个 token = accepted_count（${A}）处的 target 选择 → ! · 不用 DFlash：继续普通解码`,
  };
  return lang === 'zh' ? zh[p] : en[p];
};

const EXTRACT = `(() => {
  const fig = document.querySelector('figure.viz');
  const svg = fig?.querySelector('svg');
  if (!fig || !svg) return null;
  const vb = svg.viewBox.baseVal;
  const shown = (el) => {
    for (let node = el; node && node instanceof SVGElement; node = node.parentElement) {
      const s = getComputedStyle(node);
      if (s.display === 'none' || s.visibility === 'hidden' || Number(s.opacity) === 0) return false;
    }
    return true;
  };
  const r = (el) => { const b = el.getBoundingClientRect(); return { top: +b.top.toFixed(2), bottom: +b.bottom.toFixed(2), left: +b.left.toFixed(2), right: +b.right.toFixed(2), width: +b.width.toFixed(2), height: +b.height.toFixed(2) }; };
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
  const boxes = [];
  for (const el of svg.querySelectorAll('rect')) {
    if (!shown(el)) continue;
    const b = el.getBBox();
    const s = getComputedStyle(el);
    boxes.push({
      kind: el.getAttribute('data-guess') ? 'guess' : el.getAttribute('data-check') ? 'check' : el.getAttribute('data-result') ? 'result' : el.getAttribute('data-guess-prompt') ? 'prompt' : 'other',
      id: el.getAttribute('data-guess') ?? el.getAttribute('data-check') ?? el.getAttribute('data-result') ?? el.getAttribute('data-guess-prompt') ?? '',
      state: el.getAttribute('data-guess-state') ?? el.getAttribute('data-check-state') ?? '',
      fill: s.fill, stroke: s.stroke,
      x: +b.x.toFixed(2), y: +b.y.toFixed(2), w: +b.width.toFixed(2), h: +b.height.toFixed(2),
    });
  }
  const pick = (sel) => {
    const el = svg.querySelector(sel);
    if (!el || !shown(el)) return null;
    const b = el.getBBox();
    return { text: el.textContent.trim().replace(/\\s+/g, ' '), attr: el.getAttribute(sel.slice(1, -1)) ?? null, x: +b.x.toFixed(2), y: +b.y.toFixed(2), w: +b.width.toFixed(2), h: +b.height.toFixed(2) };
  };
  const acceptedEl = svg.querySelector('[data-accepted]');
  const trimEl = svg.querySelector('[data-trim]');
  const nextEl = svg.querySelector('[data-next]');
  const get = (sel) => { const el = svg.querySelector(sel); return el && shown(el) ? el : null; };
  const guesses = [1, 2, 3].map((i) => {
    const rect = get('[data-guess="' + i + '"]');
    const tok = get('[data-guess-token="' + i + '"]');
    return {
      state: rect?.getAttribute('data-guess-state') ?? '',
      token: tok?.textContent.trim() ?? '',
      stroke: rect ? getComputedStyle(rect).stroke : '', fill: rect ? getComputedStyle(rect).fill : '',
      dashed: rect?.getAttribute('stroke-dasharray') ?? '',
    };
  });
  const checks = [1, 2, 3].map((i) => {
    const rect = get('[data-check="' + i + '"]');
    const p = get('[data-pick="' + i + '"]');
    const c = get('[data-compare="' + i + '"]');
    return {
      state: rect?.getAttribute('data-check-state') ?? '',
      pick: p?.textContent.trim() ?? '', compare: c?.textContent.trim() ?? '',
      stroke: rect ? getComputedStyle(rect).stroke : '', fill: rect ? getComputedStyle(rect).fill : '',
    };
  });
  const legend = boxes.filter((b) => b.kind === 'other' && b.w === 10 || b.w === 9).map((b) => b.fill);
  const cap = document.querySelector('.caption');
  const capSpan = cap?.querySelector('span');
  return {
    step: +fig.dataset.animationStep, phase: +fig.dataset.animationPhase, finalPhase: +fig.dataset.animationFinalPhase,
    counter: document.querySelector('.counter')?.textContent?.trim() ?? '',
    aria: svg.getAttribute('aria-label') ?? '',
    vb: { w: vb.width, h: vb.height },
    texts, boxes,
    accepted: { text: acceptedEl?.textContent.trim() ?? '', attr: acceptedEl?.getAttribute('data-accepted') ?? '' },
    trim: { text: trimEl?.textContent.trim() ?? '', attr: trimEl?.getAttribute('data-trim') ?? '' },
    next: { text: nextEl?.textContent.trim() ?? '', attr: nextEl?.getAttribute('data-next') ?? '' },
    prompt: !!get('[data-guess-prompt]'),
    guesses, checks, legend,
    svg: r(svg),
    caption: cap ? r(cap) : null,
    captionText: cap ? cap.textContent.replace(/\\s+/g, ' ').trim() : '',
    captionClipped: !!(cap && capSpan && capSpan.getBoundingClientRect().height > cap.getBoundingClientRect().height + 1),
    controls: document.querySelector('.controls') ? r(document.querySelector('.controls')) : null,
    pageOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    docHeight: document.documentElement.scrollHeight,
    lang: document.documentElement.dataset.lang ?? '',
  };
})()`;

const report = {
  base, checks: 0, states: 0, failures: [], minFont: null, maxPhoneControlsBottom: 0,
  phaseObservations: [], entries: [], shots: [], deepDrawers: [], negativeControls: [],
};
const fail = (msg) => report.failures.push(msg);

const VIEWS = {
  desktop: { name: 'en-desktop', w: 1440, h: 900, mobile: false },
  w390: { name: '390', w: 390, h: 844, mobile: true },
  w430: { name: '430', w: 430, h: 844, mobile: true },
  w360: { name: '360', w: 360, h: 844, mobile: true },
};

const expected = (phase, phone, lang, reduced) => {
  const pick = phase >= 1 ? ['Good', 'morning', '!'] : ['?', '?', '?'];
  const checkState = [0, 1, 2].map((i) => (phase >= 2 + i ? (i < 2 ? 'match' : 'miss') : 'pending'));
  const guessState = [0, 1, 2].map((i) => {
    if (phase >= 5) return i < 2 ? 'kept' : 'dropped';
    if (phase === 4 && i === 2) return 'miss';
    if (phase >= 3 && i < 2) return 'kept';
    if (phase === 2 && i === 0) return 'kept';
    return 'pending';
  });
  const accepted = phase >= 3 ? 2 : phase >= 2 ? 1 : 0;
  const compare = (i) => {
    if (checkState[i] === 'pending') return phone ? (lang === 'zh' ? '稍后' : 'later') : (lang === 'zh' ? '稍后比较' : 'compare later');
    if (checkState[i] === 'match') return phone ? (lang === 'zh' ? '一样 ✓' : 'same ✓') : `${pick[i]} = ${['Good', 'morning', '.'][i]} ✓`;
    return phone ? (lang === 'zh' ? '第一个错 ✗' : 'first miss ✗') : `${pick[i]} ≠ ${['Good', 'morning', '.'][i]} ✗ first miss`;
  };
  return { pick, checkState, guessState, accepted, compare, phaseLabel: PHASE_LABEL(phase, phone, lang), reduced };
};

const verify = (rec, data, count = true) => {
  const issues = [];
  const ok = (cond, msg) => { if (count) report.checks++; if (!cond) issues.push(msg); };
  const lang = rec.lang, phone = rec.view !== 'desktop', phase = data.phase;
  const want = expected(phase, phone, lang, rec.reduced);
  const W = data.vb.w, H = data.vb.h, tol = 1.2;
  const textSet = data.texts.map((x) => x.t);
  const has = (s) => textSet.some((x) => x === s);

  ok(data.step === IDX, `animation step ${data.step} != ${IDX}`);
  ok(data.finalPhase === FINAL, `final phase ${data.finalPhase} != ${FINAL}`);
  ok(data.counter.startsWith('07'), `counter ${data.counter} not 07/09`);
  ok(data.lang === lang, `lang ${data.lang} != ${lang}`);
  ok(data.captionText === CAPTION[lang], `caption ${JSON.stringify(data.captionText)} != ${JSON.stringify(CAPTION[lang])}`);
  ok(has(want.phaseLabel), `phase ${phase} missing label ${JSON.stringify(want.phaseLabel)}`);
  ok(data.prompt, 'missing prompt box');

  ok(data.accepted.attr === String(want.accepted), `accepted attr ${data.accepted.attr} != ${want.accepted}`);
  const wantAcceptedText = phone ? `= ${want.accepted}` : `accepted_count = ${want.accepted}`;
  ok(data.accepted.text === wantAcceptedText, `accepted text ${JSON.stringify(data.accepted.text)} != ${wantAcceptedText}`);
  const cardTexts = (id) => {
    const b = data.boxes.find((x) => x.kind === 'result' && x.id === id);
    if (!b) return [];
    return data.texts.filter((t) => {
      const cx = t.x + t.w / 2, cy = t.y + t.h / 2;
      return cx > b.x && cx < b.x + b.w && cy > b.y && cy < b.y + b.h;
    }).sort((a, b2) => a.y - b2.y || a.x - b2.x).map((t) => t.t);
  };
  const accCard = cardTexts('accepted').join(' | ');
  if (phase < 2) {
    ok(!accCard.includes('Good'), `phase ${phase} accepted card shows a prefix before any check: ${accCard}`);
    ok(accCard.includes(lang === 'zh' ? '还没' : 'check'), `phase ${phase} accepted card missing waiting text: ${accCard}`);
  } else if (phase === 2) {
    ok(accCard.includes('Good') && !accCard.includes('Good, morning'), `phase 2 accepted prefix must be Good only: ${accCard}`);
    ok(accCard.includes(lang === 'zh' ? '已提交' : 'committed'), `phase 2 accepted card missing immediate commit state: ${accCard}`);
  } else if (phase === 3) {
    ok(accCard.includes('Good, morning'), `phase 3 accepted card missing prefix Good, morning: ${accCard}`);
    ok(accCard.includes(lang === 'zh' ? '已提交' : 'committed'), `phase 3 accepted card missing immediate commit state: ${accCard}`);
  } else if (phase === 4) {
    ok(accCard.includes('Good, morning'), `phase 4 accepted card missing committed prefix Good, morning: ${accCard}`);
    ok(accCard.includes(lang === 'zh' ? '停在错处' : 'stop at miss'), `phase 4 accepted card missing stop-at-miss state: ${accCard}`);
  } else {
    ok(accCard.includes('Good, morning'), `phase ${phase} accepted card missing prefix Good, morning: ${accCard}`);
    ok(accCard.includes(lang === 'zh' ? '留' : 'kept'), `phase ${phase} accepted card missing kept state: ${accCard}`);
  }
  const stageAll = data.texts.map((x) => x.t).join('\n');
  const hasWithout = lang === 'zh' ? stageAll.includes('不用 DFlash') : /without DFlash/i.test(stageAll);
  ok(hasWithout, 'stage does not label the constructed example as without DFlash');
  ok(!/non-draft/i.test(stageAll) && !stageAll.includes('非 draft'), 'stage still uses unexplained non-draft wording');
  const dflashExplain = lang === 'zh'
    ? [stageAll.includes('另一个辅助模型'), stageAll.includes('提出 token 块'), stageAll.includes('不是流式预览草稿')]
    : [/separate helper model/i.test(stageAll), /propos(e|es|ing) token blocks/i.test(stageAll), /not the streaming preview draft/i.test(stageAll)];
  ok(dflashExplain.every(Boolean), `stage missing DFlash helper-model explanation: ${JSON.stringify(dflashExplain)}`);
  const nextCard = cardTexts('next').join(' | ');
  ok(lang === 'zh' ? nextCard.includes('不用 DFlash') : /without DFlash/i.test(nextCard), 'next-token card missing without-DFlash scope');
  if (phase === 6) {
    const wantNextDetail = lang === 'zh' ? (phone ? '继续解码' : '继续普通解码') : (phone ? 'plain decode' : 'plain decoding continues');
    ok(nextCard.includes(wantNextDetail), `next-token card missing plain decode detail: ${nextCard}`);
  }
  for (let i = 0; i < 3; i++) {
    ok(data.guesses[i].token === ['Good', 'morning', '.'][i], `guess ${i + 1} token ${data.guesses[i].token}`);
    ok(data.guesses[i].state === want.guessState[i], `guess ${i + 1} state ${data.guesses[i].state} != ${want.guessState[i]} (phase ${phase})`);
    ok(data.checks[i].state === want.checkState[i], `check ${i + 1} state ${data.checks[i].state} != ${want.checkState[i]} (phase ${phase})`);
    ok(data.checks[i].pick === want.pick[i], `pick ${i + 1} ${JSON.stringify(data.checks[i].pick)} != ${JSON.stringify(want.pick[i])}`);
    ok(data.checks[i].compare === want.compare(i), `compare ${i + 1} ${JSON.stringify(data.checks[i].compare)} != ${JSON.stringify(want.compare(i))}`);
  }
  if (phase >= 5) {
    ok(data.guesses[0].stroke.includes('217, 119, 6') && data.guesses[1].stroke.includes('217, 119, 6'), 'kept guesses should use orange stroke');
    ok(data.guesses[2].stroke.includes('220, 38, 38') && data.guesses[2].dashed !== '', 'dropped guess should be red dashed');
    ok(data.trim.attr === '3-2=1', `trim attr ${data.trim.attr} != 3-2=1`);
    const wantTrimText = phone ? '3 − 2 = 1' : (lang === 'zh' ? '截掉 3 − 2 = 1 格' : '3 − 2 = 1 slot cut');
    ok(data.trim.text === wantTrimText, `trim text ${JSON.stringify(data.trim.text)} != ${wantTrimText}`);
    if (phone) ok(has(lang === 'zh' ? '丢掉 .' : 'drop .'), 'missing phone dropped guess detail');
    else ok(has(lang === 'zh' ? '丢掉 . · 留下：prompt + 2 个' : 'drop . · saved: prompt + 2'), 'missing dropped guess detail');
  } else {
    ok(data.trim.attr === '', `trim attr present early: ${data.trim.attr}`);
    const wantWait = phone ? (lang === 'zh' ? '先等第一个错' : 'wait for miss') : (lang === 'zh' ? '先等第一个错' : 'wait for the first miss');
    ok(data.trim.text === wantWait, `trim waiting text ${JSON.stringify(data.trim.text)} != ${wantWait}`);
  }
  if (phase === 6) {
    ok(data.next.attr === '!', `next attr ${data.next.attr} != !`);
    const wantNextText = phone ? '!' : (lang === 'zh' ? '下一个 token = !' : 'next token = !');
    ok(data.next.text === wantNextText, `next text ${JSON.stringify(data.next.text)} != ${wantNextText}`);
    ok(stageAll.includes(lang === 'zh' ? (phone ? '继续解码' : '继续普通解码') : (phone ? 'plain decode' : 'plain decoding continues')), 'missing plain decoding continuation');
  } else {
    ok(data.next.attr === '', `next attr present early: ${data.next.attr}`);
  }
  const expectedAria = lang === 'zh'
    ? ['构造的猜测核对', '不使用 DFlash', '提交 Good', '提交 morning', 'accepted_count 变成 1', 'accepted_count 变成 2', '第一个不一样', '截掉 1 格', '继续普通解码', '另一个辅助模型', '提出 token 块', '不是第 3 步的流式预览草稿']
    : ['constructed guess check', 'runs without DFlash', 'commits Good', 'commits morning', 'accepted_count becomes one', 'accepted_count becomes two', 'first mismatch', 'trims one slot', 'plain decoding continues', 'separate helper model that proposes token blocks', 'not the streaming preview draft from Step 3'];
  ok(!/non-draft/i.test(data.aria) && !data.aria.includes('非 draft'), 'aria still uses unexplained non-draft wording');
  for (const s of expectedAria) ok(data.aria.includes(s) || data.aria.toLowerCase().includes(s.toLowerCase()), `aria missing ${JSON.stringify(s)}`);
  ok(data.aria.includes(lang === 'zh' ? '一次前向' : 'one forward pass') || data.aria.includes(lang === 'zh' ? '一次 prompt pass' : 'one prompt pass'), 'aria missing one pass');
  if (rec.reduced) {
    ok(phase === FINAL, `reduced motion phase ${phase} != ${FINAL}`);
    ok(!has('loops') && !has('循环'), 'reduced motion still shows loop badge');
  } else {
    ok(has(lang === 'zh' ? '循环' : 'loops'), 'normal animation missing loop badge');
  }

  for (const t of data.texts) {
    ok(!(t.x < -tol || t.y < -tol || t.x + t.w > W + tol || t.y + t.h > H + tol), `text outside viewBox: ${JSON.stringify({ t: t.t.slice(0, 70), box: [t.x, t.y, t.w, t.h], vb: [W, H] })}`);
    if (!report.minFont || t.size < report.minFont.size) report.minFont = { size: t.size, text: t.t.slice(0, 50), step: STEP, lang, view: rec.view, width: rec.width, phase };
    ok(t.size + 0.05 >= 10, `font below 10 CSS px: ${JSON.stringify({ size: t.size, t: t.t.slice(0, 50) })}`);
  }
  const overlaps = [];
  for (let i = 0; i < data.texts.length; i++) for (let j = i + 1; j < data.texts.length; j++) {
    const a = data.texts[i], b = data.texts[j];
    const ox = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
    const oy = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
    if (ox > 1 && oy > 1) overlaps.push(JSON.stringify([a.t.slice(0, 40), b.t.slice(0, 40), +ox.toFixed(1), +oy.toFixed(1)]));
  }
  ok(overlaps.length === 0, `text overlap: ${overlaps.join(' | ')}`);
  for (const b of data.boxes) {
    if (b.kind === 'other') continue;
    for (const t of data.texts) {
      const cx = t.x + t.w / 2, cy = t.y + t.h / 2;
      if (cx > b.x && cx < b.x + b.w && cy > b.y && cy < b.y + b.h) {
        ok(!(t.x < b.x - tol || t.x + t.w > b.x + b.w + tol || t.y < b.y - tol || t.y + t.h > b.y + b.h + tol),
          `${b.kind} ${b.id} text overflow: ${JSON.stringify({ t: t.t.slice(0, 60), textBox: [t.x, t.y, t.w, t.h], box: [b.x, b.y, b.w, b.h] })}`);
      }
    }
  }
  ok(data.legend.length >= 3, `legend swatches ${data.legend.length}`);
  ok(!data.captionClipped, 'caption clipped');
  ok(data.pageOverflow <= 1, `page overflows sideways by ${data.pageOverflow}`);
  if (rec.view !== 'desktop') {
    if (data.controls) {
      report.maxPhoneControlsBottom = Math.max(report.maxPhoneControlsBottom, data.controls.bottom);
      ok(data.controls.bottom <= 844, `phone controls bottom ${data.controls.bottom} > 844`);
    }
    if (data.caption) ok(data.caption.top >= data.svg.bottom - 2, `caption top ${data.caption.top} above svg bottom ${data.svg.bottom}`);
  }
  return issues;
};

async function waitFor(fn, label, timeout = 12000) {
  const t0 = Date.now();
  while (Date.now() - t0 < timeout) {
    if (await fn()) return;
    await sleep(40);
  }
  throw new Error(`timeout waiting for ${label}`);
}

async function runEntry(browser, { lang, view, entry, reduced, shot }) {
  const V = VIEWS[view];
  const page = await browser.tab({ width: V.w, height: V.h, mobile: V.mobile, reducedMotion: reduced });
  await page.preload(`try{localStorage.setItem('lang','${lang}')}catch(e){}`);
  try {
    if (entry === 'previous') {
      await page.goto(urlFor(STEP - 1));
      await waitFor(async () => (await page.evaluate(`document.querySelector('figure.viz')?.dataset.animationStep === '${IDX - 1}'`)), 'step 6 loaded');
      await sleep(250);
      await page.press('ArrowRight');
    } else {
      await page.goto(urlFor(STEP));
    }
    await waitFor(async () => (await page.evaluate(`document.querySelector('figure.viz')?.dataset.animationStep === '${IDX}' && (document.querySelector('.counter')?.textContent ?? '').trim().startsWith('07')`)), 'step 7 landed');
    const rec = { lang, view, entry, reduced, width: V.w, step: STEP };
    const snapshots = [];
    if (reduced) {
      await sleep(300);
      const d = await page.evaluate(EXTRACT);
      if (!d) throw new Error('no snapshot (reduced)');
      snapshots.push(d);
    } else {
      const seen = new Map();
      const deadline = Date.now() + 16000;
      while (Date.now() < deadline && seen.size < PHASES) {
        const d = await page.evaluate(EXTRACT);
        if (d && d.step === IDX && d.finalPhase === FINAL && !seen.has(d.phase)) {
          seen.set(d.phase, d);
          if (shot && shot.phases.includes(d.phase)) {
            const file = `${shot.prefix}-p${d.phase}.png`;
            const before = d.phase;
            writeFileSync(new URL(file, OUT), await page.screenshot());
            const after = await page.evaluate(`+document.querySelector('figure.viz').dataset.animationPhase`);
            report.shots.push({ file, before, after, lang, view, entry });
          }
        }
        await sleep(40);
      }
      const missing = [];
      for (let p = 0; p < PHASES; p++) if (!seen.has(p)) missing.push(p);
      if (missing.length) {
        report.checks++;
        report.failures.push(`${lang}/${view}/${entry}: missed phases ${missing.join(',')}`);
      }
      snapshots.push(...[...seen.values()].sort((a, b) => a.phase - b.phase));
    }
    for (const d of snapshots) {
      report.states++;
      report.phaseObservations.push({ lang, view, entry, reduced, phase: d.phase, accepted: d.accepted.attr, next: d.next.attr, guesses: d.guesses.map((g) => g.state), checks: d.checks.map((c) => c.state) });
      const issues = verify(rec, d);
      for (const issue of issues) report.failures.push(`${lang}/${view}/${entry}/${reduced ? 'reduced' : `p${d.phase}`}: ${issue}`);
    }
    report.entries.push({ lang, view, entry, reduced, width: V.w, states: snapshots.length });
  } finally {
    await page.close();
  }
}

async function runDeepDrawer(browser, { lang, view }) {
  const V = VIEWS[view];
  const page = await browser.tab({ width: V.w, height: V.h, mobile: V.mobile });
  await page.preload(`try{localStorage.setItem('lang','${lang}')}catch(e){}`);
  try {
    await page.goto(urlFor(STEP));
    await waitFor(async () => (await page.evaluate(`document.querySelector('figure.viz')?.dataset.animationStep === '${IDX}'`)), 'step 7 loaded for deep');
    await sleep(250);
    await page.evaluate(`document.querySelector('button.deep').click()`);
    await sleep(250);
    const info = await page.evaluate(`(() => {
      const dlg = document.querySelector('#deep-panel');
      const btn = document.querySelector('button.deep');
      const body = document.querySelector('.deep-body');
      const panel = dlg?.getBoundingClientRect();
      return {
        expanded: btn?.getAttribute('aria-expanded') ?? '',
        open: !!dlg?.open,
        focusInside: !!dlg && dlg.contains(document.activeElement),
        bodyOverflow: body ? body.scrollWidth - body.clientWidth : -1,
        docOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        panelW: panel ? +panel.width.toFixed(1) : 0,
        katexOverflow: body ? [...body.querySelectorAll('.katex-display')].map((el) => el.scrollWidth - el.clientWidth) : [],
        tableOverflow: body ? [...body.querySelectorAll('table')].map((el) => el.scrollWidth - el.clientWidth) : [],
        text: body?.textContent ?? '',
      };
    })()`);
    if (countForDeep()) report.checks++;
    if (info.expanded !== 'true') report.failures.push(`deep ${lang}/${view}: aria-expanded ${info.expanded}`);
    if (!info.open) report.failures.push(`deep ${lang}/${view}: dialog not open`);
    if (!info.focusInside) report.failures.push(`deep ${lang}/${view}: focus not inside panel`);
    if (info.bodyOverflow > 1) report.failures.push(`deep ${lang}/${view}: deep-body overflow ${info.bodyOverflow}`);
    if (info.docOverflow > 1) report.failures.push(`deep ${lang}/${view}: document overflow ${info.docOverflow}`);
    if (info.katexOverflow.some((x) => x > 1)) report.failures.push(`deep ${lang}/${view}: katex overflow ${info.katexOverflow}`);
    if (info.tableOverflow.some((x) => x > 1)) report.failures.push(`deep ${lang}/${view}: table overflow ${info.tableOverflow}`);
    const heading = lang === 'zh' ? '一次 prompt pass 核对猜测的 token' : 'One prompt pass checks guessed tokens';
    if (!info.text.includes(heading)) report.failures.push(`deep ${lang}/${view}: missing Step 7 section`);
    const hasFormula = info.text.includes('accepted_count') && info.text.includes('dflash_draft.cpp:246-284');
    if (!hasFormula) report.failures.push(`deep ${lang}/${view}: missing formula or source`);
    const deepChecks = lang === 'zh'
      ? [info.text.includes('不使用 DFlash'), info.text.includes('另一个辅助模型'), info.text.includes('提出 token 块'), info.text.includes('流式预览草稿'), info.text.includes('循环在循环体里先提交 Good'), !info.text.includes('非 draft')]
      : [info.text.includes('without DFlash'), info.text.includes('separate helper model'), info.text.includes('proposes token blocks'), info.text.includes('streaming preview draft'), info.text.includes('commits Good inside the loop body'), !/non-draft/i.test(info.text)];
    if (deepChecks.some((x) => !x)) report.failures.push(`deep ${lang}/${view}: missing commit-order or DFlash explanation: ${JSON.stringify(deepChecks)}`);
    report.deepDrawers.push({ lang, view, width: V.w, ...info, text: undefined, hasFormula });
    await page.press('Escape');
    await sleep(150);
    const after = await page.evaluate(`({ expanded: document.querySelector('button.deep')?.getAttribute('aria-expanded') ?? '', focusBtn: document.activeElement === document.querySelector('button.deep') })`);
    if (countForDeep()) report.checks++;
    if (after.expanded !== 'false') report.failures.push(`deep ${lang}/${view}: close aria-expanded ${after.expanded}`);
    if (!after.focusBtn) report.failures.push(`deep ${lang}/${view}: focus not returned to Deep dive button`);
  } finally {
    await page.close();
  }
}
let deepCount = true;
const countForDeep = () => deepCount;

async function runNegativeControls(browser) {
  const V = VIEWS.desktop;
  const page = await browser.tab({ width: V.w, height: V.h, mobile: false });
  await page.preload(`try{localStorage.setItem('lang','en')}catch(e){}`);
  try {
    await page.goto(urlFor(STEP));
    await waitFor(async () => (await page.evaluate(`document.querySelector('figure.viz')?.dataset.animationStep === '${IDX}'`)), 'step 7 for negative');
    await waitFor(async () => (await page.evaluate(`+document.querySelector('figure.viz').dataset.animationPhase === ${FINAL}`)), 'final phase for negative', 12000);
    const baseRec = { lang: 'en', view: 'desktop', entry: 'direct', reduced: false, width: V.w, step: STEP };
    const baseSnap = await page.evaluate(EXTRACT);
    const baseIssues = verify(baseRec, baseSnap, false);
    if (baseIssues.length) report.failures.push(`negative base invalid: ${baseIssues[0]}`);
    const mutations = [
      { name: 'accepted-text-1', js: `document.querySelector('[data-accepted]').textContent = 'accepted_count = 1'` },
      { name: 'pick-text-wrong', js: `document.querySelector('[data-pick="1"]').textContent = '.'` },
      { name: 'guess-state-wrong', js: `document.querySelector('[data-guess="1"]').setAttribute('data-guess-state', 'dropped')` },
      { name: 'trim-text-empty', js: `document.querySelector('[data-trim]').textContent = 'no trim'` },
      { name: 'prefix-text-wrong', js: `(() => { const el = [...document.querySelectorAll('figure.viz svg text')].find((t) => t.textContent.includes('Good, morning')); if (el) el.textContent = el.textContent.replace('Good, morning', 'Good'); })()` },
      { name: 'without-dflash-removed', js: `(() => { for (const el of document.querySelectorAll('figure.viz svg text')) { if (/without DFlash/i.test(el.textContent)) el.textContent = el.textContent.replace(/without DFlash/gi, 'plain path'); } })()` },
      { name: 'dflash-explanation-removed', js: `(() => { for (const el of document.querySelectorAll('figure.viz svg text')) { if (/separate helper model/i.test(el.textContent)) el.textContent = el.textContent.replace(/separate helper model/gi, 'model'); } })()` },
    ];
    for (const m of mutations) {
      await page.evaluate(`(() => { ${m.js}; })()`);
      const d = await page.evaluate(EXTRACT);
      const issues = verify(baseRec, d, false);
      report.negativeControls.push({ mutation: m.name, issues: issues.length, sample: issues[0] ?? null });
      if (issues.length === 0) report.failures.push(`negative control ${m.name} was not detected`);
      // restore by reloading the final phase is expensive; instead reload page for next mutation
      await page.goto(urlFor(STEP));
      await waitFor(async () => (await page.evaluate(`document.querySelector('figure.viz')?.dataset.animationStep === '${IDX}'`)), 'step 7 reload');
      await waitFor(async () => (await page.evaluate(`+document.querySelector('figure.viz').dataset.animationPhase === ${FINAL}`)), 'final phase reload', 12000);
    }
  } finally {
    await page.close();
  }
}

async function runEarlyCommitNegative(browser) {
  const V = VIEWS.desktop;
  const page = await browser.tab({ width: V.w, height: V.h, mobile: false });
  await page.preload(`try{localStorage.setItem('lang','en')}catch(e){}`);
  try {
    await page.goto(urlFor(STEP));
    await waitFor(async () => (await page.evaluate(`document.querySelector('figure.viz')?.dataset.animationStep === '${IDX}'`)), 'step 7 for early commit');
    await waitFor(async () => (await page.evaluate(`+document.querySelector('figure.viz').dataset.animationPhase === 3`)), 'phase 3 for early commit', 15000);
    const rec = { lang: 'en', view: 'desktop', entry: 'direct', reduced: false, width: V.w, step: STEP };
    const base = await page.evaluate(EXTRACT);
    const baseIssues = verify(rec, base, false);
    if (base.phase !== 3) report.failures.push(`early-commit base phase ${base.phase} != 3`);
    if (baseIssues.length) report.failures.push(`early-commit base invalid: ${baseIssues[0]}`);
    await page.evaluate(`(() => {
      for (const i of [1, 2]) document.querySelector('[data-guess="' + i + '"]')?.setAttribute('data-guess-state', 'pending');
      for (const el of document.querySelectorAll('figure.viz svg text')) {
        if (el.textContent.includes('committed: Good, morning')) el.textContent = el.textContent.replace('committed: Good, morning', 'matched: Good, morning');
      }
    })()`);
    const d = await page.evaluate(EXTRACT);
    const issues = verify(rec, d, false);
    report.negativeControls.push({ mutation: 'early-commit-missing', phase: d.phase, issues: issues.length, sample: issues[0] ?? null });
    if (d.phase !== 3) report.failures.push(`early-commit mutation phase changed to ${d.phase}`);
    if (issues.length === 0) report.failures.push('negative control early-commit-missing was not detected');
  } finally {
    await page.close();
  }
}

const browser = await launch({});
const t0 = Date.now();
try {
  const entries = [];
  for (const lang of ['en', 'zh']) {
    for (const view of ['desktop', 'w390', 'w430', 'w360']) {
      for (const entry of ['direct', 'previous']) {
        const shot = (lang === 'en' || lang === 'zh') && view === 'desktop' && entry === 'direct' && lang === 'en'
          ? { prefix: 'en-desktop-direct', phases: [0, 1, 2, 3, 4, 5, 6] }
          : lang === 'zh' && view === 'w390' && entry === 'direct'
            ? { prefix: 'zh-390-direct', phases: [0, 1, 2, 3, 4, 5, 6] }
            : lang === 'zh' && view === 'desktop' && entry === 'direct'
              ? { prefix: 'zh-desktop-direct', phases: [4, 5, 6] }
              : null;
        entries.push({ lang, view, entry, reduced: false, shot });
      }
    }
  }
  for (const e of entries) await runEntry(browser, e);
  // reduced motion: final state for each language and viewport, direct entry
  for (const lang of ['en', 'zh']) {
    for (const view of ['desktop', 'w390', 'w430', 'w360']) {
      const shot = view === 'w390' ? { prefix: `reduced-${lang}-390`, phases: [6] } : null;
      await runEntry(browser, { lang, view, entry: 'direct', reduced: true, shot });
    }
  }
  for (const lang of ['en', 'zh']) for (const view of ['w360', 'w390', 'w430', 'desktop']) await runDeepDrawer(browser, { lang, view });
  await runNegativeControls(browser);
  await runEarlyCommitNegative(browser);
} finally {
  await browser.close();
}
report.seconds = Math.round((Date.now() - t0) / 1000);
report.unexpected = report.failures.slice(0, 20);
report.pass = report.failures.length === 0;
writeFileSync(new URL('./report.json', OUT), JSON.stringify(report, null, 2));
console.log(JSON.stringify({ pass: report.pass, checks: report.checks, states: report.states, entries: report.entries.length, deepDrawers: report.deepDrawers.length, negativeControls: report.negativeControls.length, minFont: report.minFont, maxPhoneControlsBottom: report.maxPhoneControlsBottom, failures: report.failures.slice(0, 12), seconds: report.seconds }, null, 2));
process.exit(report.pass ? 0 : 1);
