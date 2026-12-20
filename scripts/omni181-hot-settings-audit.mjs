import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { launch, sleep } from './lib/browser.mjs';

const BASE = process.env.BASE || 'http://localhost:4969/learning-sglang/omni/ch/18-session-settings/';
const OUT = process.env.AUDIT_OUT || '.bot/out/omni181-hot-settings';
const STEP = Number(process.env.STEP || 2);
const QUICK = process.env.QUICK === '1';
const LABEL = process.env.LABEL || 'after';
mkdirSync(OUT, { recursive: true });

const browser = await launch({ port: 0 });
const failures = [];
const rows = [];
const deepRows = [];
const fail = (scope, message) => failures.push(`${scope}: ${message}`);

async function waitFor(page, expression, timeout = 16000) {
  const start = Date.now();
  while (Date.now() - start < timeout) {
    if (await page.evaluate(expression)) return;
    await sleep(60);
  }
  throw new Error(`Timed out: ${expression}`);
}

const stateExpression = `(() => {
  const fig = document.querySelector('figure.viz');
  const svg = fig?.querySelector('svg');
  if (!fig || !svg) return null;
  const opacity = (el) => {
    let value = 1;
    for (let node = el; node && node !== svg; node = node.parentElement) {
      const style = getComputedStyle(node);
      if (style.display === 'none' || style.visibility === 'hidden') return 0;
      value *= Number(style.opacity);
    }
    return value;
  };
  const sr = svg.getBoundingClientRect();
  const texts = [...svg.querySelectorAll('text')].filter((el) => opacity(el) >= 0.05 && !el.classList.contains('loops')).map((el) => {
    const r = el.getBoundingClientRect();
    const ctm = el.getScreenCTM();
    return { text: el.textContent.trim().replace(/\\s+/g, ' '), left: r.left, right: r.right, top: r.top, bottom: r.bottom,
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
  const containment = [...svg.querySelectorAll('g[data-card]')].flatMap((card) => {
    const box = card.querySelector(':scope > rect')?.getBoundingClientRect();
    if (!box) return [];
    return [...card.querySelectorAll('text')].filter((el) => opacity(el) >= 0.05).flatMap((el) => {
      const r = el.getBoundingClientRect();
      const outside = Math.max(box.left-r.left, r.right-box.right, box.top-r.top, r.bottom-box.bottom, 0);
      return outside > 1 ? [{ card: card.dataset.card, text: el.textContent.trim(), outside }] : [];
    });
  });
  const colorFailures = [...svg.querySelectorAll('rect,path,line,circle,polygon,polyline,ellipse')].filter((el) => opacity(el) >= 0.05 && !el.closest('defs,marker')).flatMap((el) => {
    const style = getComputedStyle(el);
    const bad = [];
    for (const [property, value] of [['fill', style.fill], ['stroke', style.stroke]]) {
      if (value.startsWith('var(') || value === 'rgb(0, 0, 0)') bad.push(property + '=' + value);
    }
    for (const attribute of ['fill', 'stroke']) {
      const raw = el.getAttribute(attribute) || '';
      const variable = raw.match(/^var\\((--[\\w-]+)\\)$/)?.[1];
      if (variable && !getComputedStyle(document.documentElement).getPropertyValue(variable).trim()) bad.push(attribute + '=undefined ' + variable);
    }
    return bad.length ? [{ tag: el.tagName, bad }] : [];
  });
  const attr = (selector, name = selector.slice(1, -1)) => svg.querySelector(selector)?.getAttribute(name) ?? null;
  const controls = document.querySelector('.controls')?.getBoundingClientRect();
  const caption = document.querySelector('.caption');
  const captionRect = caption?.getBoundingClientRect();
  return {
    phase: +fig.dataset.animationPhase,
    finalPhase: +fig.dataset.animationFinalPhase,
    counter: document.querySelector('.counter')?.textContent.replace(/\\s+/g, ' ').trim(),
    aria: svg.getAttribute('aria-label'),
    captionText: caption?.textContent.replace(/\\s+/g, ' ').trim(),
    captionOverflow: caption ? caption.scrollHeight - caption.clientHeight : null,
    visibleText: texts.map((r) => r.text).join(' | '),
    minFont: texts.length ? Math.min(...texts.map((r) => r.size)) : null,
    overflow, overlaps, containment, colorFailures,
    hotSettings: attr('[data-hot-settings]', 'data-hot-settings'),
    capability: attr('[data-sampling-capability]', 'data-sampling-capability'),
    acceptedRecord: attr('[data-accepted-record]', 'data-accepted-record'),
    acceptedInstructions: attr('[data-accepted-instructions]', 'data-accepted-instructions'),
    adapterCall: attr('[data-adapter-call]', 'data-adapter-call'),
    adapterInput: attr('[data-adapter-input]', 'data-adapter-input'),
    runtimeSave: attr('[data-runtime-save]', 'data-runtime-save'),
    publicConfig: attr('[data-public-config]', 'data-public-config'),
    nextPrompt: attr('[data-next-prompt]', 'data-next-prompt'),
    replyBInstructions: attr('[data-reply-b-instructions]', 'data-reply-b-instructions'),
    replyBTemperature: attr('[data-reply-b-temperature]', 'data-reply-b-temperature'),
    replyBMaxTokens: attr('[data-reply-b-max-tokens]', 'data-reply-b-max-tokens'),
    recap: attr('[data-hot-recap]', 'data-hot-recap'),
    modelOwner: attr('[data-model-owner]', 'data-model-owner'),
    historyOwner: attr('[data-history]', 'data-history'),
    workNode: attr('[data-work-node]', 'data-work-node'),
    savedTemperature: attr('[data-saved-temperature]', 'data-saved-temperature'),
    rejectionHistory: attr('[data-rejection-history]', 'data-rejection-history'),
    u1Candidate: attr('[data-u1-candidate]', 'data-u1-candidate'),
    u1Save: attr('[data-u1-save]', 'data-u1-save'),
    u1Adapter: attr('[data-u1-adapter]', 'data-u1-adapter'),
    unsupportedError: attr('[data-unsupported-error]', 'data-unsupported-error'),
    patch3Acknowledged: attr('[data-patch3-acknowledged]', 'data-patch3-acknowledged'),
    frozenRecap: attr('[data-frozen-recap]', 'data-frozen-recap'),
    updateText: svg.querySelector('[data-card="hot-update"]')?.textContent.replace(/\\s+/g, ' ').trim() || '',
    capabilityText: (svg.querySelector('[data-card="sampling-capability"]') || svg.querySelector('[data-card="hot-profile"]'))?.textContent.replace(/\\s+/g, ' ').trim() || '',
    recordText: svg.querySelector('[data-card="accepted-record"]')?.textContent.replace(/\\s+/g, ' ').trim() || '',
    replyAText: svg.querySelector('[data-card="reply-a"]')?.textContent.replace(/\\s+/g, ' ').trim() || '',
    replyBText: svg.querySelector('[data-card="reply-b"]')?.textContent.replace(/\\s+/g, ' ').trim() || '',
    boundary: !!svg.querySelector('[data-hot-support-boundary]'),
    documentOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    controlsBottom: controls?.bottom,
    svgHeight: sr.height,
    captionTop: captionRect?.top,
    viewportHeight: innerHeight,
    viewportWidth: innerWidth,
  };
})()`;
new Function(stateExpression);

function checkFrozenPhase(scope, phase, state, lang) {
  if (!state) return fail(scope, `phase ${phase}: no stage`);
  const counter = state.counter?.match(/\d+/g)?.map(Number);
  if (state.phase !== phase || state.finalPhase !== 7 || counter?.[0] !== 3 || counter?.[1] !== 4) {
    fail(scope, `phase ${phase}: wrong identity ${JSON.stringify({ phase: state.phase, final: state.finalPhase, counter: state.counter })}`);
  }
  if (state.aria !== state.captionText) fail(scope, `phase ${phase}: ARIA/caption mismatch`);
  if (state.modelOwner !== 'realtime-deployment' || state.historyOwner !== 'messages-no-model' || state.workNode !== 'unchanged') {
    fail(scope, `phase ${phase}: model/history/work-node ownership missing ${JSON.stringify([state.modelOwner, state.historyOwner, state.workNode])}`);
  }
  const expectedCandidate = phase >= 2 ? 'rejected' : phase === 1 ? 'merged' : 'requested';
  const expectedSave = phase >= 2 ? 'none' : 'pending';
  if (state.u1Candidate !== expectedCandidate || state.u1Save !== expectedSave) {
    fail(scope, `phase ${phase}: wrong whole-candidate state ${JSON.stringify([state.u1Candidate, state.u1Save])}`);
  }
  if (phase >= 2) {
    if (state.u1Adapter !== 'not-called') fail(scope, `phase ${phase}: rejected candidate reached the adapter`);
    for (const text of ['C1', 'other-model', '0.9', 'invalid_state', 'adapter']) {
      if (!state.visibleText.includes(text)) fail(scope, `phase ${phase}: rejected-candidate chain missing ${text}`);
    }
    const noAck = state.viewportWidth > 900 ? 'no session.updated' : lang === 'zh' ? '无回执' : 'no updated';
    if (!state.visibleText.includes(noAck)) fail(scope, `phase ${phase}: rejection acknowledgment boundary missing ${noAck}`);
  }
  const expectedTemperature = phase >= 6 ? '0.9' : '0.8';
  if (state.savedTemperature !== expectedTemperature) fail(scope, `phase ${phase}: saved temperature=${state.savedTemperature}, expected ${expectedTemperature}`);
  if (state.unsupportedError !== (phase >= 4 ? 'not_applicable' : 'pending')) fail(scope, `phase ${phase}: wrong u2 rejection state ${state.unsupportedError}`);
  if (state.patch3Acknowledged !== String(phase >= 6)) fail(scope, `phase ${phase}: wrong u3 acknowledgment state ${state.patch3Acknowledged}`);
  if (state.frozenRecap !== String(phase >= 7)) fail(scope, `phase ${phase}: wrong recap state ${state.frozenRecap}`);
  if (phase >= 7) {
    if (state.rejectionHistory !== 'before=0.8,frozen=0.8,unsupported=0.8,retry=0.9') fail(scope, 'final: partial candidate save in history');
    for (const text of ['C1', 'other-model', 'llm.model', 'history', 'invalid_state']) {
      if (!state.visibleText.includes(text)) fail(scope, `final: causal chain missing ${text}`);
    }
    if (!(state.visibleText.includes('reject whole C1') || state.visibleText.includes('REJECT C1') || state.visibleText.includes('整体拒绝 C1'))) fail(scope, 'final: whole-candidate rejection missing');
  }
  for (const [kind, items] of [['overflow', state.overflow], ['overlap', state.overlaps], ['containment', state.containment], ['color', state.colorFailures]]) {
    if (items.length) fail(scope, `phase ${phase}: ${kind} ${JSON.stringify(items)}`);
  }
  if (state.minFont < 10) fail(scope, `phase ${phase}: font ${state.minFont}`);
  if (state.documentOverflow > 1 || state.captionOverflow > 1) fail(scope, `phase ${phase}: document/caption overflow ${state.documentOverflow}/${state.captionOverflow}`);
  if (state.controlsBottom > state.viewportHeight + 1) fail(scope, `phase ${phase}: controls below viewport ${state.controlsBottom}>${state.viewportHeight}`);
}

function checkPhase(scope, phase, state, lang) {
  if (STEP === 3) return checkFrozenPhase(scope, phase, state, lang);
  if (!state) return fail(scope, `phase ${phase}: no stage`);
  const counter = state.counter?.match(/\d+/g)?.map(Number);
  if (state.phase !== phase || state.finalPhase !== 7 || counter?.[0] !== STEP || counter?.[1] !== 4) {
    fail(scope, `phase ${phase}: wrong identity ${JSON.stringify({ phase: state.phase, final: state.finalPhase, counter: state.counter })}`);
  }
  if (state.aria !== state.captionText) fail(scope, `phase ${phase}: ARIA/caption mismatch`);
  if (state.hotSettings !== 'instructions,sampling') fail(scope, `phase ${phase}: hot declaration missing`);
  if (!state.boundary) fail(scope, `phase ${phase}: unsupported-profile boundary missing`);
  const expectedCapability = phase >= 2 ? 'true' : 'pending';
  const expectedRecord = phase >= 3 ? 'updated' : 'pending';
  if (state.capability !== expectedCapability) fail(scope, `phase ${phase}: capability=${state.capability}, expected ${expectedCapability}`);
  if (state.acceptedRecord !== expectedRecord) fail(scope, `phase ${phase}: record=${state.acceptedRecord}, expected ${expectedRecord}`);
  if (phase >= 3 && state.acceptedInstructions !== 'Answer in Chinese.') fail(scope, `phase ${phase}: accepted instructions missing`);
  const expectedAdapterCall = phase === 2 ? 'update_at_input' : phase === 3 ? 'returned' : 'pending';
  const expectedAdapterInput = phase >= 3 ? 'candidate,accepted_samples' : 'pending';
  const expectedRuntimeSave = phase >= 3 ? 'self.config,self.granted' : 'pending';
  const expectedPublicConfig = phase >= 4 ? 'filtered-candidate' : 'pending';
  if (state.adapterCall !== expectedAdapterCall) fail(scope, `phase ${phase}: adapter call=${state.adapterCall}, expected ${expectedAdapterCall}`);
  if (state.adapterInput !== expectedAdapterInput) fail(scope, `phase ${phase}: adapter input=${state.adapterInput}, expected ${expectedAdapterInput}`);
  if (state.runtimeSave !== expectedRuntimeSave) fail(scope, `phase ${phase}: runtime save=${state.runtimeSave}, expected ${expectedRuntimeSave}`);
  if (state.publicConfig !== expectedPublicConfig) fail(scope, `phase ${phase}: public config=${state.publicConfig}, expected ${expectedPublicConfig}`);
  const orderText = lang === 'zh'
    ? { aBuilt: '请求已构造', aBefore: '先于更新构造', aStable: '不重建', waiting: '等待更新', saved: 'self.config + self.granted', bNext: '下一请求', bReads: '读取新设置' }
    : { aBuilt: 'request built', aBefore: 'built before update', aStable: 'not rebuilt', waiting: 'waits for update', saved: 'self.config + self.granted', bNext: 'next request', bReads: 'reads new settings' };
  const expectedA = phase >= 1 ? orderText.aBefore : orderText.aBuilt;
  if (!state.replyAText.toLowerCase().includes(expectedA.toLowerCase())) fail(scope, `phase ${phase}: reply A construction missing ${expectedA}; got ${state.replyAText}`);
  if (phase >= 1 && !state.replyAText.toLowerCase().includes(orderText.aStable.toLowerCase())) fail(scope, `phase ${phase}: reply A was not marked stable after the update`);
  if (phase < 1 && state.replyAText.toLowerCase().includes(orderText.aStable.toLowerCase())) fail(scope, 'phase 0: reply A claims the update already happened');
  const expectedB = phase >= 6 ? orderText.bReads : orderText.bNext;
  if (!state.replyBText.toLowerCase().includes(expectedB.toLowerCase())) fail(scope, `phase ${phase}: reply B consumer missing ${expectedB}; got ${state.replyBText}`);
  if (phase < 6 && state.replyBText.toLowerCase().includes(orderText.bReads.toLowerCase())) fail(scope, `phase ${phase}: reply B reads values before its request is built`);
  const expectedSaveOrder = phase >= 3 ? orderText.saved : orderText.waiting;
  if (!state.recordText.toLowerCase().includes(expectedSaveOrder.toLowerCase())) fail(scope, `phase ${phase}: session save order missing ${expectedSaveOrder}; got ${state.recordText}`);
  if (phase < 3 && state.recordText.toLowerCase().includes(orderText.saved.toLowerCase())) fail(scope, `phase ${phase}: session record saved too early`);
  if (!state.capabilityText.includes('supports_sampling_updates')) fail(scope, `phase ${phase}: profile capability missing`);
  if (phase < 4 && state.updateText.includes('session.updated')) fail(scope, `phase ${phase}: acknowledgment arrived before the accepted record`);
  if (phase === 1 && !state.updateText.includes('session.update')) fail(scope, 'phase 1: request missing');
  if (phase >= 4 && !state.updateText.includes('session.updated')) fail(scope, `phase ${phase}: acknowledgment missing`);
  const promptShown = phase >= 5;
  if ((state.nextPrompt ?? 'pending') !== (promptShown ? 'Answer in Chinese.' : 'pending')) fail(scope, `phase ${phase}: wrong next-prompt state ${state.nextPrompt}`);
  const bPending = phase < 6;
  if ((state.replyBInstructions ?? 'pending') !== (bPending ? 'pending' : 'Answer in Chinese.') ||
      (state.replyBTemperature ?? 'pending') !== (bPending ? 'pending' : '0.8') ||
      (state.replyBMaxTokens ?? 'pending') !== (bPending ? 'pending' : '128')) {
    fail(scope, `phase ${phase}: wrong reply-B state ${JSON.stringify([state.replyBInstructions, state.replyBTemperature, state.replyBMaxTokens])}`);
  }
  if (state.recap !== String(phase >= 7)) fail(scope, `phase ${phase}: wrong recap state ${state.recap}`);
  const finalRequired = ['ports.hot_settings', 'supports_sampling_updates', 'Answer in English.', '0.2', '64'];
  if (!finalRequired.every((text) => state.visibleText.includes(text))) fail(scope, `phase ${phase}: causal input missing`);
  const acknowledgmentRequired = ['accepted_samples', 'self.config', 'self.granted', 'public_config'];
  if (phase >= 4 && !acknowledgmentRequired.every((text) => state.visibleText.includes(text))) fail(scope, `phase ${phase}: adapter/runtime/public acknowledgment record missing`);
  const plainHot = lang === 'zh' ? '打开后可改' : 'change after opening session';
  if (!state.visibleText.toLowerCase().includes(plainHot.toLowerCase())) fail(scope, `phase ${phase}: plain hot definition missing`);
  for (const [kind, items] of [['overflow', state.overflow], ['overlap', state.overlaps], ['containment', state.containment], ['color', state.colorFailures]]) {
    if (items.length) fail(scope, `phase ${phase}: ${kind} ${JSON.stringify(items)}`);
  }
  if (state.minFont < 10) fail(scope, `phase ${phase}: font ${state.minFont}`);
  if (state.documentOverflow > 1 || state.captionOverflow > 1) fail(scope, `phase ${phase}: document/caption overflow ${state.documentOverflow}/${state.captionOverflow}`);
  if (state.controlsBottom > state.viewportHeight + 1) fail(scope, `phase ${phase}: controls below viewport ${state.controlsBottom}>${state.viewportHeight}`);
}

async function deepCheck(scope, page, lang) {
  await page.press('D');
  await waitFor(page, `document.querySelector('#deep-panel')?.open === true`);
  const result = await page.evaluate(`(() => {
    const panel = document.querySelector('#deep-panel');
    const body = document.querySelector('.deep-body');
    const bodyRect = body.getBoundingClientRect();
    const wide = [...body.querySelectorAll('.katex-display, table')].flatMap((el) => {
      const r = el.getBoundingClientRect();
      return r.left < bodyRect.left - 1 || r.right > bodyRect.right + 1 ? [el.className || el.tagName] : [];
    });
    return {
      expanded: document.querySelector('button.deep')?.getAttribute('aria-expanded'),
      open: panel?.open,
      focusInside: panel?.contains(document.activeElement),
      bodyOverflow: body.scrollWidth - body.clientWidth,
      documentOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      wide,
      text: body.textContent.replace(/\\s+/g, ' ').trim(),
    };
  })()`);
  const stage = await page.evaluate(stateExpression);
  result.stageMinFont = stage?.minFont;
  result.stageCaptionOverflow = stage?.captionOverflow;
  if (stage?.minFont < 10) fail(scope, `drawer-open stage font ${stage.minFont}`);
  if (stage?.viewportWidth > 900 && stage.captionOverflow > 1) fail(scope, `drawer-open caption overflow ${stage.captionOverflow}`);
  if (result.expanded !== 'true' || !result.open || !result.focusInside) fail(scope, `drawer did not open with focus ${JSON.stringify(result)}`);
  if (result.bodyOverflow > 1 || result.documentOverflow > 1 || result.wide.length) fail(scope, `drawer overflow ${JSON.stringify(result)}`);
  const requiredDeep = STEP === 3
    ? ['session.model', 'llm.model', 'ChatMessage', 'C1', 'other-model', 'adapter', 'CONFIGURE', 'grant()', 'max_new_tokens']
    : ['ports.hot_settings', 'supports_sampling_updates', 'sampling', 'Answer in Chinese.', 'adapter.update_at_input', 'accepted_samples', 'self.config', 'self.granted', 'public_config'];
  for (const text of requiredDeep) {
    if (!result.text.includes(text)) fail(scope, `drawer missing ${text}`);
  }
  if (STEP === 2 && lang === 'zh' && !result.text.includes('不支持热 sampling')) fail(scope, 'drawer missing unsupported-profile boundary');
  await page.screenshot().then((png) => writeFileSync(join(OUT, `${LABEL}-${scope}-deep.png`), png));
  await page.press('Escape');
  await waitFor(page, `document.querySelector('#deep-panel')?.open !== true`);
  const focusReturned = await page.evaluate(`document.activeElement === document.querySelector('button.deep')`);
  if (!focusReturned) fail(scope, 'drawer focus did not return to Deep dive');
  return { ...result, text: undefined, focusReturned };
}

try {
  const normalScopes = QUICK ? [
    { lang: 'en', width: 1440, entry: 'direct' },
    { lang: 'zh', width: 390, entry: 'direct' },
  ] : ['en', 'zh'].flatMap((lang) => [1440, 360, 390, 430].flatMap((width) => ['direct', 'prev'].map((entry) => ({ lang, width, entry }))));
  const reducedScopes = QUICK ? [] : [
    { lang: 'en', width: 1440, entry: 'direct', reduced: true },
    { lang: 'zh', width: 390, entry: 'direct', reduced: true },
  ];
  for (const item of [...normalScopes, ...reducedScopes]) {
    const { lang, width, entry, reduced = false } = item;
    const height = width === 1440 ? 900 : 844;
    const scope = `${lang}-${width}-${entry}${reduced ? '-reduced' : ''}`;
    const page = await browser.tab({ width, height, mobile: width < 600, reducedMotion: reduced });
    const entryRows = [];
    try {
      await page.goto(`${BASE}?step=${STEP - 1}`);
      await page.evaluate(`localStorage.setItem('lang','${lang}'); localStorage.setItem('deep','0')`);
      if (entry === 'prev') {
        await page.goto(`${BASE}?step=${STEP - 1}`);
        await waitFor(page, `document.querySelector('figure.viz')?.dataset.animationStep === '${STEP - 2}' && /\\d+/.test(document.querySelector('.counter')?.textContent || '')`);
        await sleep(900);
        await page.press('ArrowRight');
      } else {
        await page.goto(`${BASE}?step=${STEP}`);
      }
      await waitFor(page, `document.querySelector('figure.viz')?.dataset.animationStep === '${STEP - 1}'`);
      let previousSignature = '';
      const last = reduced ? 0 : 7;
      for (const target of reduced ? [7] : Array.from({ length: last + 1 }, (_, i) => i)) {
        await waitFor(page, `(() => { const f = document.querySelector('figure.viz'); return f?.dataset.animationStep === '${STEP - 1}' && f.dataset.animationPhase === '${target}'; })()`);
        await sleep(400);
        const state = await page.evaluate(stateExpression);
        checkPhase(scope, target, state, lang);
        const signature = JSON.stringify([state?.visibleText, state?.capability, state?.acceptedRecord, state?.nextPrompt, state?.replyBTemperature, state?.recap, state?.u1Candidate, state?.savedTemperature, state?.unsupportedError, state?.frozenRecap]);
        if (!reduced && target > 0 && signature === previousSignature) fail(scope, `phase ${target}: mechanism did not change`);
        previousSignature = signature;
        entryRows.push({ phase: target, ...state });
        writeFileSync(join(OUT, `${LABEL}-${scope}-p${target}.png`), await page.screenshot());
      }
      if (!reduced) {
        await waitFor(page, `document.querySelector('figure.viz')?.dataset.animationPhase === '7'`);
        deepRows.push({ scope, ...(await deepCheck(scope, page, lang)) });
      }
    } catch (error) {
      fail(scope, error.stack || error.message);
    } finally {
      rows.push(...entryRows);
      await page.close();
    }
  }
} finally {
  browser.close();
}

const report = { label: LABEL, step: STEP, quick: QUICK, entries: QUICK ? 2 : 18, stageStates: rows.length, deepStates: deepRows.length, failures, states: rows, deep: deepRows };
writeFileSync(join(OUT, `${LABEL}-report.json`), JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify({ entries: report.entries, stageStates: report.stageStates, deepStates: report.deepStates, failures }, null, 2));
if (failures.length) process.exitCode = 1;
