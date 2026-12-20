import { mkdirSync, writeFileSync } from 'node:fs';
import { launch, sleep } from '../../scripts/lib/browser.mjs';

const BASE = process.env.BASE || 'http://localhost:4986/learning-sglang/omni/ch/19-session-node-replacement/';
const STEP = Number(process.env.STEP || 2);
const TOTAL = Number(process.env.TOTAL || 2);
const FINAL_PHASE = STEP === 1 ? 4 : STEP === 2 ? 10 : STEP === 4 ? 6 : 5;
const OUT = new URL('./omni19-audit/', import.meta.url).pathname;
mkdirSync(OUT, { recursive: true });
const browser = await launch({ port: 0 });
const failures = [];
const stageEntries = [];
const deepEntries = [];
const fail = (scope, message) => failures.push(`${scope}: ${message}`);
const counterText = `0${STEP} / 0${TOTAL}`;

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
  const vars = new Set();
  for (const el of svg.querySelectorAll('*')) for (const name of ['fill', 'stroke']) {
    const match = (el.getAttribute(name) || '').match(/var\\((--[^,)]+)\\)/);
    if (match) vars.add(match[1]);
  }
  const undefinedVars = [...vars].filter((name) => !getComputedStyle(svg).getPropertyValue(name).trim());
  const firstFill = fig.querySelector('rect') ? getComputedStyle(fig.querySelector('rect')).fill : null;
  const controls = document.querySelector('.controls')?.getBoundingClientRect();
  const counter = document.querySelector('.counter')?.getBoundingClientRect();
  const captionEl = document.querySelector('.caption');
  const value = (selector, attr) => fig.querySelector(selector)?.getAttribute(attr) ?? 'missing';
  return {
    phase: +fig.dataset.animationPhase,
    finalPhase: +fig.dataset.animationFinalPhase,
    counter: document.querySelector('.counter')?.textContent.replace(/\\s+/g, ' ').trim(),
    aria: svg.getAttribute('aria-label'),
    captionText: captionEl?.textContent.replace(/\\s+/g, ' ').trim(),
    captionOverflow: captionEl ? captionEl.scrollHeight - captionEl.clientHeight : null,
    visibleText: texts.map((r) => r.text).join(' | '),
    minFont: texts.length ? Math.min(...texts.map((r) => r.size)) : null,
    overflow, overlaps, footnoteCollisions, undefinedVars, firstFill,
    handoff: value('[data-session-handoff]', 'data-session-handoff'),
    openPatch: value('[data-node-open-patch]', 'data-node-open-patch'),
    overlay: value('[data-node-overlay]', 'data-node-overlay'),
    activePause: value('[data-node-active-pause]', 'data-node-active-pause'),
    profilePause: value('[data-node-profile-pause]', 'data-node-profile-pause'),
    nodeRecap: value('[data-node-recap]', 'data-node-recap'),
    configureRecap: value('[data-node-configure-recap]', 'data-node-configure-recap'),
    request: value('[data-node-configure-request]', 'data-node-configure-request'),
    active: value('[data-node-active-config]', 'data-node-active-config'),
    pending: value('[data-node-pending-config]', 'data-node-pending-config'),
    configured: value('[data-node-configured]', 'data-node-configured'),
    earlyClose: value('[data-node-early-close]', 'data-node-early-close'),
    cRequest: value('[data-node-c-request]', 'data-node-c-request'),
    cPending: value('[data-node-c-pending]', 'data-node-c-pending'),
    cHeadingPending: value('[data-node-c-heading-pending]', 'data-node-c-heading-pending'),
    cConfigured: value('[data-node-c-configured]', 'data-node-c-configured'),
    cReply: value('[data-node-c-reply-state]', 'data-node-c-reply-state'),
    cSession: value('[data-session-id="C"]', 'data-session-id'),
    cReplyId: value('[data-reply-id="C"]', 'data-reply-id'),
    reply: value('[data-node-reply-state]', 'data-node-reply-state'),
    replaceRequest: value('[data-node-replace-request]', 'data-node-replace-request'),
    oldState: value('[data-node-old-state]', 'data-node-old-state'),
    nextState: value('[data-node-next-state]', 'data-node-next-state'),
    operation: value('[data-node-operation]', 'data-node-operation'),
    adoptOperation: value('[data-node-adopt-operation]', 'data-node-adopt-operation'),
    sessionLanguage: value('[data-node-session-language]', 'data-node-session-language'),
    languageState: value('[data-node-language-state]', 'data-node-language-state'),
    sentenceLanguage: value('[data-node-sentence-language]', 'data-node-sentence-language'),
    sessionId: value('[data-session-id]', 'data-session-id'),
    replyId: value('[data-reply-id]', 'data-reply-id'),
    replyIds: value('[data-reply-ids]', 'data-reply-ids'),
    replyRole: value('[data-reply-role]', 'data-reply-role'),
    replyBSession: value('[data-reply-id="B"]', 'data-session-id'),
    replyBRole: value('[data-reply-id="B"]', 'data-reply-role'),
    promptTarget: value('[data-prompt-target]', 'data-prompt-target'),
    inputKind: value('[data-input-kind]', 'data-input-kind'),
    replyBText: value('[data-node-reply-b-text]', 'data-node-reply-b-text'),
    documentOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    controlsBottom: controls?.bottom,
    counterBottom: counter?.bottom,
    svgHeight: sr.height,
    captionY: captionEl?.getBoundingClientRect().y,
    controlsY: controls?.y,
    documentHeight: document.documentElement.scrollHeight,
    viewportHeight: innerHeight,
  };
})()`;
new Function(stateExpression);

async function stageEntry(lang, width, height, entry, reduced = false) {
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
      await waitFor(page, `document.querySelector('figure.viz')?.dataset.animationStep === '${STEP - 2}'`);
      await sleep(500);
      await page.press('ArrowRight');
    }
    await waitFor(page, `document.querySelector('figure.viz')?.dataset.animationStep === '${STEP - 1}'`);
    const seen = new Set();
    const started = Date.now();
    while (Date.now() - started < 25000) {
      let state = await page.evaluate(stateExpression);
      if (!state) throw new Error('missing figure');
      if (!seen.has(state.phase)) {
        await sleep(350);
        state = await page.evaluate(stateExpression);
        seen.add(state.phase);
        states.push(state);
        signatures.add([state.handoff, state.openPatch, state.overlay, state.activePause, state.profilePause, state.nodeRecap, state.configureRecap, state.request, state.active, state.pending, state.configured, state.earlyClose, state.cRequest, state.cPending, state.cHeadingPending, state.cConfigured, state.cReply, state.cSession, state.cReplyId, state.reply, state.replaceRequest, state.oldState, state.nextState, state.operation, state.adoptOperation, state.sessionLanguage, state.languageState, state.sentenceLanguage, state.sessionId, state.replyId, state.replyIds, state.replyRole, state.replyBSession, state.replyBRole, state.promptTarget, state.inputKind, state.replyBText].join('|'));
        if (state.counter !== counterText) fail(scope, `counter ${state.counter}, expected ${counterText}`);
        if (state.aria !== state.captionText) fail(scope, `ARIA/caption mismatch phase ${state.phase}`);
        for (const item of state.overflow) fail(scope, `phase ${state.phase} overflow ${JSON.stringify(item)}`);
        for (const item of state.overlaps) fail(scope, `phase ${state.phase} overlap ${JSON.stringify(item)}`);
        for (const item of state.footnoteCollisions) fail(scope, `phase ${state.phase} footnote collision ${JSON.stringify(item)}`);
        for (const name of state.undefinedVars) fail(scope, `undefined colour ${name}`);
        if (state.firstFill === 'rgb(0, 0, 0)') fail(scope, 'shape fell back to black');
        if (state.documentOverflow > 1 || state.captionOverflow > 1) fail(scope, `page=${state.documentOverflow} caption=${state.captionOverflow}`);
        if (state.minFont < 10) fail(scope, `phase ${state.phase} font ${state.minFont}`);
        if (width < 600 && (state.controlsBottom > height + 1 || state.counterBottom > height + 1)) fail(scope, `controls below viewport ${state.controlsBottom}/${state.counterBottom}>${height}`);
        if (STEP === 1) {
          const expectedMap = lang === 'zh'
            ? (width < 600 ? 'S + A/B = Ch.18 模型回答 · prompt → B' : '同一个 S 和回答 A/B 来自 CH.18 · A = 当前模型输出 · B = 下一模型输出')
            : (width < 600 ? 'S + A/B = Ch.18 model replies · prompt → B' : 'SAME S + REPLIES A/B FROM CH.18 · A = current model output · B = next model output');
          if (state.sessionId !== 'S' || state.replyIds !== 'A,B' || state.replyRole !== 'model-output' || state.promptTarget !== 'reply-b' || !state.visibleText.includes(expectedMap)) {
            fail(scope, `phase ${state.phase} identity map ${JSON.stringify({ session: state.sessionId, replies: state.replyIds, role: state.replyRole, prompt: state.promptTarget, expectedMap })}`);
          }
        } else if (STEP === 2 || STEP === 4) {
          if (state.sessionId !== 'S' || state.replyId !== 'A' || state.replyRole !== 'model-output') fail(scope, `phase ${state.phase} lost S/A identity`);
        } else if (STEP === 3) {
          if (state.sessionId !== 'S' || state.replyId !== 'A' || state.replyRole !== 'model-output' || state.replyBSession !== 'S' || state.replyBRole !== 'model-output' || state.inputKind !== 'model-reply-text' || state.replyBText !== '你好，又见面了。') {
            fail(scope, `phase ${state.phase} identity chain ${JSON.stringify({ session: state.sessionId, reply: state.replyId, role: state.replyRole, bSession: state.replyBSession, bRole: state.replyBRole, input: state.inputKind, text: state.replyBText })}`);
          }
          if ((reduced || state.phase >= 1) && !state.visibleText.includes('你好，又见面了。')) fail(scope, `phase ${state.phase} B output text not visible`);
          if (state.visibleText.includes('Hello again.') || state.visibleText.includes('NEXT INPUT')) fail(scope, `phase ${state.phase} ambiguous old B input remains`);
        }
        if (STEP === 1) {
          const expectedOpenPatch = reduced || state.phase >= 1 ? 'shown' : 'hidden';
          const expectedOverlay = reduced || state.phase >= 2 ? 'applied' : 'waiting';
          const expectedActivePause = reduced || state.phase >= 3 ? '400' : 'not-created';
          const expectedRecap = reduced || state.phase >= 4 ? 'true' : 'false';
          if (state.handoff !== 'ch18-step4-back-to-open' || state.openPatch !== expectedOpenPatch || state.overlay !== expectedOverlay || state.activePause !== expectedActivePause || state.profilePause !== '200' || state.nodeRecap !== expectedRecap) {
            fail(scope, `phase ${state.phase} mechanism ${JSON.stringify({ handoff: state.handoff, openPatch: state.openPatch, overlay: state.overlay, activePause: state.activePause, profilePause: state.profilePause, recap: state.nodeRecap })}`);
          }
        } else if (STEP === 4) {
          const statesByPhase = ['before', 'copying', 'copied', 'started', 'public-test', 'auto-counterexample', 'recap'];
          const expectedOperation = reduced ? 'recap' : statesByPhase[state.phase];
          const expectedSessionLanguage = reduced || state.phase >= 2 ? 'Chinese' : 'None';
          const expectedLanguageState = reduced ? 'recap' : statesByPhase[state.phase];
          const expectedSentenceLanguage = reduced || state.phase >= 6 ? 'Chinese+English' : state.phase === 5 ? 'English' : state.phase === 4 ? 'Chinese' : 'not-checked';
          if (state.adoptOperation !== expectedOperation || state.sessionLanguage !== expectedSessionLanguage || state.languageState !== expectedLanguageState || state.sentenceLanguage !== expectedSentenceLanguage) {
            fail(scope, `phase ${state.phase} mechanism ${JSON.stringify({ operation: state.adoptOperation, sessionLanguage: state.sessionLanguage, languageState: state.languageState, sentenceLanguage: state.sentenceLanguage })}`);
          }
          if (!reduced && state.phase === 4) {
            const required = width < 600
              ? [lang === 'zh' ? '测试 ≠ S' : 'TEST ≠ S', 'first→replacement(voice="b")', 'first.session_language="Chinese"', 'adopt(first)', '"1, 2, 3."→Chinese', lang === 'zh' ? '未运行' : 'not run']
              : [lang === 'zh' ? '公开测试 · 独立于 S · 未运行' : 'PUBLIC TEST · INDEPENDENT OF S · NOT RUN', 'first.session_language="Chinese"', 'replacement(voice="b").adopt(first)', 'replacement.sentence_language("1, 2, 3.") = "Chinese"'];
            for (const text of required) if (!state.visibleText.includes(text)) fail(scope, `phase 4 independent test identity missing ${text}`);
            if (state.visibleText.includes('replacement.sentence_language("1, 2, 3.") = "Chinese" · 600')) fail(scope, 'public test incorrectly inherits S pause');
          }
          if (!reduced && state.phase === 5) {
            const required = width < 600
              ? [lang === 'zh' ? '测试 ≠ S' : 'TEST ≠ S', 'synthesizer', 'session_language="Chinese"', '"Hello there."→English', lang === 'zh' ? '未运行' : 'not run']
              : [lang === 'zh' ? '另一个公开测试' : 'ANOTHER PUBLIC TEST', 'session_language="Chinese"', 'synthesizer.sentence_language("Hello there.") = "English"', lang === 'zh' ? '独立于 S' : 'independent of S'];
            for (const text of required) if (!state.visibleText.includes(text)) fail(scope, `phase 5 auto counterexample missing ${text}`);
          }
        } else if (STEP === 3) {
          const expectedRequest = reduced || state.phase >= 1 ? 'shown' : 'hidden';
          const expectedOldState = reduced || state.phase >= 4 ? 'closed' : 'open';
          const expectedNextState = reduced || state.phase >= 5 ? 'active' : state.phase === 4 ? 'swapped' : state.phase === 3 ? 'adopted' : state.phase === 2 ? 'built' : state.phase === 1 ? 'taken' : 'pending';
          const expectedPending = reduced || state.phase >= 1 ? 'none' : '600';
          const expectedOperation = reduced ? 'done' : ['waiting', 'apply', 'build', 'adopt', 'close', 'done'][state.phase];
          const expectedReply = reduced || state.phase >= 5 ? 'reply-b-600' : 'reply-a-done';
          if (state.replaceRequest !== expectedRequest || state.oldState !== expectedOldState || state.nextState !== expectedNextState || state.pending !== expectedPending || state.operation !== expectedOperation || state.reply !== expectedReply) {
            fail(scope, `phase ${state.phase} mechanism ${JSON.stringify({ request: state.replaceRequest, old: state.oldState, next: state.nextState, pending: state.pending, operation: state.operation, reply: state.reply })}`);
          }
          if (!reduced && state.phase === 2) {
            const required = lang === 'zh' ? ['创建并接入', '旧节点保持打开', '尚未 adopt'] : ['build + place', 'old stays open', 'adopt not run'];
            for (const text of required) if (!state.visibleText.includes(text)) fail(scope, `phase 2 build/adopt boundary missing ${text}`);
          }
          if (!reduced && state.phase === 3) {
            const required = lang === 'zh' ? ['replacement.adopt(', '旧节点打开', '新节点未启动', '已 adopt'] : ['replacement.adopt(', 'old open', 'new not started', 'ADOPTED'];
            for (const text of required) if (!state.visibleText.includes(text)) fail(scope, `phase 3 adoption evidence missing ${text}`);
          }
          if (!reduced && state.phase === 4) {
            const required = lang === 'zh' ? ['交换', '取消并等待', 'previous.close()', '已交换'] : ['swap', 'cancel + wait', 'previous.close()', 'SWAPPED'];
            for (const text of required) if (!state.visibleText.includes(text)) fail(scope, `phase 4 swap/close evidence missing ${text}`);
          }
        } else {
          const expectedRequest = reduced || state.phase >= 1 ? 'shown' : 'hidden';
          const expectedPending = reduced || state.phase >= 2 ? '600' : 'none';
          const expectedConfigured = reduced ? 'accepted' : state.phase === 3 ? 'configured' : state.phase >= 4 ? 'accepted' : 'hidden';
          const expectedReply = reduced || state.phase >= 4 ? 'continues-400' : 'playing-400';
          const expectedRecap = reduced || state.phase >= 10 ? 'true' : 'false';
          const expectedEarlyClose = reduced || state.phase >= 9 ? 'closed-no-replacement' : state.phase >= 5 ? 'open' : 'hidden';
          const expectedCRequest = reduced || state.phase >= 5 ? 'shown' : 'hidden';
          const expectedCPending = reduced || state.phase >= 6 ? '600' : 'none';
          const expectedCConfigured = reduced ? 'accepted' : state.phase === 7 ? 'configured' : state.phase >= 8 ? 'accepted' : 'hidden';
          const expectedCHeadingPending = reduced || state.phase >= 9 ? 'closed' : state.phase >= 6 ? '600' : 'none';
          const expectedCReply = reduced || state.phase >= 9 ? 'closed' : 'playing-400';
          const expectedCSession = reduced || state.phase >= 5 ? 'C' : 'missing';
          if (state.request !== expectedRequest || state.active !== '400' || state.pending !== expectedPending || state.configured !== expectedConfigured || state.earlyClose !== expectedEarlyClose || state.cRequest !== expectedCRequest || state.cPending !== expectedCPending || state.cHeadingPending !== expectedCHeadingPending || state.cConfigured !== expectedCConfigured || state.cReply !== expectedCReply || state.cSession !== expectedCSession || state.cReplyId !== expectedCSession || state.reply !== expectedReply || state.configureRecap !== expectedRecap) {
            fail(scope, `phase ${state.phase} mechanism ${JSON.stringify({ request: state.request, active: state.active, pending: state.pending, configured: state.configured, earlyClose: state.earlyClose, cRequest: state.cRequest, cPending: state.cPending, cHeadingPending: state.cHeadingPending, cConfigured: state.cConfigured, cReply: state.cReply, cSession: state.cSession, cReplyId: state.cReplyId, reply: state.reply, recap: state.configureRecap })}`);
          }
        }
        const finalRequired = STEP === 1
          ? (lang === 'zh' ? ['400 ms', '200 ms', '不重启', width < 600 ? 'Ch.18 Step 4' : 'Ch. 18 Step 4', 'params.nodes.tts', 'profile', '模型', 'prompt'] : ['400 ms', '200 ms', 'no restart', width < 600 ? 'Ch.18 Step 4' : 'Ch. 18 Step 4', 'params.nodes.tts', 'profile', 'model', 'prompt'])
          : STEP === 4
            ? (lang === 'zh'
              ? ['Chinese', 'English', 'session_language', '600 ms', '复制', 'profile 200', 'open 400', 'pending 600', 'active 600', 'S ·', '回答 A', '1, 2, 3.', 'Hello there.', '独立', 'realtime', 'first/replacement', 'synthesizer', width < 600 ? '三组结果' : '三组关闭结果']
              : ['Chinese', 'English', 'session_language', '600 ms', 'copied', 'profile 200', 'open 400', 'pending 600', 'active 600', 'S ·', width < 600 ? 'reply A done' : 'REPLY A', '1, 2, 3.', 'Hello there.', 'first/replacement', 'synthesizer', width < 600 ? 'new realtime close' : 'new /v1/realtime example', width < 600 ? '3 groups' : '3 close-result groups'])
            : STEP === 3
              ? (lang === 'zh' ? ['400 ms', '600 ms', '创建', 'replacement.adopt', '复制', '交换', '取消', '关闭旧节点', '启动新节点', 'settings=600', '你好，又见面了。', '回答 B', 'A 结束', 'S ·', width < 600 ? 'pending none' : 'pending = 已清空'] : ['400 ms', '600 ms', 'build', 'replacement.adopt', 'copy', 'swap', 'cancel', 'close old', 'start new', 'settings=600', '你好，又见面了。', 'REPLY B', width < 600 ? 'A DONE' : 'REPLY A DONE', 'S ·', width < 600 ? 'pending none' : 'pending = none'])
              : (lang === 'zh' ? ['400 ms', '600 ms', '200 ms', 'append', 'payload.type=configure', 'ComponentSession', 'configured', width < 600 ? '输出读取器' : 'session 输出读取器', 'ComponentHooks', 'accepted', '客户端', 'pending', '回答 A', 'S ·'] : ['400 ms', '600 ms', '200 ms', 'append', 'payload.type=configure', 'ComponentSession', 'configured', width < 600 ? 'output reader' : 'session output reader', 'ComponentHooks', 'accepted', 'client', 'pending', 'REPLY A', 'S ·']);
        if (state.phase === FINAL_PHASE) for (const required of finalRequired) {
          if (!state.visibleText.toLowerCase().includes(required.toLowerCase())) fail(scope, `final missing ${required}`);
        }
        if (STEP === 2 && state.phase === FINAL_PHASE) {
          const earlyRequired = width < 600
            ? (lang === 'zh'
              ? ['C 已关闭', '接受的 600 ms 没有重建', 'C append', 'payload.type=configure', 'pending: nodes.tts.sentence_pause_ms=600', 'C session：configured', 'C hooks：accepted', 'registry：C 已移除', 'input task：cancel + await = 停止并等待', '旧 400 关闭', 'pending 未用', '无新 TTS', '600−400=200 ms', '何时替换']
              : ['C CLOSED', 'accepted 600 ms did not rebuild', 'C append', 'payload.type=configure', 'pending: nodes.tts.sentence_pause_ms=600', 'C session: configured', 'C hooks: accepted', 'registry: C removed', 'input task: cancel + await = stop + wait', 'old 400 closed', 'pending unused', 'no new TTS', '600−400=200 ms', 'when replace'])
            : (lang === 'zh'
              ? ['C · 独立反例 · 已关闭', '接受的 600 ms 没有重建', 'C append', 'payload.type=configure', 'C pending: nodes.tts.sentence_pause_ms=600', 'C ComponentSession', 'configured', 'C ComponentHooks.append', 'accepted', 'C 关闭：从 session 注册表移除 C', 'C 输入 task：cancel + await = 停止并等待结束', 'C 旧 400 关闭', 'pending 600 未用', '无新 TTS', '接受不会回头重建当前请求']
              : ['C · INDEPENDENT · CLOSED', 'accepted 600 ms did not rebuild', 'C append', 'payload.type=configure', 'C pending: nodes.tts.sentence_pause_ms=600', 'C ComponentSession', 'configured', 'C ComponentHooks.append', 'accepted', 'C close: remove C from session registry', 'C input task: cancel + await = stop and wait for it to end', 'C old 400 closed', 'pending 600 unused', 'no new TTS', 'acceptance never rebuilt its active request']);
          for (const required of earlyRequired) if (!state.visibleText.toLowerCase().includes(required.toLowerCase())) fail(scope, `final early-close evidence missing ${required}`);
        }
        if (states.length === 1 && ((lang === 'en' && width === 1440) || (lang === 'zh' && width === 390))) writeFileSync(`${OUT}s${STEP}-${scope}-early.png`, await page.screenshot());
        if (((STEP === 4 && [4, 5].includes(state.phase)) || (STEP === 2 && [5, 8, 9].includes(state.phase))) && ((lang === 'en' && width === 1440) || (lang === 'zh' && width === 390))) writeFileSync(`${OUT}s${STEP}-${scope}-p${state.phase}.png`, await page.screenshot());
        if (state.phase === FINAL_PHASE && ((lang === 'en' && width === 1440) || (lang === 'zh' && width === 390))) writeFileSync(`${OUT}s${STEP}-${scope}-final.png`, await page.screenshot());
      }
      if (seen.has(FINAL_PHASE) || (reduced && seen.size)) break;
      await sleep(80);
    }
    if (!reduced && seen.size !== FINAL_PHASE + 1) fail(scope, `expected ${FINAL_PHASE + 1} phases, got ${[...seen]}`);
    if (reduced && (!seen.has(FINAL_PHASE) || states.length !== 1)) fail(scope, 'reduced motion did not land directly on final phase');
    if (signatures.size < (reduced ? 1 : FINAL_PHASE + 1)) fail(scope, 'mechanism evidence did not change');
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
    await waitFor(page, `(() => { const f = document.querySelector('figure.viz'); return f && f.dataset.animationPhase === f.dataset.animationFinalPhase; })()`, 25000);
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
      const mathOverflow = [...body.querySelectorAll('.katex')].map((el) => {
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
        formulaOverflow, mathOverflow, mathCount: body.querySelectorAll('.katex').length, tableOverflow,
        rawMath: visibleBody.textContent.includes('$$'),
        katexErrors: body.querySelectorAll('.katex-error').length,
        minStageFont: Math.min(...figures),
        captionOverflow: caption.scrollHeight - caption.clientHeight,
        heading: body.querySelector('h2')?.textContent,
        bodyText: body.textContent.replace(/\\s+/g, ' ').trim(),
        counter: document.querySelector('.counter')?.textContent.replace(/\s+/g, ' ').trim(),
      };
    })()`);
    if (record.expanded !== 'true' || !record.open || !record.focusInside) fail(scope, 'drawer identity or focus failed');
    if (record.counter !== counterText || !record.heading?.includes(lang === 'zh' ? `第 ${STEP} 步` : `Step ${STEP}`)) fail(scope, `wrong drawer step: ${record.counter} ${record.heading}`);
    const deepRequired = STEP === 1
      ? (lang === 'zh' ? ['相同记录', '下一 prompt', '模型回答 A', '模型回答 B'] : ['same records from Ch. 18', 'next prompt', 'model reply A', 'model reply B'])
      : STEP === 2
        ? (lang === 'zh' ? ['同一个当前模型回答', '同一个 session S', 'payload.type=configure', '输出读取器', 'ComponentHooks.append', 'accepted', '两个消费者', '带独立边框的 C 卡', 'C 展示自己的 append', 'registry', 'input task', 'cancel + await', 'ComponentHooks.close', 'ComponentSession.close', 'apply_pending', '不会回头重建', 'C 保持关闭'] : ['same current model reply from Ch. 18', 'same session S', 'payload.type=configure', 'session output reader', 'ComponentHooks.append', 'accepted', 'both consumers', 'separate bordered C card', 'shows its own append', 'registry', 'input task', 'cancel + await', 'ComponentHooks.close', 'ComponentSession.close', 'never calls apply_pending', 'did not retroactively rebuild', 'C remains closed'])
        : STEP === 3
          ? (lang === 'zh' ? ['你好，又见面了。', '下一 prompt', '模型输出', 'append', 'replacement.adopt(self.component)', 'self.settings = settings', 'previous, self.component = self.component, replacement', '交换两个对象', '取消并等待', 'previous.close()', 'start()'] : ['你好，又见面了。', 'next prompt', 'model-output text', 'append', 'replacement.adopt(self.component)', 'self.settings = settings', 'previous, self.component = self.component, replacement', 'swaps the two objects', 'cancelled and awaited', 'previous.close()', 'start()'])
          : STEP === 4
            ? (lang === 'zh'
              ? ['session S', '模型回答 A', 'first.session_language="Chinese"', 'voice="b"', 'replacement.sentence_language("1, 2, 3.")="Chinese"', 'synthesizer.sentence_language("Hello there.")="English"', '两个公开测试都不设置这个停顿', '三组结果']
              : ['Session S', 'model reply A', 'first.session_language="Chinese"', 'voice="b"', 'replacement.sentence_language("1, 2, 3.")="Chinese"', 'synthesizer.sentence_language("Hello there.")="English"', 'Neither public test sets that pause', 'three result groups'])
            : [];
    for (const required of deepRequired) if (!record.bodyText.includes(required)) fail(scope, `deep missing identity ${required}`);
    if (record.bodyText.includes('Hello again.')) fail(scope, 'deep retains ambiguous old B text');
    if (record.bodyOverflow > 1 || record.documentOverflow > 1 || record.captionOverflow > 1) fail(scope, `drawer overflow body=${record.bodyOverflow} page=${record.documentOverflow} caption=${record.captionOverflow}`);
    if (!record.mathCount || record.formulaOverflow.some((n) => n > 1) || record.mathOverflow.some((n) => n > 1) || record.tableOverflow.some((n) => n > 1)) fail(scope, 'formula or table overflow');
    if (record.rawMath || record.katexErrors) fail(scope, 'raw math or KaTeX error');
    if (record.minStageFont < 10) fail(scope, `drawer-open stage font ${record.minStageFont}`);
    await page.press('Tab');
    const tabInside = await page.evaluate(`document.querySelector('#deep-panel').contains(document.activeElement)`);
    if (!tabInside) fail(scope, 'Tab escaped drawer');
    if ((lang === 'en' && width === 1440) || (lang === 'zh' && width === 390)) writeFileSync(`${OUT}s${STEP}-${scope}.png`, await page.screenshot());
    await page.press('Escape');
    await waitFor(page, `!document.querySelector('#deep-panel')?.open && document.activeElement?.classList.contains('deep')`);
    deepEntries.push({ scope, lang, width, height, ...record, tabInside });
  } catch (error) {
    fail(scope, error.stack || error.message);
  } finally {
    await page.close();
  }
}

try {
  const configs = [
    { lang: 'en', width: 1440, height: 900, entry: 'direct' },
    { lang: 'en', width: 1440, height: 900, entry: 'previous' },
    { lang: 'zh', width: 1440, height: 900, entry: 'direct' },
    { lang: 'zh', width: 1440, height: 900, entry: 'previous' },
    { lang: 'zh', width: 360, height: 844, entry: 'direct' },
    { lang: 'zh', width: 390, height: 844, entry: 'direct' },
    { lang: 'zh', width: 390, height: 844, entry: 'previous' },
    { lang: 'zh', width: 430, height: 844, entry: 'direct' },
    { lang: 'en', width: 360, height: 844, entry: 'direct' },
    { lang: 'en', width: 390, height: 844, entry: 'direct' },
    { lang: 'en', width: 430, height: 844, entry: 'direct' },
    { lang: 'en', width: 1440, height: 900, entry: 'direct', reduced: true },
    { lang: 'zh', width: 390, height: 844, entry: 'direct', reduced: true },
  ];
  for (const config of configs.filter((config) => STEP !== 1 || config.entry !== 'previous')) await stageEntry(config.lang, config.width, config.height, config.entry, !!config.reduced);
  for (const lang of ['en', 'zh']) for (const width of [1440, 360, 390, 430]) await deepEntry(lang, width, width === 1440 ? 900 : 844);
} finally {
  await browser.close();
}

const stageStateCount = stageEntries.reduce((sum, entry) => sum + entry.states.length, 0);
const report = {
  step: STEP,
  totalSteps: TOTAL,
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
writeFileSync(`${OUT}report-s${STEP}.json`, JSON.stringify(report, null, 2));
console.log(JSON.stringify({ stageEntries: stageEntries.length, stageStateCount, reducedStates: report.reducedStates, deepEntries: deepEntries.length, census: report.census, minDesktopFont: report.minDesktopFont, minPhoneFont: report.minPhoneFont, maxPhoneControlsBottom: report.maxPhoneControlsBottom, failures }, null, 2));
if (failures.length) process.exitCode = 1;
