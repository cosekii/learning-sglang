import { mkdirSync, writeFileSync } from 'node:fs';
import { launch, sleep } from './lib/browser.mjs';

const BASE = process.env.BASE || 'http://localhost:4969/learning-sglang/omni/ch/14-slow-reader-backpressure/';
const LABEL = process.env.LABEL || 'after';
const QUICK = process.env.QUICK === '1';
const NEGATIVE = process.env.NEGATIVE === '1';
const STEPS = (process.env.STEPS || '1,3,5').split(',').map(Number);
const FINDING = process.env.FINDING || 'Omni-172';
const FINAL_PHASE = { 1: 3, 2: 3, 3: 3, 5: 3, 6: 4, 7: 5, 8: 7 };
const OUT = process.env.AUDIT_OUT || new URL('../.bot/out/omni172-delivery-chain/', import.meta.url).pathname;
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
    await sleep(60);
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
  const containment = [...svg.querySelectorAll('g[data-card]')].flatMap((card) => {
    const box = card.querySelector(':scope > rect')?.getBoundingClientRect();
    if (!box) return [];
    return [...card.querySelectorAll('text')].filter(shown).flatMap((el) => {
      const r = el.getBoundingClientRect();
      const outside = Math.max(box.left-r.left, r.right-box.right, box.top-r.top, r.bottom-box.bottom, 0);
      return outside > 1 ? [{ text: el.textContent.trim(), outside }] : [];
    });
  });
  const controls = document.querySelector('.controls')?.getBoundingClientRect();
  const caption = document.querySelector('.caption');
  const captionRect = caption?.getBoundingClientRect();
  const opacityOf = (selector) => {
    const el = svg.querySelector(selector);
    return el ? Number(getComputedStyle(el).opacity) : -1;
  };
  return {
    phase: +fig.dataset.animationPhase,
    finalPhase: +fig.dataset.animationFinalPhase,
    counter: document.querySelector('.counter')?.textContent.replace(/\\s+/g, ' ').trim(),
    aria: svg.getAttribute('aria-label'),
    captionText: caption?.textContent.replace(/\\s+/g, ' ').trim(),
    captionBottom: captionRect?.bottom,
    captionOverflow: caption ? caption.scrollHeight - caption.clientHeight : null,
    visibleText: texts.map((r) => r.text).join(' | '),
    minFont: texts.length ? Math.min(...texts.map((r) => r.size)) : null,
    overflow, overlaps, containment,
    cardCount: svg.querySelectorAll('g[data-card]').length,
    legendWaiting: !!svg.querySelector('[data-legend-waiting]'),
    legendRead: !!svg.querySelector('[data-legend-read]'),
    legendCounted: !!svg.querySelector('[data-legend-counted]'),
    legendExcluded: !!svg.querySelector('[data-legend-excluded]'),
    documentOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    controlsBottom: controls?.bottom,
    svgHeight: sr.height,
    svgBottom: sr.bottom,
    captionTop: captionRect?.top,
    viewportHeight: innerHeight,
    apiQueueInside: !!svg.querySelector('[data-api-process] [data-coordinator-queue]'),
    readHighlight: svg.querySelector('[data-delivery-read]')?.getAttribute('stroke'),
    queueGetHighlight: svg.querySelector('[data-queue-get]')?.getAttribute('text-decoration'),
    recordCount: svg.querySelectorAll('[data-record="req-1"]').length,
    recordText: svg.querySelector('[data-record="req-1"]')?.textContent.replace(/\\s+/g, ' ').trim() || '',
    failurePanels: [...svg.querySelectorAll('[data-failure-panel]')].map((el) => ({
      panel: el.dataset.failurePanel,
      failed: el.dataset.failed === 'true',
      reported: el.dataset.reported === 'true',
    })),
    sseErrorOpacity: opacityOf('[data-sse-error]'),
    sseFieldsOpacity: opacityOf('[data-sse-fields]'),
    rawEndOpacity: opacityOf('[data-raw-end]'),
    wsError: svg.querySelector('[data-ws-error]')?.getAttribute('data-ws-error') || 'missing',
    wsDoneOpacity: opacityOf('[data-ws-done]'),
  };
})()`;
new Function(stateExpression);

function requiredContent(step, lang, width) {
  const phone = width < 600;
  const common = ['Coordinator.stream(): queue.get()', 'HTTP', 'socket'];
  if (step === 7) {
    if (lang === 'zh') return [
      phone ? '接受 → 首音 → HTTP 开始 · 之前 JSON 503' : '接受请求 → 首音就绪 → HTTP 响应开始 · 开始前：JSON 503',
      'HTTP SSE · 响应已开始', '仅 SSE', 'partial_audio=true', 'action=discard',
      '语音 WebSocket · 无 partial_audio/action', 'audio.done = 完成消息 · error=true',
      'raw 响应已开始', '响应流提前结束',
    ];
    return [
      phone ? 'accepted → first audio → HTTP starts · JSON 503 before' : 'request accepted → first audio ready → HTTP response starts · before start: JSON 503',
      'HTTP SSE · RESPONSE STARTED', 'SSE ONLY', 'partial_audio=true', 'action=discard',
      'SPEECH WEBSOCKET · no partial_audio/action', 'audio.done = completion · error=true',
      'RAW AUDIO · RESPONSE STARTED', 'RESPONSE STREAM ENDS EARLY',
    ];
  }
  if (step === 2) return [
    '96,000 B/s = 24,000 samples/s × 4 B/sample',
    'audio_waveform: 6 B', 'text: 100', 'nested.audio_waveform: 6 B', 'other_binary: 10 B',
    '6 + 0 + 0 + 10 = 16 B', '3.1/N h', 'mono 16-bit',
    phone ? 'COUNT = top-level bytes · any key · nested excluded' : 'COUNT = every top-level bytes value · key name irrelevant · nested values excluded',
    lang === 'zh' ? '合计未读内部声音' : 'aggregate unread internal audio',
    lang === 'zh' ? '不是请求截止时间' : 'not a request deadline',
  ];
  if (step === 4) {
    if (lang === 'zh') return [
      'req-idle', 'req-behind', '4 B · idle 100 s', '8 B · idle 2 s',
      phone ? '有未读字节 · 等待最久先失败 · 触发者也会失败' : '规则 · 只看还有未读字节的流 · 读者等待最久的先失败 · 触发者也可能失败',
      'TRIGGER · req-behind + 4 B', '12 + 4 = 16 B > 12 B',
      phone ? '之后 · 等待最久者失败 · 触发者保留' : '之后 · 等待最久的 req-idle 失败 · 触发者 req-behind 保留',
      '16 − 4 = 12 B ≤ 12 B',
    ];
    return [
      'req-idle', 'req-behind', '4 B · idle 100 s', '8 B · idle 2 s',
      phone ? 'unread bytes · longest wait fails · trigger can fail too' : 'RULE · only streams with unread bytes · the longest-waiting reader fails · the trigger can fail too',
      'TRIGGER · req-behind + 4 B', '12 + 4 = 16 B > 12 B',
      phone ? 'AFTER · longest wait fails · trigger kept' : 'AFTER · longest-waiting req-idle FAILS · trigger req-behind KEPT',
      '16 − 4 = 12 B ≤ 12 B',
    ];
  }
  if (step === 6) {
    if (lang === 'zh') return [
      phone ? '生成器 = 做 req-1 声音的 stages · 上限 10 B' : 'req-1 · 生成器 = 为它产生声音的 stages · 上限 10 B',
      'abort(req-1) → 所有 stage', '未完成 stage 停止 req-1 的未来工作',
      '没有未完成的 req-1 工作可停止', '读者 ← 流失败', '12 B → 0 B', '构造 req-1',
    ];
    return [
      phone ? 'generator = stages making req-1 audio · cap = 10 B' : 'req-1 · generator = stages making its audio · cap = 10 B',
      'abort(req-1) → every stage', 'unfinished stages stop future req-1 work',
      'No unfinished req-1 work to stop', 'reader ← stream failure', '12 B → 0 B', 'Constructed req-1',
    ];
  }
  if (lang === 'zh') {
    if (step === 8) {
      if (phone) return [
        '1 创建 · 0 B', '2 部分结果 · 12 B', '3 上限失败', '4 abort 失败',
        '5 读者清理', '6 同名被拒', '7 abort req-1 / stop 全部', '8 四类全空', 'create: PENDING→RUNNING · 0 B · 无 partial_results',
        'partial: output + 12 B · delivered = 0 B', 'cap: partial_results = output · 注册仍留',
        'abort: 本例首次原因 · partial_results：删除 req-1', 'reader cleanup: stream queue 删除',
'stop=shutdown · requests = {} · partial_results = {}', 'request_id_is_reserved("req-1") = false',
      ];
      return [
        '工作记录', '已产生的结果', 'delivered = 读者已取输出 ≠ 播放', '结果等待记录', '输出队列映射',
        '1 创建 · PENDING → RUNNING · 0 B', 'futures = 结果等待 · queues = 输出队列',
        '2 部分结果 · output + 12 B 未读', 'requests RUNNING · delivered = 0 B',
        '3 上限失败 · FAILED · 12 B → 0 B', 'partial_results = output · 注册仍留',
        '4 abort 未送达 · transport unavailable', '本例首次原因 · partial_results：删除 req-1',
        '5 读者清理 · stream queue 删除', '清理时 abort 失败 · requests FAILED 保留',
        '6 同名 req-1 → 拒绝', '7 ABORT req-1 ONLY / STOP = 关闭', '全部持有失败 · 清空 requests + partial_results', '没有后台释放 · 完成前 ID true',
        '8 已释放 · requests = {} · ID false', '4 类占 ID 的记录／任务全空 · 记录删除', 'stop: requests = {} · partial_results = {}', 'abort = 只处理 req-1 · stop = 关闭路径', 'request_id_is_reserved("req-1") = false',
      ];
    }
    if (step === 1) return [...common, 'coordinator 队列', 'API 进程', '客户端', '6 秒', '4 秒', '计入', '不计入', '交付不等于播放', ...(phone ? ['等待', '已读'] : [])];
    if (step === 3) return [...common, 'API 进程', '客户端', '交付不等于播放', 'chunk = 一条新到的消息', phone ? '顶层 bytes +4 B' : '顶层 bytes 加入队列', 'old-1 = old-2 = 4 B', 'old-1', 'old-2', 'new-3', 'old-1 + old-2 仍在队列', 'idle = 0 s', 'idle = 2 s', ...(phone ? ['排队声音', '8 B'] : [])];
    return [...common, 'API 进程', '客户端', '交付不等于播放', '失败流 = 2', 'total = 10 B ≤ 12 B'];
  }
  if (step === 8) {
    if (phone) return [
      '1 CREATE · 0 B', '2 PARTIAL · 12 B', '3 CAP · FAILED', '4 ABORT FAILS',
      '5 READER CLEANUP', '6 DUPLICATE', '7 ABORT req-1 / STOP ALL', '8 ALL 4 EMPTY',
      'create: PENDING→RUNNING · 0 B · no partial_results', 'partial: output + 12 B · delivered = 0 B',
      'cap: partial_results = output · registered', 'abort: first cause · partial_results: req-1 removed',
      'reader cleanup: stream queue removed', 'stop=shutdown · requests = {} · partial_results = {}', 'request_id_is_reserved("req-1") = false',
    ];
    return [
      'work records', 'saved output', 'delivered = reader-taken output ≠ playback', 'result-wait record', 'output queue map',
      '1 CREATE · PENDING → RUNNING · 0 B', 'futures = result wait · queues = output map',
      '2 PARTIAL · output + 12 B queued', 'requests RUNNING · delivered = 0 B',
      '3 CAP · FAILED · queue 12 B → 0 B', 'partial_results = output · registered',
      '4 ABORT not delivered · transport unavailable', 'first cause · partial_results: req-1 removed',
      '5 READER CLEANUP · stream queue removed', 'cleanup abort fails · requests FAILED stays',
      '6 DUPLICATE · create req-1 → REJECTED', '7 ABORT req-1 ONLY / STOP = SHUTDOWN',
      'all owned fail · clear requests + partial_results', 'no background release · ID true until done', '8 RELEASED · requests = {} · ID false',
      '4 ID-holding records/tasks empty · record removed', 'stop: requests = {} · partial_results = {}', 'abort = req-1 only · stop = shutdown', 'request_id_is_reserved("req-1") = false',
    ];
  }
  if (step === 1) return [...common, phone ? 'COORDINATOR QUEUE' : 'API PROCESS', 'CLIENT', '6 s', '4 s', 'counted', 'not counted', 'delivery is not playback', ...(phone ? ['waiting', 'read'] : [])];
  if (step === 3) return [...common, 'API process', 'client', 'delivery is not playback', 'chunk = one newly arrived message', phone ? 'top-level bytes +4 B' : 'top-level bytes join the queue', 'old-1 = old-2 = 4 B', 'queue.get(): old-1', 'new chunk: new-3', 'old-1 + old-2 still queued', 'idle = 0 s', 'idle = 2 s', ...(phone ? ['queued audio', '8 B'] : [])];
  return [...common, 'API process', 'client', 'delivery is not playback', 'failed streams = 2', 'total = 10 B ≤ 12 B'];
}

function checkPhase(step, scope, state) {
  if (step === 1) {
    if (state.phase === 0 && (!state.visibleText.includes('10 s') || state.visibleText.includes('4 s of audio taken') || state.visibleText.includes('取走 4 秒声音'))) fail(scope, 'Step 1 starts after the read');
    if (state.phase >= 1 && (!state.visibleText.includes('6 s') && !state.visibleText.includes('6 秒'))) fail(scope, 'Step 1 lost the six-second queue');
  }
  if (step === 2) {
    if (state.phase === 0 && !state.visibleText.includes('0 + 0 + 0 + 0 = 0 B')) fail(scope, 'byte total does not start at zero');
    if (state.phase === 1 && !state.visibleText.includes('6 + 0 + 0 + 0 = 6 B')) fail(scope, 'top-level audio was not counted alone');
    if (state.phase >= 1 && !state.visibleText.includes('text: 100')) fail(scope, 'excluded text example missing');
    if (state.phase >= 1 && !state.visibleText.includes('nested.audio_waveform: 6 B')) fail(scope, 'excluded nested example missing');
    if (state.phase === 2 && !state.visibleText.includes('6 + 0 + 0 + 10 = 16 B')) fail(scope, 'second top-level bytes value was not added');
    if (state.phase === 3 && !state.visibleText.includes('3.1/N h')) fail(scope, 'equal-stream capacity scope missing');
  }
  if (step === 3) {
    if (state.phase === 1 && !state.visibleText.includes('idle = 0 s')) fail(scope, 'queue.get() did not reset the clock');
    if (state.phase === 1 && state.queueGetHighlight !== 'underline') fail(scope, 'queue.get() location is not underlined during the read');
    if (state.phase === 3 && !state.visibleText.includes('idle = 2 s')) fail(scope, 'producing changed the idle clock');
    if (state.phase === 3 && !state.visibleText.includes(langIsZh(state.visibleText) ? 'old-1 + old-2 仍在队列' : 'old-1 + old-2 still queued')) fail(scope, 'the new chunk erased the unread old-message identities');
  }
  if (step === 4) {
    const zh = langIsZh(state.visibleText);
    const selectTitle = zh ? '选择 ·' : 'SELECT ·';
    const afterTitle = zh ? '之后 ·' : 'AFTER ·';
    if (state.phase === 0) {
      if (!state.visibleText.includes('4 + 8 = 12 B ≤ 12 B')) fail(scope, 'Step 4 does not start at the fitting total');
      if (state.visibleText.includes('TRIGGER · req-behind')) fail(scope, 'Step 4 reveals the trigger before its phase');
    }
    if (state.phase === 1) {
      for (const required of ['TRIGGER · req-behind + 4 B', '12 + 4 = 16 B > 12 B', zh ? '不决定选谁' : 'coordinator chooses']) {
        if (!state.visibleText.includes(required)) fail(scope, `trigger phase missing ${required}`);
      }
      if (state.visibleText.includes(selectTitle)) fail(scope, 'selection appears before the trigger finishes');
    }
    if (state.phase === 2) {
      for (const required of [selectTitle, 'req-idle', 'req-behind', zh ? '触发身份和积压大小都不决定谁失败' : 'trigger and backlog size do not decide who fails']) {
        if (!state.visibleText.includes(required)) fail(scope, `selection phase missing ${required}`);
      }
      if (!state.visibleText.includes('100') || !state.visibleText.includes('2')) fail(scope, 'selection phase lost the two idle times');
      if (!state.visibleText.includes('longest wait=req-idle') && !state.visibleText.includes('等待最久=req-idle')) fail(scope, 'selection phase does not name the longest-waiting stream');
      if (state.visibleText.includes(afterTitle)) fail(scope, 'outcome appears before selection finishes');
    }
    if (state.phase === 3) {
      for (const required of [afterTitle, 'req-idle', 'req-behind', '16 − 4 = 12 B ≤ 12 B']) {
        if (!state.visibleText.includes(required)) fail(scope, `outcome phase missing ${required}`);
      }
      if (!state.visibleText.includes(zh ? '触发者 req-behind 保留' : 'trigger req-behind KEPT') && !state.visibleText.includes(zh ? '触发者保留' : 'trigger kept')) fail(scope, 'final state does not preserve the triggering stream');
    }
  }
  if (step === 6) {
    const running = state.failurePanels.find((panel) => panel.panel === 'running');
    const finished = state.failurePanels.find((panel) => panel.panel === 'finished');
    if (!running || !finished || state.failurePanels.length !== 2) {
      fail(scope, 'running/finished panels are not instrumented');
    } else {
      const expected = {
        running: { failed: state.phase >= 1, reported: state.phase >= 2 },
        finished: { failed: state.phase >= 3, reported: state.phase >= 4 },
      };
      for (const [name, panel] of [['running', running], ['finished', finished]]) {
        if (panel.failed !== expected[name].failed || panel.reported !== expected[name].reported) {
          fail(scope, `${name} panel has failed=${panel.failed}, reported=${panel.reported} at phase ${state.phase}`);
        }
      }
    }
    if (state.phase === 0 && !state.visibleText.includes('12 B')) fail(scope, 'Step 6 lost its initial queued audio');
    if (state.phase === 2 && !state.visibleText.includes('abort(req-1)')) fail(scope, 'running abort does not name req-1');
    if (state.phase === 4 && !state.visibleText.includes(langIsZh(state.visibleText) ? '没有未完成的 req-1 工作可停止' : 'No unfinished req-1 work to stop')) fail(scope, 'finished branch does not explain why no abort is needed');
  }
  if (step === 7) {
    const expected = {
      sseErrorOpacity: state.phase >= 1 ? 1 : 0.08,
      sseFieldsOpacity: state.phase >= 2 ? 1 : 0.08,
      rawEndOpacity: state.phase >= 5 ? 1 : 0.08,
      wsDoneOpacity: state.phase >= 4 ? 1 : 0,
    };
    for (const [key, value] of Object.entries(expected)) {
      if (Math.abs(state[key] - value) > 0.02) fail(scope, `phase ${state.phase} ${key}=${state[key]}, expected ${value}`);
    }
    const expectedWsError = state.phase >= 3 ? 'sent' : 'waiting';
    if (state.wsError !== expectedWsError) fail(scope, `phase ${state.phase} WebSocket error=${state.wsError}, expected ${expectedWsError}`);
    if (state.visibleText.includes('SSE + SPEECH WEBSOCKET')) fail(scope, 'protocols still share one title');
    if (state.phase >= 2 && !state.visibleText.includes(langIsZh(state.visibleText) ? '仅 SSE' : 'SSE ONLY')) fail(scope, 'SSE-only marker missing');
    if (state.phase >= 4 && !state.visibleText.includes('audio.done')) fail(scope, 'WebSocket completion missing');
  }
  if (step === 8) {
    const zh = langIsZh(state.visibleText);
    if (state.recordCount !== 1) fail(scope, `expected one rendered req-1 record, got ${state.recordCount}`);
    if (state.phase === 0) {
      for (const required of ['PENDING → RUNNING', 'completion_futures[req-1]', 'stream_queues[req-1]', 'partial_results: absent', 'stream queue = 0 B', 'delivered = 0 B', zh ? '工作记录' : 'work records', zh ? '结果等待记录' : 'result-wait record', zh ? '输出队列映射' : 'output queue map']) {
        if (!state.recordText.includes(required)) fail(scope, `real create record missing ${required}`);
      }
      for (const wrong of ['partial_results[req-1] = output', 'stream queue = 12 B']) if (state.recordText.includes(wrong)) fail(scope, `create record invents ${wrong}`);
    }
    if (state.phase === 1) {
      for (const required of ['requests[req-1] = RUNNING', 'partial_results[req-1] = output', 'stream queue = 12 B', 'delivered = 0 B', zh ? 'terminal = stage 完成' : 'terminal = stage finished']) {
        if (!state.recordText.includes(required)) fail(scope, `partial-result record missing ${required}`);
      }
    }
    if (state.phase === 2) {
      for (const required of ['RUNNING → FAILED', 'stream queue: 12 B → 0 B', 'completion_futures[req-1]', 'partial_results = output', zh ? '尚未清空' : 'not cleared yet', zh ? '注册仍留' : 'registered']) {
        if (!state.recordText.includes(required)) fail(scope, `cap failure record missing ${required}`);
      }
      if (state.recordText.includes('partial_results[req-1] → removed')) fail(scope, 'partial_results entry removed before the failed abort');
    }
    if (state.phase === 3) {
      for (const required of [zh ? 'transport（消息通道）不可用' : 'transport (message channel) unavailable', zh ? '本例首次原因' : 'first cause in this example', zh ? 'abort(req-1) → 未送达' : 'abort(req-1) → not delivered', 'partial_results[req-1] → removed', 'requests FAILED']) {
        if (!state.recordText.includes(required)) fail(scope, `failed abort record missing ${required}`);
      }
    }
    if (state.phase === 4) {
      for (const required of [zh ? '取走错误，或读者关闭' : 'error taken OR reader closes', zh ? '清理时 abort → 未送达' : 'cleanup abort → not delivered', 'stream_queues[req-1]', 'requests[req-1] = FAILED']) {
        if (!state.recordText.includes(required)) fail(scope, `reader cleanup record missing ${required}`);
      }
    }
    if (state.phase === 5) {
      for (const required of [zh ? '同名 req-1 → 拒绝' : 'create req-1 again → REJECTED', 'request_id_is_reserved("req-1") = true']) {
        if (!state.recordText.includes(required)) fail(scope, `retained ID duplicate check missing ${required}`);
      }
    }
    if (state.phase === 6) {
      for (const required of [
        zh ? 'await abort("req-1") · 只处理这个请求' : 'await abort("req-1") · this request only',
        zh ? '或 stop coordinator · 关闭路径' : 'or stop coordinator · shutdown path',
        zh ? '让 coordinator 仍持有的每个请求失败，不只 req-1' : 'fail every request it still owns, not only req-1',
        zh ? 'stop 清空 requests + partial_results' : 'stop clears requests + partial_results',
        zh ? '没有后台释放' : 'no background release',
        'request_id_is_reserved("req-1") = true',
      ]) {
        if (!state.recordText.includes(required)) fail(scope, `external release record missing ${required}`);
      }
    }
    if (state.phase === 7) {
      for (const required of ['requests = {}', 'partial_results = {}']) {
        if (!state.recordText.includes(required)) fail(scope, `released record missing ${required}`);
      }
      if (!state.visibleText.includes(zh ? '4 类占 ID 的记录／任务全空' : '4 ID-holding records/tasks empty') && !state.visibleText.includes('ALL 4 EMPTY') && !state.visibleText.includes('四类全空')) fail(scope, 'final state does not show all ID-holding records and tasks empty');
      if (!state.visibleText.includes('request_id_is_reserved("req-1") = false')) fail(scope, 'released reservation is not false');
    }
  }
  if (step === 5 && state.phase === 3 && !state.visibleText.includes(langIsZh(state.visibleText) ? '失败流 = 2' : 'failed streams = 2')) fail(scope, 'missing two failed streams');
}
const langIsZh = (text) => /[一-鿿]/.test(text);

async function stageEntry(step, { lang, width, height, entry, reduced = false }) {
  const scope = `s${step}-${lang}-${width}-${entry}${reduced ? '-reduced' : ''}`;
  const page = await browser.tab({ width, height, mobile: width < 600, reducedMotion: reduced });
  const states = [];
  const signatures = new Set();
  const finalPhase = FINAL_PHASE[step] ?? 3;
  try {
    const first = entry === 'previous' ? step - 1 : step;
    const url = `${BASE}?step=${first}`;
    await page.goto(url);
    await page.evaluate(`localStorage.setItem('lang','${lang}'); localStorage.setItem('deep','0')`);
    await page.goto(url);
    if (entry === 'previous') {
      await waitFor(page, `document.querySelector('.counter')?.textContent.includes('${String(first).padStart(2, '0')} / 08')`);
      await sleep(500);
      await page.press('ArrowRight');
    }
    await waitFor(page, `document.querySelector('figure.viz')?.dataset.animationStep === '${step - 1}'`);
    if (NEGATIVE) await page.evaluate(`(() => {
      const label = document.querySelector('g[data-card] text');
      if (label) label.textContent = 'COORDINATOR QUEUE OVERFLOW WITH AN INTENTIONALLY OVERLONG PAYLOAD LABEL THAT CANNOT FIT';
      if (${step === 2}) [...document.querySelectorAll('text')].find((el) => el.textContent.includes('nested.audio_waveform'))?.remove();
      document.querySelector('[data-legend-waiting]')?.remove();
    })()`);
    const seen = new Set();
    const started = Date.now();
    while (Date.now() - started < (step === 8 ? 22000 : step === 7 ? 14000 : 10000)) {
      let state = await page.evaluate(stateExpression);
      if (!state) throw new Error('missing figure');
      if (!seen.has(state.phase)) {
        await sleep(700);
        state = await page.evaluate(stateExpression);
        seen.add(state.phase);
        states.push(state);
        signatures.add(state.visibleText);
        phaseViews.set(`${scope}-p${state.phase}`, state.visibleText);
        if (state.counter !== `0${step} / 08`) fail(scope, `counter ${state.counter}`);
        if (state.aria !== state.captionText) fail(scope, 'ARIA/caption mismatch');
        for (const item of state.overflow) fail(scope, `phase ${state.phase} overflow ${JSON.stringify(item)}`);
        for (const item of state.overlaps) fail(scope, `phase ${state.phase} overlap ${JSON.stringify(item)}`);
        for (const item of state.containment) fail(scope, `phase ${state.phase} card containment ${JSON.stringify(item)}`);
        const expectedCards = step === 8 ? 8 : step === 4 ? 4 : step === 1 || step === 3 || step === 6 ? 2 : 3;
        if (state.cardCount !== expectedCards) fail(scope, `phase ${state.phase} has ${state.cardCount} instrumented cards, expected ${expectedCards}`);
        if (width < 600 && step === 1 && (!state.legendWaiting || !state.legendRead)) fail(scope, 'phone waiting/read swatch missing');
        if (width < 600 && step === 2 && (!state.legendCounted || !state.legendExcluded)) fail(scope, 'phone counted/excluded swatch missing');
        if (width < 600 && step === 3 && !state.legendWaiting) fail(scope, 'phone queued-audio swatch missing');
        if (state.documentOverflow > 1 || state.captionOverflow > 1) fail(scope, `page=${state.documentOverflow} caption=${state.captionOverflow}`);
        if (state.minFont < 10) fail(scope, `phase ${state.phase} font ${state.minFont}`);
        if (width < 600 && state.controlsBottom > height + 1) fail(scope, `controls bottom ${state.controlsBottom} > ${height}`);
        if (width < 600 && state.svgBottom > state.captionTop + 1) fail(scope, 'figure overlaps caption');
        checkPhase(step, scope, state);
        if (state.phase === finalPhase) {
          for (const required of requiredContent(step, lang, width)) if (!state.visibleText.includes(required)) fail(scope, `final missing ${required}`);
          if (step === 1 && !state.apiQueueInside) fail(scope, 'coordinator queue is outside the API process');
          finalViews.set(scope, state.visibleText);
        }
        if ((lang === 'en' && width === 1440 && entry === 'direct') || (lang === 'zh' && width === 390 && entry === 'direct')) {
          writeFileSync(`${OUT}${LABEL}-${scope}-p${state.phase}.png`, await page.screenshot());
        }
      }
      if (seen.has(finalPhase) || reduced) break;
      await sleep(60);
    }
    if (!reduced && seen.size !== finalPhase + 1) fail(scope, `expected ${finalPhase + 1} phases, got ${[...seen]}`);
    if (reduced && (!seen.has(finalPhase) || states.length !== 1)) fail(scope, 'reduced motion did not land on final');
    if (signatures.size < (reduced ? 1 : 2)) fail(scope, 'mechanism states did not change');
    stageEntries.push({ scope, step, lang, width, entry, reduced, states });
  } catch (error) {
    fail(scope, error.stack || error.message);
  } finally {
    await page.close();
  }
}

async function deepEntry(step, lang, width, height) {
  const scope = `s${step}-deep-${lang}-${width}`;
  const page = await browser.tab({ width, height, mobile: width < 600 });
  try {
    await page.goto(`${BASE}?step=${step}`);
    await page.evaluate(`localStorage.setItem('lang','${lang}'); localStorage.setItem('deep','0')`);
    await page.goto(`${BASE}?step=${step}`);
    await waitFor(page, `(() => { const f = document.querySelector('figure.viz'); return f && f.dataset.animationPhase === f.dataset.animationFinalPhase; })()`);
    await page.press('D');
    await waitFor(page, `document.querySelector('#deep-panel')?.open === true`);
    const record = await page.evaluate(`(() => {
      const panel = document.querySelector('#deep-panel');
      const body = document.querySelector('.deep-body');
      const br = body.getBoundingClientRect();
      const copy = body.cloneNode(true);
      copy.querySelectorAll('.katex-mathml').forEach((el) => el.remove());
      return {
        expanded: document.querySelector('button.deep')?.getAttribute('aria-expanded'),
        open: panel.open,
        focusInside: panel.contains(document.activeElement),
        bodyOverflow: body.scrollWidth - body.clientWidth,
        documentOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        mathOverflow: [...body.querySelectorAll('.katex')].map((el) => { const r = el.getBoundingClientRect(); return Math.max(br.left-r.left,r.right-br.right,0); }),
        tableOverflow: [...body.querySelectorAll('table')].map((el) => { const r = el.getBoundingClientRect(); return Math.max(br.left-r.left,r.right-br.right,0); }),
        rawMath: copy.textContent.includes('$$'),
        heading: body.querySelector('h2')?.textContent,
        text: copy.textContent.replace(/\\s+/g, ' '),
      };
    })()`);
    if (record.expanded !== 'true' || !record.open || !record.focusInside) fail(scope, 'drawer identity or focus failed');
    if (!record.heading?.includes(lang === 'zh' ? `第 ${step} 步` : `Step ${step}`)) fail(scope, `wrong drawer ${record.heading}`);
    if (record.bodyOverflow > 1 || record.documentOverflow > 1 || record.mathOverflow.some((n) => n > 1) || record.tableOverflow.some((n) => n > 1)) fail(scope, 'drawer overflow');
    if (record.rawMath) fail(scope, 'raw math');
    const requiredDeep = step === 7
      ? ['partial_audio=true', 'action=discard', 'audio.done', 'error=true', 'speech_errors.py:78-93', 'speech_ws.py:339-364', lang === 'zh' ? '仅 SSE' : 'SSE only', lang === 'zh' ? '不能分辨' : 'cannot identify']
      : step === 6
      ? ['AbortMessage', 'req-1', 'req-stalled', '8 B', '1738-1762', lang === 'zh' ? '构造复合算例' : 'constructed composite', lang === 'zh' ? '所有 stage' : 'every stage', lang === 'zh' ? '未完成 stage' : 'unfinished stages', lang === 'zh' ? '排队声音' : 'queued audio', lang === 'zh' ? '读者' : 'reader', '940-967', '1098-1144']
      : step === 8
      ? ['requests', 'partial_results', 'delivered', 'stream_queues', lang === 'zh' ? 'transport 不可用' : 'transport unavailable', '497-553', '628-708', '1006', lang === 'zh' ? '结果等待记录' : 'result-wait record', lang === 'zh' ? '输出队列映射' : 'output queue map', lang === 'zh' ? '第 3 章第 3 步介绍了 requests 和 completion_futures' : 'Ch. 3 Step 3 introduced requests and completion_futures', lang === 'zh' ? '没有后台释放' : 'no background release', lang === 'zh' ? '只处理这个请求' : 'this request only', lang === 'zh' ? '仍持有的每个请求失败' : 'every request it still owns', lang === 'zh' ? 'stop 清空 requests + partial_results' : 'stop clears requests + partial_results']
      : step === 4
        ? ['reader_idle_since_s', 'req-idle', 'req-behind', lang === 'zh' ? '触发者没有豁免' : 'no exemption for the trigger', lang === 'zh' ? '并列' : 'tie', lang === 'zh' ? '空候选集' : 'empty candidate set', '1102-1131', '1516-1539']
        : step === 2
          ? ['top-level', '96,000', '3.1/N', 'nested.audio_waveform', lang === 'zh' ? '不是请求截止时间' : 'not a request deadline']
          : step === 3
            ? ['Coordinator.stream()', 'queue.get()', 'old-1', 'old-2', 'new-3', lang === 'zh' ? '顶层 bytes' : 'top-level bytes', lang === 'zh' ? '不能证明' : 'does not prove']
            : ['Coordinator.stream()', 'queue.get()', lang === 'zh' ? '交付不等于播放' : 'Delivery is not playback'];
    for (const required of requiredDeep) {
      if (!record.text.includes(required)) fail(scope, `deep missing ${required}`);
    }
    deepEntries.push({ scope, ...record });
  } catch (error) {
    fail(scope, error.stack || error.message);
  } finally {
    await page.close();
  }
}

try {
  for (const step of STEPS) {
    if (QUICK) {
      await stageEntry(step, { lang: 'en', width: 1440, height: 900, entry: 'direct' });
      continue;
    }
    for (const lang of ['en', 'zh']) for (const entry of (step === 1 ? ['direct'] : ['direct', 'previous'])) {
      await Promise.all([[1440, 900], [360, 844], [390, 844], [430, 844]].map(([width, height]) => stageEntry(step, { lang, width, height, entry })));
    }
    await stageEntry(step, { lang: 'en', width: 1440, height: 900, entry: 'direct', reduced: true });
    await stageEntry(step, { lang: 'zh', width: 390, height: 844, entry: 'direct', reduced: true });
    for (const lang of ['en', 'zh']) await Promise.all([1440, 360, 390, 430].map((width) => deepEntry(step, lang, width, width === 1440 ? 900 : 844)));
  }
} finally {
  await browser.close();
}

if (!QUICK) for (const step of STEPS.filter((step) => step > 1)) for (const lang of ['en', 'zh']) for (const width of [1440, 360, 390, 430]) {
  const scope = `s${step}-${lang}-${width}`;
  const direct = finalViews.get(`${scope}-direct`);
  const previous = finalViews.get(`${scope}-previous`);
  if (direct && previous && direct !== previous) fail(`${scope}-seam`, 'direct and previous final states differ');
  for (let phase = 0; phase <= (FINAL_PHASE[step] ?? 3); phase++) {
    const a = phaseViews.get(`${scope}-direct-p${phase}`);
    const b = phaseViews.get(`${scope}-previous-p${phase}`);
    if (!a || !b) fail(`${scope}-seam`, `missing phase ${phase} comparison`);
    else if (a !== b) fail(`${scope}-seam`, `direct and previous phase ${phase} differ`);
  }
}

const report = {
  finding: FINDING, label: LABEL,
  stageEntryCount: stageEntries.length,
  stageStateCount: stageEntries.reduce((sum, entry) => sum + entry.states.length, 0),
  deepEntryCount: deepEntries.length,
  minDesktopFont: Math.min(...stageEntries.filter((entry) => entry.width === 1440).flatMap((entry) => entry.states.map((state) => state.minFont))),
  minPhoneFont: Math.min(...stageEntries.filter((entry) => entry.width < 600).flatMap((entry) => entry.states.map((state) => state.minFont))),
  maxPhoneControlsBottom: Math.max(...stageEntries.filter((entry) => entry.width < 600).flatMap((entry) => entry.states.map((state) => state.controlsBottom))),
  stageEntries, deepEntries, failures,
};
writeFileSync(`${OUT}report-${LABEL}.json`, JSON.stringify(report, null, 2));
console.log(JSON.stringify({ label: LABEL, stageEntries: report.stageEntryCount, stageStates: report.stageStateCount, deepEntries: report.deepEntryCount, minDesktopFont: report.minDesktopFont, minPhoneFont: report.minPhoneFont, maxPhoneControlsBottom: report.maxPhoneControlsBottom, failureCount: failures.length, failures: failures.slice(0, 30) }, null, 2));
if (failures.length) process.exitCode = 1;
