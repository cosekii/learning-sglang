<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import StepControls from '../StepControls.svelte';
  import LoopProgress from '../LoopProgress.svelte';
  import type { NavLink } from '../../chapters';
  import { lang } from '../../i18n';
  import type { Deep } from '../../deep';
  import {
    BARGE_IN_REPLY_CHUNKS,
    BARGE_IN_REPLY_CHUNK_COUNT,
    BARGE_IN_HEARD_CHUNK_COUNT,
    BARGE_IN_MISSED_CHUNK_COUNT,
    BARGE_IN_GROUP_SPEECH_IDS,
    BARGE_IN_ASR_ERROR_STATUS,
  } from '../../omni/numbers';

  type FlowEvent = { at: number; title: string; titleZh: string; detail: string; detailZh: string };
  type FlowScene = {
    caption: string; captionZh: string; title: string; titleZh: string; phoneTitle: string; phoneTitleZh: string;
    example?: string; exampleZh?: string; phoneExample?: string; phoneExampleZh?: string;
    definition: string; definitionZh: string; definition2?: string; definition2Zh?: string;
    phoneDefinition: string[]; phoneDefinitionZh: string[]; legend: string; legendZh: string; phoneLegend: string; phoneLegendZh: string;
    events: FlowEvent[]; phoneEvents: { title: string; titleZh: string; detail: string; detailZh: string }[];
    heardAt: number; outputAt: number; outputState: 'not-heard' | 'held'; initialState?: 'queued' | 'held'; resumeAt?: number; groupStart?: 'single' | 'pair'; sessionClosedAt?: number; secondOutputAt?: number; workClosedAt?: number; heldTurnClearedAt?: number;
    cancelAt: number | null; costResult?: string; costResultZh?: string; costLabel: string; costLabelZh: string; costDetail: string; costDetailZh: string; costDetail2?: string; costDetail2Zh?: string;
    footnote: string; footnoteZh: string; phoneFootnote: string; phoneFootnoteZh: string; desktopH: number;
  };
  let { prev, next, deep }: { prev?: NavLink; next?: NavLink; deep?: Deep } = $props();
  const t = (en: string, zh: string) => ($lang === 'zh' ? zh : en);
  const steps: FlowScene[] = [{
    caption: 'Ordinary path, recovery off: one start interrupts A. Empty text starts no prompt; A stays stopped.',
    captionZh: '普通路径 · 恢复关闭：语音开始打断 A。空文本没有新 prompt，A 不恢复。',
    title: 'One speech start, two final outcomes', titleZh: '同一次开始，两种 final 结果',
    phoneTitle: 'Start → two finals', phoneTitleZh: '开始 → 两种 final',
    definition: 'false barge-in = VAD starts, but ASR finishes with no words', definitionZh: '误打断 = VAD 检测到开始，ASR 完成时没有话语',
    phoneDefinition: ['false barge-in = VAD starts,', 'but ASR finishes with no words'], phoneDefinitionZh: ['误打断 = VAD 检测到开始，', '但 ASR 完成时没有话语'],
    legend: 'blue = playing or heard · orange = stopped output or work', legendZh: '蓝 = 播放中或已听 · 橙 = 停止的声音或工作',
    phoneLegend: 'blue = playing or heard · orange = stopped', phoneLegendZh: '蓝 = 播放或已听 · 橙 = 停止',
    events: [
      { at: 1, title: '1 · speech.started · “cough”', titleZh: '1 · speech.started ·「咳嗽」', detail: 'VAD detects a speech start', detailZh: 'VAD 检测到语音开始' },
      { at: 2, title: '2 · INTERRUPT → reply A', titleZh: '2 · INTERRUPT → 回答 A', detail: 'The old reply stops', detailZh: '旧回答停止' },
      { at: 6, title: '3 · ASR finished = “”', titleZh: '3 · ASR 完成 =「空」', detail: 'No words; the old reply stays stopped', detailZh: '没有话语，旧回答仍停止' },
    ],
    phoneEvents: [
      { title: '1 · cough', titleZh: '1 · 咳嗽', detail: 'speech.started', detailZh: 'speech.started' },
      { title: '2 · INTERRUPT', titleZh: '2 · INTERRUPT', detail: 'old stops', detailZh: '旧回答停止' },
      { title: '3 · ASR done', titleZh: '3 · ASR 完成', detail: 'no words', detailZh: '没有话语' },
    ],
    heardAt: 5, outputAt: 4, outputState: 'not-heard', cancelAt: 3,
    costLabel: 'chunks not heard', costLabelZh: '段声音没听到', costDetail: 'Empty ASR text does not restart reply A.', costDetailZh: '空转写不会让回答 A 重新播放。',
    footnote: 'Constructed mechanism example · Ch. 12 Step 3 explains the ordinary fence', footnoteZh: '构造机制例 · 原删除边界见第 12 章第 3 步',
    phoneFootnote: 'delivery ≠ playback', phoneFootnoteZh: '交付 ≠ 播放', desktopH: 664,
  }, {
    caption: 'The effective ASR component decides whether reply A waits or follows the old interrupt path.',
    captionZh: '生效的 ASR 组件决定回答 A 等待或走旧打断路径。',
    title: 'One entry check: can reply A wait?', titleZh: '一次准入检查：回答 A 能等待吗？',
    phoneTitle: 'Can reply A wait?', phoneTitleZh: '回答 A 能等待吗？',
    example: 'two independent sessions · Run U replaces nodes.asr and its options in request R', exampleZh: '两个独立 session · 运行 U 替换请求 R 的 nodes.asr 及其选项',
    phoneExample: 'S=enabled · U=replacement-recognizer', phoneExampleZh: 'S=enabled · U=replacement-recognizer',
    definition: 'effective components = nodes after session edits · contract = required kinds and routes', definitionZh: '生效组件 = session 参数修改后的节点 · 契约 = 需要的类型和路由',
    definition2: 'policy = cough events choose wait / resume / stop for A · yield_output = pause sound, not work', definition2Zh: 'policy = 用咳嗽事件让 A 等待、恢复或停止 · yield_output = 暂停声音，不取消工作',
    phoneDefinition: ['contract = required node kinds + routes', 'policy = cough → A wait/resume/stop · yield = pause'], phoneDefinitionZh: ['契约 = 需要的节点类型和路由', 'policy = 咳嗽 → A 等待/恢复/停止 · yield = 暂停'],
    legend: 'blue = playing or heard · orange = held · red = stopped', legendZh: '蓝 = 播放或已听 · 橙 = 暂存 · 红 = 停止',
    phoneLegend: 'blue = play/heard · orange = held · red = stop', phoneLegendZh: '蓝 = 播放/已听 · 橙 = 暂存 · 红 = 停止',
    events: [],
    phoneEvents: [],
    heardAt: 4, outputAt: 3, outputState: 'held', cancelAt: null,
    costLabel: 'chunks held', costLabelZh: '段声音暂存', costDetail: 'Model work keeps running.', costDetailZh: '模型工作继续运行。',
    footnote: 'Constructed admission example · no session or benchmark', footnoteZh: '构造准入例 · 未运行 session 或 benchmark',
    phoneFootnote: 'constructed admission · no session run', phoneFootnoteZh: '构造准入例 · 未运行 session', desktopH: 600,
  }, {
    caption: "S2 joins S1's group. Two empty finals later, reply A resumes.",
    captionZh: 'S2 加入 S1 的组。两份空 final 后，回答 A 恢复播放。',
    title: 'Resume only after the whole group is empty', titleZh: '整组都为空，才恢复回答',
    phoneTitle: 'Empty group: resume A', phoneTitleZh: '整组为空：恢复 A',
    example: 'RUN S · enabled · openai_transcription ✓ · resume reads S1/S2 finals + turn 1', exampleZh: '运行 S · enabled · openai_transcription 准入通过 · 恢复读取 S1/S2 final + turn 1',
    phoneExample: 'S=enabled · openai_transcription ✓ · A=turn 1', phoneExampleZh: 'S=enabled · openai_transcription 通过 · A=turn 1',
    definition: "input group = later speech-start IDs join unfinished S1 · final = ASR's finished result", definitionZh: 'input group = 后来的语音开始 ID 加入未完成 S1 · final = ASR 完成的结果',
    definition2: 'reply context = A active + no earlier speech group · active_reply_turn=1 · active_reply_origin_group_id=None', definition2Zh: 'reply context = A 是当前回答 + 无更早语音组 · active_reply_turn=1 · active_reply_origin_group_id=None',
    phoneDefinition: ['resume reads S1/S2 finals + active turn 1', 'reply context = A active · no earlier group (None)'], phoneDefinitionZh: ['恢复读取 S1/S2 final + 当前 turn 1', 'reply context = A 是当前回答 · 无更早语音组（None）'],
    legend: 'blue = playing or heard · orange = held output', legendZh: '蓝 = 播放中或已听 · 橙 = 暂存的声音',
    phoneLegend: 'blue = playing or heard · orange = held', phoneLegendZh: '蓝 = 播放或已听 · 橙 = 暂存',
    events: [
      { at: 1, title: '1 · S2 starts', titleZh: '1 · S2 开始', detail: '{S1} → {S1, S2}; join the same group', detailZh: '{S1} → {S1, S2}；加入同一组' },
      { at: 3, title: '2 · S1 final = “”', titleZh: '2 · S1 final =「空」', detail: '{S1, S2} → {S2}; keep holding', detailZh: '{S1, S2} → {S2}；继续暂存' },
      { at: 7, title: '3 · S2 final = “” · group complete', titleZh: '3 · S2 final =「空」· 整组完成', detail: 'resume_output[turn 1] · reply A plays again', detailZh: 'resume_output[turn 1] · 回答 A 重新播放' },
    ],
    phoneEvents: [
      { title: '1 · S2 starts', titleZh: '1 · S2 开始', detail: 'join S1', detailZh: '加入 S1' },
      { title: '2 · S1 empty', titleZh: '2 · S1 空', detail: 'S2 left', detailZh: '剩 S2' },
      { title: '3 · S2 empty', titleZh: '3 · S2 空', detail: 'resume_output', detailZh: 'resume_output' },
    ],
    heardAt: 6, outputAt: 0, outputState: 'held', resumeAt: 7, groupStart: 'single', cancelAt: null,
    costResult: `${BARGE_IN_MISSED_CHUNK_COUNT} held → ${BARGE_IN_MISSED_CHUNK_COUNT} released`, costResultZh: `${BARGE_IN_MISSED_CHUNK_COUNT} 段暂存 → ${BARGE_IN_MISSED_CHUNK_COUNT} 段释放`,
    costLabel: '· no new user message', costLabelZh: '· 没有新用户消息', costDetail: 'A2 → A3 · no words for a new user message', costDetailZh: 'A2 → A3 · 空语音不新增用户消息',
    footnote: 'Constructed successful path · every final is empty', footnoteZh: '构造的成功路径 · 每份 final 都为空',
    phoneFootnote: 'successful empty finals only', phoneFootnoteZh: '只演成功的空 final', desktopH: 600,
  }, {
    caption: 'S1 says “stop”, so reply A cannot resume. Dialog cancels old work after the sound is fenced.',
    captionZh: 'S1 的 final 是「停止」，回答 A 不再恢复。声音删除后，Dialog 取消旧工作。',
    title: 'Nonempty words stop the held reply', titleZh: '非空文本停止暂存的回答',
    phoneTitle: '“stop”: fence reply A', phoneTitleZh: '「停止」：删除回答 A',
    example: 'S1 final = “stop” · S2 final = “”', exampleZh: 'S1 final =「停止」· S2 final =「空」',
    phoneExample: 'S1 = “stop” · S2 = empty', phoneExampleZh: 'S1 =「停止」· S2 = 空',
    definition: 'nonempty final = words that confirm an interruption', definitionZh: '非空 final = 确认真实打断的文字',
    definition2: 'Dialog = turns final words into the next user message', definition2Zh: 'Dialog = 把 final 文字变成下一条用户消息',
    phoneDefinition: ['nonempty final = confirmed words', 'Dialog = makes the next user message'], phoneDefinitionZh: ['非空 final = 确认打断的文字', 'Dialog = 生成下一条用户消息'],
    legend: 'blue = playing or heard · orange = stopped output or work', legendZh: '蓝 = 播放中或已听 · 橙 = 停止的声音或工作',
    phoneLegend: 'blue = playing or heard · orange = stopped', phoneLegendZh: '蓝 = 播放或已听 · 橙 = 停止',
    events: [
      { at: 1, title: '1 · S1 final = “stop”', titleZh: '1 · S1 final =「停止」', detail: 'Discard A2/A3 before S2 finishes', detailZh: 'S2 未完成前，删除 A2/A3' },
      { at: 3, title: '2 · Dialog receives “stop”', titleZh: '2 · Dialog 收到「停止」', detail: 'Cancel old work; S2 still waits', detailZh: '取消旧工作；S2 仍等待' },
      { at: 5, title: '3 · S2 final = “” · group complete', titleZh: '3 · S2 final =「空」· 整组完成', detail: '“stop” becomes the next user message', detailZh: '「停止」成为下一条用户消息' },
    ],
    phoneEvents: [
      { title: '1 · S1: stop', titleZh: '1 · S1：停止', detail: 'fence A', detailZh: '删除 A' },
      { title: '2 · Dialog', titleZh: '2 · Dialog', detail: 'cancel work', detailZh: '取消工作' },
      { title: '3 · S2 empty', titleZh: '3 · S2 空', detail: 'user message', detailZh: '用户消息' },
    ],
    heardAt: 6, outputAt: 1, outputState: 'not-heard', initialState: 'held', groupStart: 'pair', cancelAt: 3,
    costResult: `${BARGE_IN_MISSED_CHUNK_COUNT} held → ${BARGE_IN_MISSED_CHUNK_COUNT} not heard`, costResultZh: `${BARGE_IN_MISSED_CHUNK_COUNT} 段暂存 → ${BARGE_IN_MISSED_CHUNK_COUNT} 段没听到`,
    costLabel: '· “stop” → user message', costLabelZh: '·「停止」→ 用户消息', costDetail: 'No resume · old LLM/TTS work: cancel requested', costDetailZh: '不恢复 · 旧 LLM/TTS 工作：已请求取消',
    footnote: 'Coordinator fences sound; Dialog cancels model work', footnoteZh: 'coordinator 删除声音；Dialog 取消模型工作',
    phoneFootnote: 'coordinator: fence · Dialog: cancel', phoneFootnoteZh: 'coordinator：删除 · Dialog：取消', desktopH: 580,
  }, {
    caption: "New branch: S1's final is empty. S2's ASR error closes the session; A never resumes.",
    captionZh: '新分支里，S1 空 final。S2 识别失败，session 关闭，A 不恢复。',
    title: 'ASR failure closes the session', titleZh: 'ASR 失败会关闭 session',
    phoneTitle: 'ASR error: no resume', phoneTitleZh: 'ASR 失败：不恢复',
    example: "NEW FAILURE BRANCH · Step 4's initial held reply · S1 empty, S2 HTTP 500", exampleZh: '新失败分支 · 回到第 4 步起初的暂存回答 · S1 空，S2 HTTP 500',
    phoneExample: 'NEW BRANCH · S1 empty · S2 HTTP 500', phoneExampleZh: '新分支 · S1 空 · S2 HTTP 500',
    definition: 'ASR failure = the request errors before it can make a final', definitionZh: 'ASR 失败 = 请求出错，未能产生 final',
    definition2: 'cursor = last speech start with a final · held_turn = reply with paused sound', definition2Zh: '游标 = 最后有 final 的语音开始 · held_turn = 声音被暂存的回答',
    phoneDefinition: ['ASR error=no final · cursor=last final ID', 'held_turn=paused reply · orange held · red close'], phoneDefinitionZh: ['ASR 失败=无 final · 游标=最后 final ID', 'held_turn=暂存回答 · 橙=暂存 · 红=关闭'],
    legend: 'blue = playing or heard · orange = held output · red = close and discarded output/work', legendZh: '蓝 = 播放或已听 · 橙 = 暂存输出 · 红 = 关闭及被删输出或工作',
    phoneLegend: 'blue = heard · orange = held · red = close', phoneLegendZh: '蓝 = 已听 · 橙 = 暂存 · 红 = 关闭',
    events: [
      { at: 1, title: '1 · S1 final = “”', titleZh: '1 · S1 final =「空」', detail: 'cursors: — → S1 · {S2} waits · no user message', detailZh: '游标：— → S1 · 等待 {S2} · 没有用户消息' },
      { at: 3, title: `2 · S2 ASR = HTTP ${BARGE_IN_ASR_ERROR_STATUS}`, titleZh: `2 · S2 ASR = HTTP ${BARGE_IN_ASR_ERROR_STATUS}`, detail: 'finished (task done) stores error · no final', detailZh: 'finished（task 完成）记录错误 · 无 final' },
      { at: 5, title: '3 · output read fails', titleZh: '3 · 输出读取失败', detail: 'read = wait for output · abort + reject it · no turn INTERRUPT', detailZh: 'read = 等待输出 · 取消并拒绝它 · 无回答 INTERRUPT' },
      { at: 7, title: '4 · ASR node closes', titleZh: '4 · ASR node 关闭', detail: 'task cancel → client.aclose() → node closed', detailZh: 'task 取消 → client.aclose() → node 关闭' },
      { at: 9, title: '5 · router = output delivery', titleZh: '5 · router = 输出传递者', detail: 'node error starts graph close · A not finished', detailZh: 'node 错误开始关闭 graph · A 未完成' },
      { at: 11, title: '6 · graph-wide close', titleZh: '6 · 整个 graph 关闭', detail: 'cancel local tasks → clear output → discard graph', detailZh: '取消本地 task → 清除输出 → 丢弃 graph' },
    ],
    phoneEvents: [
      { title: '1 · S1 empty', titleZh: '1 · S1 空', detail: 'cursors=S1', detailZh: '游标=S1' },
      { title: `2 · HTTP ${BARGE_IN_ASR_ERROR_STATUS}`, titleZh: `2 · HTTP ${BARGE_IN_ASR_ERROR_STATUS}`, detail: 'finished', detailZh: 'finished' },
      { title: '3 · read abort', titleZh: '3 · read 取消', detail: 'not reply A', detailZh: '非回答 A' },
      { title: '4 · ASR close', titleZh: '4 · ASR 关闭', detail: 'client.aclose', detailZh: 'client.aclose' },
      { title: '5 · graph close', titleZh: '5 · graph 关闭', detail: 'A not finished', detailZh: 'A 未完成' },
      { title: '6 · tasks cancel', titleZh: '6 · task 取消', detail: 'clear output', detailZh: '清除输出' },
    ],
    heardAt: 0, outputAt: 12, secondOutputAt: 13, outputState: 'not-heard', initialState: 'held', groupStart: 'pair', sessionClosedAt: 9, workClosedAt: 11, heldTurnClearedAt: 14, cancelAt: null,
    costResult: `${BARGE_IN_MISSED_CHUNK_COUNT} held → ${BARGE_IN_MISSED_CHUNK_COUNT} not heard`, costResultZh: `${BARGE_IN_MISSED_CHUNK_COUNT} 段暂存 → ${BARGE_IN_MISSED_CHUNK_COUNT} 段没听到`,
    costLabel: '· no resume', costLabelZh: '· 不恢复', costDetail: 'held_turn = None · graph discarded · no user message', costDetailZh: 'held_turn = None · graph 已丢弃 · 没有用户消息',
    costDetail2: 'A not finished · active_reply_turn not cleared', costDetail2Zh: 'A 未完成 · active_reply_turn 未清空',
    footnote: 'Constructed failure · no retry or recovery timeout is shown', footnoteZh: '构造失败例 · 不展示重试或恢复超时',
    phoneFootnote: 'no late S2 final · tasks cancel + output clears', phoneFootnoteZh: '无迟到 S2 final · task 取消 + 输出清除', desktopH: 640,
  }];
  let step = $state(0);
  $effect(() => {
    const q = Number(new URLSearchParams(window.location.search).get('step'));
    if (q >= 1 && q <= steps.length) step = q - 1;
  });
  const cur = $derived(steps[step]);
  let phone = $state(false);
  onMount(() => {
    const query = window.matchMedia('(max-width: 900px)');
    const update = () => (phone = query.matches);
    update();
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  });

  const PHASE_COUNTS = [10, 9, 10, 8, 16];
  const NO_LOOP_BADGE_STEPS = new Set<number>();
  const PHASE_MS = 1400, REST_MS = 2200;
  let phase = $state(0);
  let reducedMotion = $state(false);
  let lap = $state(0), lapMs = $state(0);
  const nextLap = (ms: number) => untrack(() => { lapMs = ms; lap++; });
  $effect(() => {
    const count = PHASE_COUNTS[step];
    phase = 0;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    reducedMotion = reduce;
    if (reduce) { phase = count - 1; return; }
    const timers: ReturnType<typeof setTimeout>[] = [];
    const run = () => {
      phase = 0;
      for (let i = 1; i < count; i++) timers.push(setTimeout(() => (phase = i), i * PHASE_MS));
      const ms = count * PHASE_MS + REST_MS;
      timers.push(setTimeout(run, ms));
      nextLap(ms);
    };
    run();
    return () => timers.forEach(clearTimeout);
  });

  const W = $derived(phone ? 300 : 720);
  const phonePanelY = $derived(cur.sessionClosedAt !== undefined ? 156 : 174);
  const phonePendingY = $derived(cur.sessionClosedAt !== undefined ? 170 : 190);
  const phoneWorkY = $derived(cur.sessionClosedAt !== undefined ? 186 : cur.groupStart ? 207 : 190);
  const phoneChunkY = $derived(cur.sessionClosedAt !== undefined ? 192 : cur.groupStart ? 215 : 198);
  const phoneCostY = $derived(cur.sessionClosedAt !== undefined ? 222 : cur.groupStart ? 258 : 238);
  const H = $derived(phone ? (step === 0 ? 292 : step === 1 ? 291 : cur.sessionClosedAt !== undefined ? 292 : cur.costDetail2 ? 327 : cur.groupStart ? 324 : 304) : cur.desktopH);
  const dy = $derived(cur.definition2 ? 20 : 0);
  const finalPhase = $derived(PHASE_COUNTS[step] - 1);
  const pendingSpeechIds = $derived(cur.groupStart === undefined ? [] : cur.groupStart === 'single' && phase < cur.events[0].at ? BARGE_IN_GROUP_SPEECH_IDS.slice(0, 1) : cur.groupStart === 'single' && phase < cur.events[1].at ? [...BARGE_IN_GROUP_SPEECH_IDS] : cur.groupStart === 'pair' && phase < cur.events[0].at ? [...BARGE_IN_GROUP_SPEECH_IDS] : phase < cur.events[2].at || cur.sessionClosedAt !== undefined ? BARGE_IN_GROUP_SPEECH_IDS.slice(1) : []);
  const workState = () => cur.workClosedAt !== undefined && phase >= cur.workClosedAt ? 'graph-close-cancelled' : cur.cancelAt !== null && phase >= cur.cancelAt ? 'cancel-requested' : 'running';
  const workLabel = $derived(workState() === 'graph-close-cancelled' ? t('cancelled by close', '被关闭取消') : workState() === 'cancel-requested' ? t('cancel requested', '已请求取消') : t('running', '运行中'));
  const phoneWorkLabel = $derived(workState() === 'graph-close-cancelled' ? t('cancelled by close', '被关闭取消') : workState() === 'cancel-requested' ? t('cancel', '取消') : t('running', '运行中'));
  const pendingLabel = $derived(cur.sessionClosedAt !== undefined ? t('before close · waiting for final', '关闭前 · 等待 final') : t(phone ? 'waiting' : 'waiting for final', phone ? '等待' : '等待 final'));
  const replyStartLabel = $derived(cur.sessionClosedAt !== undefined || cur.initialState === 'held' || cur.resumeAt !== undefined ? t('reply A starts held', '回答 A 起初暂存') : t('reply A is playing', '回答 A 正在播放'));
  const chunkOutputAt = (index: number) => index === 2 ? (cur.secondOutputAt ?? cur.outputAt) : cur.outputAt;
  const chunkState = (heard: boolean, index: number) => {
    if (heard) return cur.initialState === 'held' || cur.resumeAt !== undefined ? 'heard' : phase >= cur.heardAt ? 'heard' : 'playing';
    if (cur.resumeAt !== undefined && phase >= cur.resumeAt) {
      if (index === 1) return phase >= finalPhase ? 'heard' : 'playing';
      if (index === 2) return phase >= finalPhase ? 'playing' : 'queued';
      return 'playing';
    }
    return phase >= chunkOutputAt(index) ? cur.outputState : (cur.initialState ?? 'queued');
  };
  const chunkLabel = (state: string) => t(
    state === 'queued' ? 'queued' : state === 'held' ? 'held' : state === 'not-heard' ? 'not heard' : state === 'heard' ? 'heard' : 'playing',
    state === 'queued' ? '排队中' : state === 'held' ? '暂存' : state === 'not-heard' ? '没听到' : state === 'heard' ? '已听完' : '播放中',
  );

  const closePhoneLine = (index: number) => {
    if (index === 0) return phase >= 3
      ? t(`1–2 · cursor S1 · S2 ${BARGE_IN_ASR_ERROR_STATUS} → task done`, `1–2 · 游标 S1 · S2 ${BARGE_IN_ASR_ERROR_STATUS} → task 完成`)
      : phase >= 1
        ? t('1 · S1 empty → cursor S1', '1 · S1 空 → 游标 S1')
        : t('1 · wait for S1 final · cursor —', '1 · 等待 S1 final · 游标 —');
    if (index === 1) return t('3 · read=output wait · abort it, not A', '3 · read=等待输出 · 取消它，非 A');
    if (index === 2) return phase >= 9
      ? t('4–5 · ASR cancel → client.aclose() → node closed', '4–5 · ASR 取消 → client.aclose() → node 关闭')
      : t('4 · ASR task cancel → client.aclose()', '4 · ASR task 取消 → client.aclose()');
    return phase >= 11
      ? t('5–6 · graph close → remaining tasks cancel', '5–6 · graph 关闭 → 其余 task 取消')
      : t('5 · node closed → graph close', '5 · node 关闭 → graph 关闭');
  };

  const RECOVERY_CHECKS = [
    { id: 'opt-in', at: 1, outcome: 'present', title: 'PHASE 1 · both runs: internal opt-in', titleZh: '第 1 相 · 两个运行：内部选项', detail: 'tentative_barge_in = true', detailZh: 'tentative_barge_in = true', detail2: 'session-open option, off by default', detail2Zh: 'session-open 选项，默认关闭' },
    { id: 'automatic', at: 2, outcome: 'present', title: 'PHASE 2 · both runs: automatic starts', titleZh: '第 2 相 · 两个运行：自动检测开始', detail: 'turn_detection ≠ None', detailZh: 'turn_detection ≠ None', detail2: 'automatic input, not manual', detail2Zh: '自动输入，不是手动' },
    { id: 'supported-graph', at: 3, outcome: 'present', title: 'PHASE 3 · Run S: contract passes', titleZh: '第 3 相 · 运行 S：通过契约', detail: 'openai_transcription · one whole-segment final', detailZh: 'openai_transcription · 每个整段一个 final', detail2: 'Dialog + this ASR + one transcript route', detail2Zh: 'Dialog + 这个 ASR + 一条转写路由' },
    { id: 'unsupported-graph', at: 7, outcome: 'failed', title: 'PHASE 7 · Run U: contract fails', titleZh: '第 7 相 · 运行 U：契约失败', detail: 'streaming_transcription · partials + a final', detailZh: 'streaming_transcription · 部分结果 + final', detail2: 'replacement kind has no recovery metadata', detail2Zh: '替换后的类型没有恢复元数据' },
  ];
  const RECOVERY_PHONE_CHECK_LINES = [
    { en: 'PHASE 1 · both: tentative_barge_in = true', zh: '第 1 相 · 两个运行：tentative_barge_in = true' },
    { en: 'PHASE 2 · both: turn_detection≠None', zh: '第 2 相 · 两个运行：turn_detection≠None' },
    { en: 'PHASE 3 · S=enabled: openai_transcription', zh: '第 3 相 · S=enabled：openai_transcription' },
    { en: 'PHASE 7 · U=replacement: streaming_transcription', zh: '第 7 相 · U=replacement：streaming_transcription' },
  ];
  const RECOVERY_RUNS = [
    { id: 'S', session: 'enabled', supported: true, revealAt: 4, commandAt: 5, outputAt: 6, graph: 'reply A = turn 1 · recovery on', graphZh: '回答 A = turn 1 · 恢复开启', policy: 'sources = {VAD, ASR} · policy created', policyZh: 'sources = {VAD, ASR} · 已建 policy', command: 'speech.started[S1] → yield_output', commandZh: 'speech.started[S1] → yield_output' },
    { id: 'U', session: 'replacement-recognizer', supported: false, revealAt: 7, commandAt: 8, outputAt: 8, graph: 'reply A = turn 1 · recovery off', graphZh: '回答 A = turn 1 · 恢复关闭', policy: 'sources = None · policy = None', policyZh: 'sources = None · policy = None', command: 'speech.started[S1] → INTERRUPT', commandZh: 'speech.started[S1] → INTERRUPT' },
  ];
  const recoveryPolicyState = (run: typeof RECOVERY_RUNS[number]) => phase < run.revealAt ? 'waiting' : run.supported ? 'created' : 'none';
  const recoveryPolicyLabel = (run: typeof RECOVERY_RUNS[number]) => phase < run.revealAt ? t('waiting for graph checks', '等待图检查') : t(run.policy, run.policyZh);
  const recoveryCommandLabel = (run: typeof RECOVERY_RUNS[number]) => phase >= run.commandAt ? t(run.command, run.commandZh) : phase >= run.revealAt ? t('waiting for speech.started', '等待 speech.started') : t('waiting for graph checks', '等待图检查');
  const recoveryChunkState = (run: typeof RECOVERY_RUNS[number], index: number) => {
    if (index < BARGE_IN_HEARD_CHUNK_COUNT) return phase >= run.outputAt ? 'heard' : 'playing';
    if (phase < run.outputAt) return 'queued';
    return run.supported ? 'held' : 'not-heard';
  };
  const recoveryWorkState = (run: typeof RECOVERY_RUNS[number]) => !run.supported && phase >= run.outputAt ? 'cancel-requested' : 'running';
  const recoveryOutcome = (run: typeof RECOVERY_RUNS[number]) => run.supported
    ? t(`${BARGE_IN_MISSED_CHUNK_COUNT} chunks held`, `${BARGE_IN_MISSED_CHUNK_COUNT} 段暂存`)
    : t(`${BARGE_IN_MISSED_CHUNK_COUNT} chunks not heard`, `${BARGE_IN_MISSED_CHUNK_COUNT} 段没听到`);
  const recoveryPhonePolicyLabel = (run: typeof RECOVERY_RUNS[number], part: 'sources' | 'policy') => {
    if (phase < run.revealAt) return `${part}: ${t('waiting', '等待')}`;
    if (part === 'sources') return run.supported ? 'sources={VAD,ASR}' : 'sources=None';
    return run.supported ? 'policy created' : 'policy=None';
  };
  const recoveryPhoneOutcome = (run: typeof RECOVERY_RUNS[number]) => run.supported
    ? t(`running · ${BARGE_IN_MISSED_CHUNK_COUNT} held`, `运行中 · ${BARGE_IN_MISSED_CHUNK_COUNT} 段暂存`)
    : t(`cancel · ${BARGE_IN_MISSED_CHUNK_COUNT} not heard`, `已请求取消 · ${BARGE_IN_MISSED_CHUNK_COUNT} 段没听到`);

  const STEP1_INPUT_ROLES = [
    { id: 'listener', label: 'LISTENER', labelZh: '听者声音', detail: 'PCM = sound samples', detailZh: 'PCM = 声音采样点' },
    { id: 'vad', label: 'VAD', labelZh: 'VAD', detail: 'detects start / stop', detailZh: '检测开始 / 停止' },
    { id: 'asr', label: 'ASR', labelZh: 'ASR', detail: 'segment → final text', detailZh: '整段 → final 文字' },
    { id: 'dialog-in', label: 'DIALOG', labelZh: 'DIALOG', detail: 'reply owner = manages A', detailZh: 'reply owner = 管理 A' },
  ];
  const STEP1_OUTPUT_ROLES = [
    { id: 'dialog-out', label: 'DIALOG', labelZh: 'DIALOG', detail: 'starts reply work', detailZh: '启动回答工作' },
    { id: 'llm-tts', label: 'LLM + TTS', labelZh: 'LLM + TTS', detail: 'write text / make sound', detailZh: '写文字 / 生成声音' },
    { id: 'delivery', label: 'PACER + SERVER', labelZh: 'PACER + 服务器', detail: 'queue → WebSocket', detailZh: '排队 → WebSocket' },
    { id: 'device', label: 'DEVICE', labelZh: '设备', detail: 'plays samples', detailZh: '播放采样点' },
  ];
  const STEP1_ACTIVE_ROLES = ['listener', 'vad', 'dialog-in', 'delivery', 'llm-tts', 'device', 'asr', 'dialog-in', 'llm-tts', ''];
  const STEP1_ROLE_AT: Record<string, number> = { listener: 0, vad: 1, 'dialog-in': 2, 'dialog-out': 2, delivery: 3, 'llm-tts': 4, device: 5, asr: 6 };
  const STEP1_NOW = [
    { en: 'A cough during reply A · A1 played · A2 waits on the device · A3 waits on the server', zh: '回答 A 播放时的一声咳嗽 · A1 已播 · A2 在设备等待 · A3 在服务器等待', phoneEn: 'cough during A · A1 played · A2/A3 waiting', phoneZh: 'A 播放时咳嗽 · A1 已播 · A2/A3 等待' },
    { en: 'VAD: speech.started(t_ms) · the same PCM also goes to ASR', zh: 'VAD：speech.started(t_ms) · 同一份 PCM 也交给 ASR', phoneEn: 'VAD → speech.started · PCM → ASR', phoneZh: 'VAD → speech.started · PCM → ASR' },
    { en: 'Dialog: interrupt[A] · reply A closes', zh: 'Dialog：interrupt[A] · 回答 A 关闭', phoneEn: 'Dialog → interrupt[A]', phoneZh: 'Dialog → interrupt[A]' },
    { en: 'Pacer + server: fence = drop A3 before control delivery', zh: 'Pacer + 服务器：fence = 传递控制前丢弃 A3', phoneEn: 'server: fence = drop A3 before delivery', phoneZh: '服务器：fence = 交付前丢弃 A3' },
    { en: 'LLM/TTS: cancellation requested for matching local reply tasks', zh: 'LLM/TTS：请求取消对应的本地回答 task', phoneEn: 'LLM/TTS: cancel requested', phoneZh: 'LLM/TTS：已请求取消' },
    { en: 'Device: A playback stops · A2 is dropped unplayed · A1 heard is kept', zh: '设备：A 播放停止 · A2 未播放就丢弃 · 保留已听的 A1', phoneEn: 'device: stop A playback + drop A2 · keep A1', phoneZh: '设备：停止 A 播放 + 丢弃 A2 · 保留 A1' },
    { en: 'ASR: speech.stopped closes the segment · successful final = “”', zh: 'ASR：speech.stopped 结束整段 · 成功的 final =「空」', phoneEn: 'ASR final = “” · success', phoneZh: 'ASR final =「空」· 成功' },
    { en: 'Dialog: turn.queued → turn.empty · no prompt or new LLM/TTS work', zh: 'Dialog：turn.queued → turn.empty · 没有 prompt 或新 LLM/TTS 工作', phoneEn: 'turn.queued → turn.empty · no prompt', phoneZh: 'turn.queued → turn.empty · 无 prompt' },
    { en: 'Separate comparison: final “stop” creates reply B', zh: '独立对照：final「停止」创建回答 B', phoneEn: 'comparison: “stop” starts B', phoneZh: '对照：「停止」启动 B' },
    { en: 'speech.started → interrupt[A] → A3 fenced → cancel requested → A stops + A2 dropped → final “” → turn.queued → turn.empty', zh: 'speech.started → interrupt[A] → 删除 A3 → 请求取消 → A 停止 + 丢弃 A2 → final「空」→ turn.queued → turn.empty', phoneEn: '', phoneZh: '' },
  ];
  const step1ActiveRole = $derived(STEP1_ACTIVE_ROLES[phase] ?? '');
  const step1NameVisible = (id: string) => phase >= (STEP1_ROLE_AT[id] ?? 0);
  const step1Now = $derived.by(() => {
    const row = STEP1_NOW[phase] ?? STEP1_NOW[0];
    return t(phone ? row.phoneEn : row.en, phone ? row.phoneZh : row.zh);
  });
  const step1RoleStroke = (id: string) => step1ActiveRole === id ? 'var(--fg)' : 'var(--line)';
  const step1RoleWidth = (id: string) => step1ActiveRole === id ? 3 : 1;
</script>

<figure class="viz" data-animation-step={step} data-animation-phase={phase} data-animation-final-phase={finalPhase}>
  <div class="canvas">
    <svg viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label={$lang === 'zh' ? cur.captionZh : cur.caption}>
      <svelte:component this={!reducedMotion && !NO_LOOP_BADGE_STEPS.has(step + 1) ? LoopProgress : null} ms={lapMs} {lap} x={phone ? 214 : 640} y={phone ? 6 : 20} label={t('loops', '循环')} />
      {#if !phone}
        {#if step === 0}
          <text x="30" y="28" class="title">{t(cur.title, cur.titleZh)}</text>
          <text x="30" y="52" class="small">{t('COUGH DURING REPLY A · ORDINARY PATH · RECOVERY OFF', '回答 A 播放时咳嗽 · 普通路径 · 恢复关闭')}</text>
          <text x="30" y="76" class="small">{t('speech.started arrives before ASR’s final · final = finished transcript', 'speech.started 先于 ASR 的 final · final = 完成的转写')}</text>
          <text data-step1-false-definition visibility={phase >= 6 ? 'visible' : 'hidden'} opacity={phase >= 6 ? 1 : 0} x="30" y="98" class="small">{t('false barge-in = that successful final has no words', '误打断 = 这份成功的 final 没有话语')}</text>

          <text x="30" y="126" class="small strong">{t('INPUT AND DECISION', '输入与决策')}</text>
          <rect data-step1-swatch="played" x="330" y="116" width="10" height="10" rx="2" fill="var(--accent)" /><text x="346" y="126" class="tag">{t('played', '已播放')}</text>
          <g visibility={phase <= 4 ? 'visible' : 'hidden'}>
            <rect data-step1-swatch="wait" x="420" y="116" width="10" height="10" rx="2" fill="var(--gen)" /><text x="436" y="126" class="tag">{t('waiting', '等待')}</text>
          </g>
          <g visibility={phase >= 3 ? 'visible' : 'hidden'}>
            <rect data-step1-swatch="drop" x="510" y="116" width="10" height="10" rx="2" fill="var(--eos)" /><text x="526" y="126" class="tag">{t('drop / stop / cancel request', '丢弃 / 停止 / 请求取消')}</text>
          </g>
          {#each STEP1_INPUT_ROLES as role, i}
            {@const x = 30 + i * 170}
            <g data-step1-role={role.id} data-active={step1ActiveRole === role.id} data-final-transcript={role.id === 'asr' ? (phase >= 6 ? 'empty-success' : 'pending') : undefined}>
              <rect {x} y="140" width="150" height="58" rx="8" fill="var(--bg)" stroke={step1RoleStroke(role.id)} stroke-width={step1RoleWidth(role.id)} style="transition:stroke 250ms,stroke-width 250ms" />
              <text x={x + 12} y="161" class="small strong" visibility={step1NameVisible(role.id) ? 'visible' : 'hidden'}>{t(role.label, role.labelZh)}</text>
              <text x={x + 12} y="183" class="small">{t(role.detail, role.detailZh)}</text>
            </g>
            {#if i < 3}<text x={190 + i * 170} y="176" text-anchor="middle" class={i < 2 ? 'result' : 'small'}>{i < 2 ? '→' : 'final'}</text>{/if}
          {/each}
          <path data-step1-vad-dialog-route d="M275 198 V206 H615 V198" fill="none" stroke="var(--fg)" />
          <path d="M610 193 L615 198 L610 203" fill="none" stroke="var(--fg)" />
          <text x="445" y="220" text-anchor="middle" class="tag">speech.started/stopped →</text>

          <text x="30" y="242" class="small strong">{t('REPLY GENERATION AND DELIVERY', '回答生成与交付')}</text>
          {#each STEP1_OUTPUT_ROLES as role, i}
            {@const x = 30 + i * 170}
            <g data-step1-role={role.id} data-active={step1ActiveRole === role.id} data-model-work={role.id === 'llm-tts' ? (phase >= 4 ? 'cancel-requested' : 'running') : undefined}>
              <rect {x} y="250" width="150" height="58" rx="8" fill={role.id === 'llm-tts' ? (phase >= 4 ? 'var(--eos-soft)' : 'var(--gen-soft)') : 'var(--bg)'} stroke={role.id === 'llm-tts' && phase >= 4 ? 'var(--eos)' : step1RoleStroke(role.id)} stroke-width={step1RoleWidth(role.id)} style="transition:fill 300ms,stroke 250ms,stroke-width 250ms" />
              <text x={x + 12} y="271" class="small strong" visibility={step1NameVisible(role.id) ? 'visible' : 'hidden'}>{t(role.label, role.labelZh)}</text>
              <text x={x + 12} y="293" class="small">{t(role.detail, role.detailZh)}</text>
            </g>
            {#if i < 3}<text x={190 + i * 170} y="286" text-anchor="middle" class="result">→</text>{/if}
          {/each}

          <text data-step1-reply-heading x="30" y="336" class="small strong">{phase >= 5 ? t('REPLY A · 2 CHUNKS NOT PLAYED', '回答 A · 两段未播放') : phase >= 3 ? t('REPLY A · 1 NOT PLAYED · 1 AT RISK', '回答 A · 一段未播放 · 一段可能丢失') : t('REPLY A · 2 CHUNKS AT RISK', '回答 A · 两段可能丢失')}</text>
          {#each BARGE_IN_REPLY_CHUNKS as chunk, i}
            {@const x = 30 + i * 225}
            {@const stopped = i === 1 ? phase >= 5 : i === 2 ? phase >= 3 : false}
            <g data-reply-chunk={chunk} data-state={i === 0 ? 'played' : stopped ? 'not-played' : i === 1 ? 'delivered-unplayed' : 'server-work'}>
              <rect {x} y="348" width="210" height="64" rx="8" fill={i === 0 ? 'var(--accent-soft)' : stopped ? 'var(--eos-soft)' : 'var(--gen-soft)'} stroke={i === 0 ? 'var(--accent)' : stopped ? 'var(--eos)' : 'var(--gen)'} style="transition:fill 300ms,stroke 300ms" />
              <text x={x + 14} y="372" class="small strong">{chunk} · {i === 0 ? t('DEVICE', '设备') : i === 1 ? t('DEVICE', '设备') : t('SERVER', '服务器')}</text>
              <text x={x + 14} y="396" class="small">{i === 0 ? t('played · heard kept', '已播放 · 保留已听') : i === 1 ? (phase >= 5 ? t('dropped · not played', '被丢弃 · 未播放') : t('delivered · unplayed', '已交付 · 未播放')) : (phase >= 3 ? t('fenced = dropped before delivery', 'fence = 交付前丢弃') : t('reply work waiting', '回答工作等待中'))}</text>
            </g>
          {/each}

          <g data-step1-branch="nonempty" data-visible={phase >= 8} visibility={phase >= 8 ? 'visible' : 'hidden'} opacity={phase >= 8 ? 1 : 0} style="transition:opacity 300ms">
            <rect x="30" y="424" width="320" height="156" rx="9" fill="var(--bg)" stroke={phase === 8 ? 'var(--fg)' : 'var(--line)'} stroke-width={phase === 8 ? 3 : 1} stroke-dasharray={phase >= 8 ? undefined : '5 4'} />
            <text x="48" y="448" class="small strong">{t('SEPARATE NONEMPTY EXAMPLE · B', '独立非空对照 · B')}</text>
            <text x="48" y="474" class="code">{t('final = “stop”', 'final =「停止」')}</text>
            <text x="48" y="500" class="small">{t('user message → reply B', '用户消息 → 回答 B')}</text>
            <text x="48" y="526" class="small">LLM/TTS → pacer/server → device</text>
            <text x="48" y="554" class="small strong">{t('B plays; A stays stopped', 'B 播放；A 保持停止')}</text>
          </g>
          <g data-step1-branch="empty" data-visible={phase >= 7} data-turn-empty={phase >= 7} visibility={phase >= 7 ? 'visible' : 'hidden'} opacity={phase >= 7 ? 1 : 0} style="transition:opacity 300ms">
            <rect x="370" y="424" width="320" height="156" rx="9" fill="var(--bg)" stroke={phase === 7 ? 'var(--fg)' : 'var(--line)'} stroke-width={phase === 7 ? 3 : 1} />
            <text x="388" y="448" class="small strong">{t('THIS COUGH · EMPTY FINAL · A', '这次咳嗽 · 空 final · A')}</text>
            <text x="388" y="474" class="code">final = “”</text>
            <text x="388" y="500" class="small">turn.queued = {t('input waits', '输入先等待')}</text>
            <text x="388" y="526" class="small">turn.empty = {t('no prompt or history message', '没有 prompt 或历史用户消息')}</text>
            <text x="388" y="554" class="small strong">{t('no new LLM/TTS work · A does not resume', '没有新 LLM/TTS 工作 · A 不恢复')}</text>
          </g>
          <g data-step1-cost data-visible={phase >= 9} visibility={phase >= 9 ? 'visible' : 'hidden'} opacity={phase >= 9 ? 1 : 0} style="transition:opacity 300ms">
            <text x="360" y="596" text-anchor="middle" class="result">3 {t('audio chunks', '段声音')} − 1 {t('played', '已播放')} = 2 {t('not played', '未播放')}</text>
          </g>
          <g data-step1-now={phase}>
            {#if phase === 9}
              <text x="360" y="616" text-anchor="middle" class="small strong">{t('speech.started → interrupt[A] → A3 fenced → cancel requested → A stops + A2 dropped', 'speech.started → interrupt[A] → 删除 A3 → 请求取消 → A 停止 + 丢弃 A2')}</text>
              <text x="360" y="632" text-anchor="middle" class="small strong">{t('final “” → turn.queued → turn.empty · A stays stopped', 'final「空」→ turn.queued → turn.empty · A 保持停止')}</text>
            {:else}
              <text x="360" y="620" text-anchor="middle" class="small strong">now: {step1Now}</text>
            {/if}
          </g>
          <text x="360" y={H - 10} text-anchor="middle" class="footnote">{t('Constructed logical chunks, not protocol-sized · delivery ≠ playback · no latency or ASR error rate', '构造的逻辑声音段，不是协议 chunk · 交付 ≠ 播放 · 未测延迟或 ASR 错误率')}</text>
        {:else if step === 1}
          <text x="30" y="28" class="title">{t(cur.title, cur.titleZh)}</text>
          <text x="30" y="53" class="small">{t(cur.example ?? '', cur.exampleZh ?? '')}</text>
          <text x="30" y="77" class="small">{t(cur.definition, cur.definitionZh)}</text>
          <text x="30" y="97" class="small">{t(cur.definition2 ?? '', cur.definition2Zh ?? '')}</text>
          <rect x="30" y="107" width="10" height="10" rx="2" fill="var(--accent)" />
          <text x="45" y="117" class="small">{t('blue = playing or heard', '蓝 = 播放或已听')}</text>
          <rect x="210" y="107" width="10" height="10" rx="2" fill="var(--gen)" />
          <text x="225" y="117" class="small">{t('orange = held', '橙 = 暂存')}</text>
          <rect x="365" y="107" width="10" height="10" rx="2" fill="var(--eos)" />
          <text x="380" y="117" class="small">{t('red = stopped', '红 = 停止')}</text>
          {#each RECOVERY_CHECKS as check, i}
            {@const x = 30 + (i % 2) * 340}
            {@const y = 132 + Math.floor(i / 2) * 60}
            <g data-recovery-check={check.id} data-state={phase >= check.at ? check.outcome : 'waiting'} opacity={phase >= check.at ? 1 : 0.3} style="transition: opacity 350ms">
              <rect {x} {y} width="320" height="56" rx="8" fill="var(--bg)" stroke={phase === check.at ? 'var(--fg)' : 'var(--line)'} stroke-width={phase === check.at ? 3 : 1} />
              <text x={x + 14} y={y + 16} class="small strong">{t(check.title, check.titleZh)}</text>
              <text x={x + 14} y={y + 33} class="small">{t(check.detail, check.detailZh)}</text>
              <text x={x + 14} y={y + 49} class="small">{t(check.detail2, check.detail2Zh)}</text>
            </g>
          {/each}
          {#each RECOVERY_RUNS as run, runIndex}
            {@const x = 30 + runIndex * 340}
            <g data-recovery-run={run.id} data-supported={run.supported} opacity={phase >= run.revealAt ? 1 : 0.42} style="transition: opacity 350ms">
              <rect {x} y="258" width="320" height="300" rx="10" fill="var(--bg)" stroke={phase === run.revealAt || phase === run.commandAt || phase === run.outputAt ? 'var(--fg)' : 'var(--line)'} stroke-width={phase === run.revealAt || phase === run.commandAt || phase === run.outputAt ? 3 : 1} />
              <text x={x + 16} y="278" class="small strong">RUN {run.id} · {run.session}</text>
              <text x={x + 16} y="298" class="small">{t(run.graph, run.graphZh)}</text>
              <text data-recovery-policy={recoveryPolicyState(run)} x={x + 16} y="320" class="small">{recoveryPolicyLabel(run)}</text>
              <text data-recovery-command={phase >= run.commandAt ? run.supported ? 'yield' : 'interrupt' : 'waiting'} x={x + 16} y="344" class="small strong">{recoveryCommandLabel(run)}</text>
              {#each BARGE_IN_REPLY_CHUNKS as chunk, i}
                {@const state = recoveryChunkState(run, i)}
                {@const y = 358 + i * 42}
                <g data-recovery-chunk={`${run.id}-${chunk}`} data-state={state}>
                  <rect x={x + 16} {y} width="288" height="32" rx="6" fill={state === 'held' ? 'var(--gen-soft)' : state === 'not-heard' ? 'var(--eos-soft)' : state === 'heard' || state === 'playing' ? 'var(--accent-soft)' : 'var(--bg)'} stroke={state === 'held' ? 'var(--gen)' : state === 'not-heard' ? 'var(--eos)' : state === 'heard' || state === 'playing' ? 'var(--accent)' : 'var(--line)'} style="transition: fill 350ms, stroke 350ms" />
                  <text x={x + 30} y={y + 21} class="code">{chunk}</text>
                  <text x={x + 288} y={y + 21} text-anchor="end" class="small">{chunkLabel(state)}</text>
                </g>
              {/each}
              <text data-recovery-work={recoveryWorkState(run)} x={x + 16} y="497" class="small" style={recoveryWorkState(run) !== 'running' ? 'fill:var(--eos)' : ''}>LLM/TTS: {recoveryWorkState(run) === 'running' ? t('running', '运行中') : t('cancel requested', '已请求取消')}</text>
              <text x={x + 16} y="521" class="small strong" opacity={phase >= run.outputAt ? 1 : 0} style="transition: opacity 350ms">{recoveryOutcome(run)}</text>
            </g>
          {/each}
          <text x="360" y={H - 10} text-anchor="middle" class="footnote">{t(cur.footnote, cur.footnoteZh)}</text>
        {:else}
        <text x="30" y="28" class="title">{t(cur.title, cur.titleZh)}</text>
        <text x="30" y="53" class="small">{t(cur.example ?? 'NEW CONSTRUCTED EXAMPLE · reply A has 3 audio chunks', cur.exampleZh ?? '新构造例 · 回答 A 有三段声音')}</text>
        <text x="30" y="77" class="small">{t(cur.definition, cur.definitionZh)}</text>
        {#if cur.definition2}<text x="30" y="97" class="small">{t(cur.definition2, cur.definition2Zh ?? '')}</text>{/if}
        <text x="30" y={101 + dy} class="small">{t(cur.legend, cur.legendZh)}</text>
        {#if cur.sessionClosedAt === undefined}
          <rect x="30" y={125 + dy} width="400" height="58" rx="9" fill="var(--bg)" stroke="var(--line)" />
          <text x="46" y={149 + dy} class="small strong">VAD = {t('detects speech starts', '检测语音开始')} · {replyStartLabel}</text>
          <text x="46" y={172 + dy} class="small">{t('ASR = turns the sound into text', 'ASR = 把声音转成文字')}</text>
        {/if}
        {#each cur.events as event, i}
          {@const y = cur.sessionClosedAt !== undefined ? 145 + i * 56 : 205 + dy + i * 80}
          {@const eventH = cur.sessionClosedAt !== undefined ? 48 : 62}
          <g data-recovery-event={i + 1} opacity={phase >= event.at ? 1 : 0.14} style="transition: opacity 350ms">
            <rect x="30" y={y} width="400" height={eventH} rx="9" fill="var(--bg)" stroke={phase === event.at ? 'var(--fg)' : 'var(--line)'} stroke-width={phase === event.at ? 3 : 1} style="transition: stroke 250ms, stroke-width 250ms" />
            <text x="46" y={y + (cur.sessionClosedAt !== undefined ? 18 : 23)} class="small strong">{t(event.title, event.titleZh)}</text>
            <text x="46" y={y + (cur.sessionClosedAt !== undefined ? 37 : 44)} class="small">{t(event.detail, event.detailZh)}</text>
          </g>
        {/each}
        <rect x="470" y={125 + dy} width="220" height={cur.sessionClosedAt !== undefined ? 330 : 305} rx="11" fill="var(--bg)" stroke="var(--line)" />
        <text x="488" y={153 + dy} class="small strong">REPLY A · {BARGE_IN_REPLY_CHUNK_COUNT} {t('CHUNKS', '段声音')}</text>
        {#each BARGE_IN_REPLY_CHUNKS as chunk, i}
          {@const heard = i < BARGE_IN_HEARD_CHUNK_COUNT}
          {@const state = chunkState(heard, i)}
          {@const stopped = state === 'held' || state === 'not-heard'}
          {@const closing = cur.sessionClosedAt !== undefined && state === 'not-heard'}
          {@const active = state === 'playing' || state === 'heard'}
          {@const y = 177 + dy + i * 61}
          {@const changing = cur.sessionClosedAt !== undefined && !heard && phase === chunkOutputAt(i)}
          <g data-reply-chunk={chunk} data-state={state}>
            <rect x="490" y={y} width="180" height="48" rx="8" fill={closing ? 'var(--eos-soft)' : stopped ? 'var(--gen-soft)' : active ? 'var(--accent-soft)' : 'var(--bg)'} stroke={changing ? 'var(--fg)' : closing ? 'var(--eos)' : stopped ? 'var(--gen)' : active ? 'var(--accent)' : 'var(--line)'} stroke-width={changing ? 3 : 1} style="transition: fill 350ms, stroke 350ms, stroke-width 350ms" />
            <text x="580" y={y + 20} text-anchor="middle" class="code">{chunk}</text>
            <text x="580" y={y + 39} text-anchor="middle" class="small">{heard ? t(state === 'heard' ? 'heard' : 'playing', state === 'heard' ? '已听完' : '播放中') : chunkLabel(state)}</text>
          </g>
        {/each}
        {#if cur.groupStart !== undefined}<text data-pending-speech-ids={pendingSpeechIds.join(',')} x="488" y="190" class="small">{pendingLabel}: {'{'}{pendingSpeechIds.join(', ')}{'}'}</text>{/if}
        <text data-model-work={workState()} x="488" y={cur.sessionClosedAt !== undefined ? 382 : cur.groupStart !== undefined ? 390 : 375 + dy} class="small" style={workState() === 'graph-close-cancelled' ? 'fill:var(--eos)' : workState() !== 'running' ? 'fill:var(--gen)' : ''}>{cur.sessionClosedAt !== undefined ? 'LLM/TTS:' : t('LLM/TTS work:', 'LLM/TTS 工作：')} {workLabel}</text>
        {#if cur.sessionClosedAt !== undefined}
          <text data-held-turn={phase >= (cur.heldTurnClearedAt ?? cur.sessionClosedAt) ? 'none' : 'reply-A'} x="488" y="406" class="small" style={phase === cur.heldTurnClearedAt ? 'fill:var(--eos);font-weight:650' : ''}>held_turn = {phase >= (cur.heldTurnClearedAt ?? cur.sessionClosedAt) ? 'None' : 'reply A'}</text>
          <text data-final-cursors={phase >= 1 ? 'S1' : 'pending'} x="488" y="430" class="small">final cursors = {phase >= 1 ? 'S1' : '—'} · {t('no user message', '没有用户消息')}</text>
          <text data-active-reply="not-cleared" x="488" y="454" class="small">{t('active_reply_turn not cleared', 'active_reply_turn 未清空')}</text>
        {:else}
          <text x="488" y={cur.groupStart !== undefined ? 420 : 405 + dy} class="small">{t('A1 already reached the listener.', 'A1 已经播给听者。')}</text>
        {/if}
        <g data-cost-visible={phase >= finalPhase} visibility={phase >= finalPhase ? 'visible' : 'hidden'} opacity={phase >= finalPhase ? 1 : 0} style="transition: opacity 350ms">
          <rect x="30" y={cur.sessionClosedAt !== undefined ? 495 : 450 + dy} width="660" height={cur.costDetail2 ? 90 : 70} rx="10" fill={cur.sessionClosedAt !== undefined ? 'var(--eos-soft)' : 'var(--gen-soft)'} stroke={phase >= finalPhase ? cur.sessionClosedAt !== undefined ? 'var(--eos)' : 'var(--gen)' : 'var(--line)'} />
          <text x="360" y={cur.sessionClosedAt !== undefined ? 522 : 477 + dy} text-anchor="middle" class="result">{#if cur.costResult}{t(cur.costResult, cur.costResultZh ?? cur.costResult)}{:else}{BARGE_IN_REPLY_CHUNK_COUNT} − {BARGE_IN_HEARD_CHUNK_COUNT} = {BARGE_IN_MISSED_CHUNK_COUNT}{/if} {t(cur.costLabel, cur.costLabelZh)}</text>
          <text x="360" y={cur.sessionClosedAt !== undefined ? 547 : 502 + dy} text-anchor="middle" class="small">{t(cur.costDetail, cur.costDetailZh)}</text>
          {#if cur.costDetail2}<text x="360" y={cur.sessionClosedAt !== undefined ? 572 : 522 + dy} text-anchor="middle" class="small">{t(cur.costDetail2, cur.costDetail2Zh ?? cur.costDetail2)}</text>{/if}
        </g>
        {#if cur.sessionClosedAt !== undefined}<text x="360" y={H - 26} text-anchor="middle" class="footnote">{t('No late S2 final in this example · close cancels tasks and clears queued output', '本例没有迟到的 S2 final · 关闭会取消 task 并清除排队输出')}</text>{/if}
        <text x="360" y={H - 10} text-anchor="middle" class="footnote">{t(cur.footnote, cur.footnoteZh)}</text>
        {/if}
      {:else}
        {#if step === 0}
          <text x="18" y="18" class="title">{t(cur.phoneTitle, cur.phoneTitleZh)}</text>
          <text x="18" y="38" class="small">{t('CONSTRUCTED · cough during A · 3 chunks', '构造例 · A 播放时咳嗽 · 三段声音')}</text>
          <text x="18" y="56" class="small">{t('speech.started before ASR final = finished text', 'speech.started 先于 ASR final = 完成文字')}</text>
          <text data-step1-false-definition visibility={phase >= 6 ? 'visible' : 'hidden'} opacity={phase >= 6 ? 1 : 0} x="18" y="74" class="small">{t('false barge-in = successful final has no words', '误打断 = 成功的 final 没有话语')}</text>
          <text data-final-transcript={phase >= 6 ? 'empty-success' : 'pending'} x="18" y="88" class="small">{t('PCM = sound samples → VAD + ASR', 'PCM = 声音采样点 → VAD + ASR')}</text>
          <text x="18" y="106" class="small">{t('VAD start/stop + ASR final → Dialog = owner', 'VAD 开始/停止 + ASR final → Dialog 管 A')}</text>
          <text data-model-work={phase >= 4 ? 'cancel-requested' : 'running'} x="18" y="124" class="small">{t('LLM writes text · TTS makes sound → device', 'LLM 写文字 · TTS 生成声音 → 设备')}</text>
          <rect data-step1-now-panel x="18" y="130" width="264" height="32" rx="7" fill="var(--bg)" stroke="var(--line)" />
          <g data-step1-now={phase} data-step1-role={step1ActiveRole} data-active={step1ActiveRole !== ''}>
            {#if phase === 9}
              <text x="150" y="142" text-anchor="middle" class="small strong">{t('start → interrupt[A] → A3 dropped', 'speech.started → interrupt[A] → 删除 A3')}</text>
              <text x="150" y="157" text-anchor="middle" class="small strong"><tspan fill="var(--eos)">{t('cancel requested · A stops + A2 drops', '请求取消 · A 停止 + 丢弃 A2')}</tspan><tspan>{t(' → “”', ' →「空」')}</tspan></text>
            {:else}
              <text x="150" y="150" text-anchor="middle" class="small strong">now: {step1Now}</text>
            {/if}
          </g>
          {#each BARGE_IN_REPLY_CHUNKS as chunk, i}
            {@const x = 18 + i * 88}
            {@const stopped = i === 1 ? phase >= 5 : i === 2 ? phase >= 3 : false}
            <g data-reply-chunk={chunk} data-state={i === 0 ? 'played' : stopped ? 'not-played' : i === 1 ? 'delivered-unplayed' : 'server-work'}>
              <rect {x} y="166" width="80" height="44" rx="6" fill={i === 0 ? 'var(--accent-soft)' : stopped ? 'var(--eos-soft)' : 'var(--gen-soft)'} stroke={i === 0 ? 'var(--accent)' : stopped ? 'var(--eos)' : 'var(--gen)'} style="transition:fill 300ms,stroke 300ms" />
              <text x={x + 8} y="183" class="small strong">{chunk} {i === 0 ? t('device', '设备') : i === 1 ? 'delivered' : t('unsent', '未交付')}</text>
              <text x={x + 8} y="202" class="small">{i === 0 ? t('heard kept', '已听保留') : i === 1 ? (phase >= 5 ? t('not played', '未播放') : t('unplayed', '待播放')) : (phase >= 3 ? t('dropped', '被丢弃') : t('work', '工作中'))}</text>
            </g>
          {/each}
          <g data-step1-branch="nonempty" data-visible={phase >= 8} visibility={phase >= 8 ? 'visible' : 'hidden'} opacity={phase >= 8 ? 1 : 0} style="transition:opacity 300ms">
            <rect x="18" y="206" width="126" height="48" rx="7" fill="var(--bg)" stroke={phase === 8 ? 'var(--fg)' : 'var(--line)'} stroke-dasharray={phase >= 8 ? undefined : '4 3'} />
            <text x="26" y="221" class="small strong">{t('SEPARATE · B', '独立对照 · B')}</text>
            <text x="26" y="237" class="small">{t('“stop” → user → B', '「停止」→ 用户 → B')}</text>
            <text x="26" y="250" class="tag">{t('B plays · A stopped', 'B 播放 · A 停止')}</text>
          </g>
          <g data-step1-branch="empty" data-visible={phase >= 7} data-turn-empty={phase >= 7} visibility={phase >= 7 ? 'visible' : 'hidden'} opacity={phase >= 7 ? 1 : 0} style="transition:opacity 300ms">
            <rect x="156" y="206" width="126" height="48" rx="7" fill="var(--bg)" stroke={phase === 7 ? 'var(--fg)' : 'var(--line)'} />
            <text x="164" y="221" class="small strong">{t('A STOPPED', 'A 停止')}</text>
              <text x="164" y="237" class="small">{t('queued → empty', '先等待 → 空')}</text>
              <text x="164" y="250" class="tag">{t('no prompt · no new work', '无 prompt · 无新工作')}</text>
          </g>
          <text data-step1-cost data-visible={phase >= 9} x="150" y="268" text-anchor="middle" class="result" visibility={phase >= 9 ? 'visible' : 'hidden'}>3 {t('chunks', '段')} − 1 {t('played', '已播')} = 2 {t('not played', '未播')}</text>
          <rect data-step1-swatch="played" x="18" y="274" width="8" height="8" rx="2" fill="var(--accent)" /><text x="30" y="282" class="tag">{t('played', '已播')}</text>
          <g visibility={phase <= 4 ? 'visible' : 'hidden'}>
            <rect data-step1-swatch="wait" x="72" y="274" width="8" height="8" rx="2" fill="var(--gen)" /><text x="84" y="282" class="tag">{t('wait', '等待')}</text>
          </g>
          <g visibility={phase >= 3 ? 'visible' : 'hidden'}>
            <rect data-step1-swatch="drop" x="126" y="274" width="8" height="8" rx="2" fill="var(--eos)" /><text x="138" y="282" class="tag">{t('drop / stop / cancel request', '丢弃 / 停止 / 请求取消')}</text>
          </g>

        {:else if step === 1}
          <text x="18" y="18" class="title">{t(cur.phoneTitle, cur.phoneTitleZh)}</text>
          <text x="18" y="35" class="small">{t(cur.phoneExample ?? '', cur.phoneExampleZh ?? '')}</text>
          <text x="18" y="51" class="small">{t(cur.phoneDefinition[0], cur.phoneDefinitionZh[0])}</text>
          <text x="18" y="68" class="small">{t(cur.phoneDefinition[1], cur.phoneDefinitionZh[1])}</text>
          <rect x="18" y="76" width="9" height="9" rx="2" fill="var(--accent)" />
          <text x="31" y="85" class="small">{t('blue = play/heard', '蓝 = 播放/已听')}</text>
          <rect x="125" y="76" width="9" height="9" rx="2" fill="var(--gen)" />
          <text x="138" y="85" class="small">{t('orange = held', '橙 = 暂存')}</text>
          <rect x="210" y="76" width="9" height="9" rx="2" fill="var(--eos)" />
          <text x="223" y="85" class="small">{t('red = stop', '红 = 停止')}</text>
          {#each RECOVERY_CHECKS as check, i}
            <g data-recovery-check={check.id} data-state={phase >= check.at ? check.outcome : 'waiting'} opacity={phase >= check.at ? 1 : 0.3} style="transition: opacity 350ms">
              <text x="18" y={100 + i * 14} class="pt">·</text>
              <text x="28" y={100 + i * 14} class="small" style={phase === check.at ? 'font-weight:650' : ''}>{t(RECOVERY_PHONE_CHECK_LINES[i].en, RECOVERY_PHONE_CHECK_LINES[i].zh)}</text>
            </g>
          {/each}
          <text x="18" y="156" class="small strong">{t('two sessions · U replaces nodes.asr', '两个 session · U 替换 nodes.asr')}</text>
          {#each RECOVERY_RUNS as run, runIndex}
            {@const x = 18 + runIndex * 138}
            <g data-recovery-run={run.id} data-supported={run.supported} opacity={phase >= run.revealAt ? 1 : 0.42} style="transition: opacity 350ms">
              <rect {x} y="164" width="126" height="100" rx="8" fill="var(--bg)" stroke={phase === run.revealAt || phase === run.commandAt || phase === run.outputAt ? 'var(--fg)' : 'var(--line)'} stroke-width={phase === run.revealAt || phase === run.commandAt || phase === run.outputAt ? 2 : 1} />
              <text x={x + 8} y="175" class="small strong">RUN {run.id} · turn 1</text>
              <text data-recovery-policy={recoveryPolicyState(run)} x={x + 8} y="189" class="small">{recoveryPhonePolicyLabel(run, 'sources')}</text>
              <text x={x + 8} y="203" class="small">{recoveryPhonePolicyLabel(run, 'policy')}</text>
              <text data-recovery-command={phase >= run.commandAt ? run.supported ? 'yield' : 'interrupt' : 'waiting'} x={x + 8} y="217" class="small strong">{phase >= run.commandAt ? run.supported ? '→ yield_output' : '→ INTERRUPT' : t('command: waiting', '命令：等待')}</text>
              {#each BARGE_IN_REPLY_CHUNKS as chunk, i}
                {@const state = recoveryChunkState(run, i)}
                <g data-recovery-chunk={`${run.id}-${chunk}`} data-state={state}>
                  {#if i < 2}
                    <rect x={x + 8} y={222 + i * 14} width="5" height="9" rx="1" fill={state === 'held' ? 'var(--gen)' : state === 'not-heard' ? 'var(--eos)' : state === 'heard' || state === 'playing' ? 'var(--accent)' : 'var(--line)'} style="transition: fill 350ms" />
                    <text x={x + 18} y={231 + i * 14} class="small">{i === 0 ? chunk : 'A2/A3'} · {chunkLabel(state)}</text>
                  {/if}
                </g>
              {/each}
              <text data-recovery-work={recoveryWorkState(run)} x={x + 8} y="259" class="small strong" opacity={phase >= run.outputAt ? 1 : 0} style={recoveryWorkState(run) !== 'running' ? 'fill:var(--eos);transition:opacity 350ms' : 'transition:opacity 350ms'}>{recoveryPhoneOutcome(run)}</text>
            </g>
          {/each}
          <text x="150" y={H - 10} text-anchor="middle" class="footnote">{t(cur.phoneFootnote, cur.phoneFootnoteZh)}</text>
        {:else}
        <text x="18" y="18" class="title">{t(cur.phoneTitle, cur.phoneTitleZh)}</text>
        <text x="18" y="35" class="small">{t(cur.phoneExample ?? 'NEW EXAMPLE · reply A: 3 chunks', cur.phoneExampleZh ?? '新构造例 · 三段声音')}</text>
        <text x="18" y="51" class="small">{t('VAD detects starts · ASR makes text', 'VAD 检测开始 · ASR 转成文字')}</text>
        {#each cur.phoneDefinition as line, i}<text x="18" y={68 + i * 17} class="small">{t(line, cur.phoneDefinitionZh[i])}</text>{/each}
        {#if cur.sessionClosedAt === undefined}<text x="18" y={68 + cur.phoneDefinition.length * 17} class="small">{t(cur.phoneLegend, cur.phoneLegendZh)}</text>{/if}
        {#if cur.sessionClosedAt !== undefined}
          {#each [0, 1, 2, 3] as i}
            <g data-recovery-event={i + 1} opacity={phase >= [1, 5, 7, 9][i] ? 1 : 0.14} style="transition: opacity 350ms">
              <text x="18" y={104 + i * 14} class="small" style={phase === [1, 5, 7, 9][i] || (i === 0 && phase === 3) || (i === 3 && phase === 11) ? 'font-weight:650' : ''}>{closePhoneLine(i)}</text>
            </g>
          {/each}
        {:else}
          {#each cur.events as event, i}
            {@const x = 18 + i * 90}
            <g data-recovery-event={i + 1} opacity={phase >= event.at ? 1 : 0.14} style="transition: opacity 350ms">
              <rect x={x} y="110" width="84" height="56" rx="7" fill="var(--bg)" stroke={phase === event.at ? 'var(--fg)' : 'var(--line)'} stroke-width={phase === event.at ? 3 : 1} style="transition: stroke 250ms, stroke-width 250ms" />
              <text x={x + 6} y="128" class="small strong">{t(cur.phoneEvents[i].title, cur.phoneEvents[i].titleZh)}</text>
              <text x={x + 6} y="153" class="small">{t(cur.phoneEvents[i].detail, cur.phoneEvents[i].detailZh)}</text>
            </g>
          {/each}
        {/if}
        <rect x="18" y={phonePanelY} width="264" height={cur.sessionClosedAt !== undefined ? 60 : cur.groupStart ? 76 : 56} rx="8" fill="var(--bg)" stroke="var(--line)" />
        {#if cur.sessionClosedAt !== undefined}
          <text data-pending-speech-ids={pendingSpeechIds.join(',')} data-held-turn={phase >= (cur.heldTurnClearedAt ?? cur.sessionClosedAt) ? 'none' : 'reply-A'} x="30" y={phonePendingY} class="small" style={phase === cur.heldTurnClearedAt ? 'fill:var(--eos);font-weight:650' : ''}>{t('before close', '关闭前')}: {'{'}{pendingSpeechIds.join(', ')}{'}'} · held_turn = {phase >= (cur.heldTurnClearedAt ?? cur.sessionClosedAt) ? 'None' : 'reply A'}</text>
        {:else if cur.groupStart}<text data-pending-speech-ids={pendingSpeechIds.join(',')} x="30" y={phonePendingY} class="small">{pendingLabel}: {'{'}{pendingSpeechIds.join(', ')}{'}'}</text>{/if}
        <text data-model-work={workState()} x="30" y={phoneWorkY} class="small strong" style={workState() === 'graph-close-cancelled' ? 'fill:var(--eos)' : workState() !== 'running' ? 'fill:var(--gen)' : ''}>REPLY A · LLM/TTS: {phoneWorkLabel}</text>
        {#each BARGE_IN_REPLY_CHUNKS as chunk, i}
          {@const heard = i < BARGE_IN_HEARD_CHUNK_COUNT}
          {@const state = chunkState(heard, i)}
          {@const stopped = state === 'held' || state === 'not-heard'}
          {@const closing = cur.sessionClosedAt !== undefined && state === 'not-heard'}
          {@const active = state === 'playing' || state === 'heard'}
          {@const x = 34 + i * 83}
          {@const changing = cur.sessionClosedAt !== undefined && !heard && phase === chunkOutputAt(i)}
          <g data-reply-chunk={chunk} data-state={state}>
            <rect x={x} y={phoneChunkY} width="72" height={cur.sessionClosedAt !== undefined ? 24 : 28} rx="6" fill={closing ? 'var(--eos-soft)' : stopped ? 'var(--gen-soft)' : active ? 'var(--accent-soft)' : 'var(--bg)'} stroke={changing ? 'var(--fg)' : closing ? 'var(--eos)' : stopped ? 'var(--gen)' : active ? 'var(--accent)' : 'var(--line)'} stroke-width={changing ? 3 : 1} style="transition: fill 350ms, stroke 350ms, stroke-width 350ms" />
            <text x={x + 36} y={phoneChunkY + (cur.sessionClosedAt !== undefined ? 8 : 9)} text-anchor="middle" class="code">{chunk}</text>
            <text x={x + 36} y={phoneChunkY + (cur.sessionClosedAt !== undefined ? 22 : 25)} text-anchor="middle" class="small">{heard ? t(state === 'heard' ? 'heard' : 'playing', state === 'heard' ? '已听完' : '播放中') : chunkLabel(state)}</text>
          </g>
        {/each}
        <g data-cost-visible={phase >= finalPhase} visibility={phase >= finalPhase ? 'visible' : 'hidden'} opacity={phase >= finalPhase ? 1 : 0} style="transition: opacity 350ms">
          <rect x="18" y={phoneCostY} width="264" height={cur.sessionClosedAt !== undefined ? 48 : cur.costDetail2 ? 58 : 48} rx="8" fill={cur.sessionClosedAt !== undefined ? 'var(--eos-soft)' : 'var(--gen-soft)'} stroke={phase >= finalPhase ? cur.sessionClosedAt !== undefined ? 'var(--eos)' : 'var(--gen)' : 'var(--line)'} />
          <text x="150" y={phoneCostY + (cur.sessionClosedAt !== undefined ? 14 : 18)} text-anchor="middle" class="result">{#if cur.costResult}{t(cur.costResult, cur.costResultZh ?? cur.costResult)}{:else}{BARGE_IN_REPLY_CHUNK_COUNT} − {BARGE_IN_HEARD_CHUNK_COUNT} = {BARGE_IN_MISSED_CHUNK_COUNT}{/if} {t(cur.costLabel, cur.costLabelZh)}</text>
          <text x="150" y={phoneCostY + (cur.sessionClosedAt !== undefined ? 29 : 37)} text-anchor="middle" class="small">{t(cur.costDetail, cur.costDetailZh)}</text>
          {#if cur.costDetail2}<text x="150" y={phoneCostY + (cur.sessionClosedAt !== undefined ? 44 : 55)} text-anchor="middle" class="small">{t(cur.costDetail2, cur.costDetail2Zh ?? cur.costDetail2)}</text>{/if}
        </g>
        <text x="150" y={H - 10} text-anchor="middle" class="footnote">{t(cur.phoneFootnote, cur.phoneFootnoteZh)}</text>
        {/if}
      {/if}
    </svg>
  </div>
  <StepControls {step} total={steps.length} caption={cur.caption} captionZh={cur.captionZh}
    deep={deep?.en[step]} deepZh={deep?.zh[step]} onchange={(s) => (step = s)} {prev} {next} />
</figure>

<style>
  .title { font-size: 18px; font-weight: 650; fill: var(--fg); }
  .small { font-size: 13px; fill: var(--fg); }
  .result { font-family: var(--mono); font-size: 15px; font-weight: 650; fill: var(--fg); }
  .code { font-family: var(--mono); font-size: 13px; fill: var(--fg); }
  .strong { font-weight: 650; }
  .tag { font-size: 13px; }
  .footnote { font-size: 13px; }
  @media (max-width: 900px) {
    .title { font-size: 16px; }
    .small { font-size: 11px; }
    .result { font-size: 11px; }
    .code { font-size: 11px; }
    .tag { font-size: 11px; }
    .footnote { font-size: 11px; }
    :global(.controls .buttons .chapter) { max-width: 50%; }
  }
</style>
